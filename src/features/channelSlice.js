import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';

// Helper function to update a specific browser channel's URL
const updateBrowserUrl = (state, browserId, newUrl) => {
  if (state.channelConfig[browserId] && state.channelConfig[browserId].type === 'browser') {
    state.channelConfig[browserId].url = newUrl;
  }
};

// Async thunk to fetch configuration from public/config.json
export const fetchConfig = createAsyncThunk(
  'config/fetch',
  async (_, { rejectWithValue }) => {
    try {
      const response = await fetch('/config.json');
      if (!response.ok) {
        throw new Error(`Failed to fetch config: ${response.statusText}`);
      }
      const data = await response.json();
      return data;
    } catch (err) {
      console.error("Could not load config.json", err);
      return rejectWithValue(err.message);
    }
  }
);

export const revertToDefaults = createAsyncThunk(
  'config/revert',
  async (_, { dispatch }) => {
    // A list of all keys that are used for storing config overrides
    const configKeys = [
      'hostServer',
      'applicationAlias',
      'persona',
      'channelConfigOverrides',
      'defaultMessages',
      'defaultEmails',
      'pegaInfinityVersion',
      'backgroundColor',
      'logoSrc'
    ];

    // Clear all relevant localStorage items
    configKeys.forEach(key => localStorage.removeItem(key));
    
    // After clearing, re-fetch the original configuration to reset the state
    await dispatch(fetchConfig());
  }
);

const initialState = {
  currentChannel: 'email',
  channels: ['email'], // Will be populated from config
  channelConfig: {}, // Populated by fetchConfig
  messages: [],
  emails: [],
  defaultEmails: [],
  defaultMessages: [],
  status: 'idle',
  error: null,
  isConfigModalOpen: false,
  hostServer: 'yourHost',
  applicationAlias: 'yourApp',
  persona: '',
  resetCounter: 0, // Add a counter to trigger resets in components
  smsJustReceived: false, // Flag to control typing animation
  pendingMessage: null, // To hold a new SMS before it's displayed
  selectedEmailId: null,
  isViewingEmail: false,
  newlyReceivedEmailId: null,
  isCallInProgress: false,
  activeCallContact: null,
  calendarDate: null, // Add this to store the date for the calendar animation
  lastAnimatedCalendarDate: null, // Track last animated calendar date globally
  agentMessages: [],
  agentStatus: 'idle',
  isListening: false,
  isThinking: false,
  isSpeaking: false,
  followMode: true, // Default to true
  isVibrating: false,
  pegaInfinityVersion: '25.1.0',
  callInfo: null, // To store info about an incoming call
  browserUrl: null, // <-- add this to initialState
  appUrl: null,
  backgroundColor: '#f0f4f8',
  logoSrc: '',
  employeePaneSrc: 'https://wwww.labb.ai', // Add this to store the top-level employee pane src
  calendarUpdateFromWebSocket: false,
  pegaContextID: null,
  pegaConversationID: null,
  pegaAccessToken: null,
};

const channelSlice = createSlice({
  name: 'channel',
  initialState,
  reducers: {
    setChannel(state, action) {
      state.currentChannel = action.payload;
      state.animationKey = (state.animationKey || 0) + 1;
    },
    setFollowMode(state, action) {
      state.followMode = action.payload;
    },
    toggleFollowMode(state) {
      state.followMode = !state.followMode;
    },
    updateConfig(state, action) {
      const { hostServer, applicationAlias, persona, pegaInfinityVersion, backgroundColor, logoSrc } = action.payload;
      state.hostServer = hostServer;
      state.applicationAlias = applicationAlias;
      state.persona = persona;
      if (pegaInfinityVersion) {
        state.pegaInfinityVersion = pegaInfinityVersion;
        localStorage.setItem('pegaInfinityVersion', pegaInfinityVersion);
      }
      if (backgroundColor) {
        state.backgroundColor = backgroundColor;
        localStorage.setItem('backgroundColor', backgroundColor);
      }
      if (logoSrc) {
        state.logoSrc = logoSrc;
        localStorage.setItem('logoSrc', logoSrc);
      }

      // Persist to localStorage
      localStorage.setItem('hostServer', hostServer);
      localStorage.setItem('applicationAlias', applicationAlias);
      localStorage.setItem('persona', persona);
    },
    updateChannelConfig(state, action) {
      // Update channelConfig by merging the payload
      state.channelConfig = { ...state.channelConfig, ...action.payload };
      // Persist only the overrides to localStorage
      const storedOverrides = JSON.parse(localStorage.getItem('channelConfigOverrides')) || {};
      const newOverrides = { ...storedOverrides, ...action.payload };
      localStorage.setItem('channelConfigOverrides', JSON.stringify(newOverrides));
    },
    updateDefaultContent(state, action) {
      const { defaultMessages, defaultEmails } = action.payload;
      // Update the defaults that are used for reset
      state.defaultMessages = defaultMessages;
      state.defaultEmails = defaultEmails;
      // Also update the live message lists to reflect the new defaults immediately
      state.messages = defaultMessages;
      state.emails = defaultEmails;
      // Persist the new defaults to localStorage so they are loaded on next visit
      localStorage.setItem('defaultMessages', JSON.stringify(defaultMessages));
      localStorage.setItem('defaultEmails', JSON.stringify(defaultEmails));
    },
    toggleConfigModal(state) {
      state.isConfigModalOpen = !state.isConfigModalOpen;
    },
    resetState(state) {
      // Reset the live lists to the current defaults.
      // These defaults might have been updated in the config modal.
      state.messages = state.defaultMessages || [];
      state.emails = state.defaultEmails || [];
      const defaultAgentMessage = { sender: "", text: "" };
      state.agentMessages = [defaultAgentMessage];

      // Now, persist this reset state back to localStorage.
      // This ensures that if the user refreshes, the app loads the cleared state.
      localStorage.setItem('sms_messages', JSON.stringify(state.messages));
      localStorage.setItem('email_messages', JSON.stringify(state.emails));
      localStorage.setItem('agent_messages', JSON.stringify(state.agentMessages));

      // Also remove the 'overrides' for defaults, as we are resetting to them.
      localStorage.removeItem('defaultMessages');
      localStorage.removeItem('defaultEmails');
      
      // Increment the counter to signal a reset to components
      state.resetCounter = state.resetCounter + 1;
    },
    addMessage(state, action) {
      const message = action.payload;
      // Append the new message to the live messages array
      state.messages.push(message);
      // Persist updated messages to localStorage
      localStorage.setItem('sms_messages', JSON.stringify(state.messages));
    },
    addEmail(state, action) {
      const payload = action.payload;
      // Add a unique ID and transform payload to match frontend data structure
      const newEmail = {
        id: `email_${Date.now()}`,
        read: false,
        subject: payload.subject,
        body: payload.body,
        sender: payload.senderName ? { name: payload.senderName } : (payload.sender || 'Unknown Sender'),
        date: payload.date || payload.timestamp || new Date().toISOString(),
        attachments: payload.attachments || (payload.attachment ? [{ name: 'Attachment', url: payload.attachment }] : []),
      };
      state.emails.unshift(newEmail);
      state.newlyReceivedEmailId = newEmail.id; // Flag this email as new for animation
      // Persist updated emails to localStorage
      localStorage.setItem('email_messages', JSON.stringify(state.emails));
    },
    setEmailRead(state, action) {
      const emailId = action.payload;
      const email = state.emails.find(e => e.id === emailId);
      if (email) {
        email.read = true;
        // Persist updated emails to localStorage
        localStorage.setItem('email_messages', JSON.stringify(state.emails));
      }
    },
    setSelectedEmailId(state, action) {
      state.selectedEmailId = action.payload;
    },
    setIsViewingEmail(state, action) {
      state.isViewingEmail = action.payload;
      if (action.payload === false) {
        // When leaving detail view, clear selection
        state.selectedEmailId = null;
      }
    },
    viewEmail(state, action) {
      const emailId = action.payload;
      state.selectedEmailId = emailId;
      state.isViewingEmail = true;
      const email = state.emails.find(e => e.id === emailId);
      if (email) {
        email.read = true;
        // Persist updated emails to localStorage
        localStorage.setItem('email_messages', JSON.stringify(state.emails));
      }
    },
    clearNewEmailAnimation: (state) => {
      state.newlyReceivedEmailId = null;
    },
    setCallInProgress: (state, action) => {
      state.isCallInProgress = action.payload;
      // If the call is ending, clear the active contact, callInfo, and stop vibrating
      if (!action.payload) {
        state.activeCallContact = null;
        state.callInfo = null;
        state.isVibrating = false;
      }
    },
    setActiveCallContact: (state, action) => {
      state.activeCallContact = action.payload;
    },
    setPendingMessage: (state, action) => {
      state.pendingMessage = action.payload;
      state.smsJustReceived = true;
    },
    commitPendingMessage(state) {
      // The animation is done. Commit the pending message to the list.
      if (state.pendingMessage) {
        state.messages.push(state.pendingMessage);
        // After updating the messages array, save it to localStorage.
        localStorage.setItem('sms_messages', JSON.stringify(state.messages));
      }
      // Reset the pending state.
      state.pendingMessage = null;
      state.smsJustReceived = false;
    },
    // Agent Assistant Reducers
    addAgentMessage(state, action) {
      state.agentMessages.push(action.payload);
      localStorage.setItem('agent_messages', JSON.stringify(state.agentMessages));
    },
    setAgentStatus(state, action) {
      const { isListening, isThinking, isSpeaking, agentStatus } = action.payload;
      state.isListening = isListening ?? state.isListening;
      state.isThinking = isThinking ?? state.isThinking;
      state.isSpeaking = isSpeaking ?? state.isSpeaking;
      if (agentStatus) state.agentStatus = agentStatus;
    },
    resetAgent(state) {
      state.agentMessages = [];
      state.pegaContextID = null;
      state.pegaConversationID = null;
      localStorage.setItem('agent_messages', JSON.stringify([]));
      localStorage.removeItem('pegaContextID');
      localStorage.removeItem('pegaConversationID');
    },
    setVibrating(state, action) {
      state.isVibrating = action.payload;
    },
    setCalendarDate(state, action) {
      state.calendarDate = action.payload;
      state.calendarUpdateFromWebSocket = true;
    },
    resetCalendarUpdateFromWebSocket(state) {
      state.calendarUpdateFromWebSocket = false;
    },
    setLastAnimatedCalendarDate(state, action) {
      state.lastAnimatedCalendarDate = action.payload;
    },
    setBrowserUrl: (state, action) => {
      state.browserUrl = action.payload; // <-- just set the top-level field
    },
    setAppUrl: (state, action) => {
      state.appUrl = action.payload;
    },
    setCallInfo(state, action) {
      state.callInfo = action.payload;
    },
    setAppChannelUrl: (state, action) => {
      const { url } = action.payload;
      if (state.channelConfig.app) {
        state.channelConfig.app.url = url;
      }
    },
    setEmployeePaneSrc: (state, action) => {
      state.employeePaneSrc = action.payload;
    },
    setPegaContextID: (state, action) => {
      state.pegaContextID = action.payload;
      localStorage.setItem('pegaContextID', JSON.stringify(action.payload));
    },
    setPegaConversationID: (state, action) => {
      state.pegaConversationID = action.payload;
      localStorage.setItem('pegaConversationID', JSON.stringify(action.payload));
    },
    clearPegaConversationID: (state) => {
      state.pegaConversationID = null;
      localStorage.removeItem('pegaConversationID');
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchConfig.pending, (state) => {
        state.status = 'loading';
      })
      .addCase(fetchConfig.fulfilled, (state, action) => {
        state.status = 'succeeded';
        let config = action.payload;

        // Temporary migration: rename selfservice to browser for this session
        if (config.channels && config.channels.selfservice) {
          config.channels.browser = { ...config.channels.selfservice };
          delete config.channels.selfservice;
        }

        // 1. Get base configuration from the fetched file
        const baseChannelConfigData = config.channels || {};
        const baseChannels = Object.keys(baseChannelConfigData); // Correctly get keys from the object

        // 2. Get any overrides from localStorage
        const storedChannelOverrides = JSON.parse(localStorage.getItem('channelConfigOverrides') || '{}');
        
        // Also migrate any stored overrides
        if (storedChannelOverrides.selfservice) {
          storedChannelOverrides.browser = { ...storedChannelOverrides.selfservice };
          delete storedChannelOverrides.selfservice;
          localStorage.setItem('channelConfigOverrides', JSON.stringify(storedChannelOverrides));
        }

        // 3. Set the definitive list of channels from the config file
        state.channels = baseChannels;

        // 4. Merge channel config (base + overrides)
        state.channelConfig = baseChannels.reduce((acc, channelId) => {
          const baseConf = baseChannelConfigData[channelId] || {};
          const storedConf = storedChannelOverrides[channelId] || {};
          
          // Default 'visible' to true if not specified in either base or stored config
          const isVisible = typeof storedConf.visible !== 'undefined' 
            ? storedConf.visible 
            : (typeof baseConf.visible !== 'undefined' ? baseConf.visible : true);

          acc[channelId] = {
            ...baseConf,
            ...storedConf,
            visible: isVisible,
          };
          return acc;
        }, {});

        // 5. Set default content (localStorage override if present)
        // Ensure default emails have the correct sender structure.
        const processEmails = (emails) => {
          if (!emails) return null;
          return emails.map(email => {
            const senderName = email.senderName || (typeof email.sender === 'object' ? email.sender.name : email.sender) || "Labb Customer";
            return {
              ...email,
              sender: { name: senderName }
            };
          });
        };

        const baseDefaultEmails = config.defaultEmails || [];
        const storedDefaultMessages = JSON.parse(localStorage.getItem('defaultMessages') || 'null');
        const storedDefaultEmails = JSON.parse(localStorage.getItem('defaultEmails') || 'null');
        const storedMessages = JSON.parse(localStorage.getItem('sms_messages') || 'null');
        const storedEmails = JSON.parse(localStorage.getItem('email_messages') || 'null');
        const storedAgentMessages = JSON.parse(localStorage.getItem('agent_messages') || 'null');

        // 4. Merge channel config (base + overrides)
        state.channelConfig = baseChannels.reduce((acc, channelId) => {
          acc[channelId] = {
            ...(baseChannelConfigData[channelId] || {}),
            ...(storedChannelOverrides[channelId] || {}),
          };
          return acc;
        }, {});

        // 5. Set default content (localStorage override if present)
        state.defaultMessages = storedDefaultMessages || config.defaultMessages || [];
        state.defaultEmails = processEmails(storedDefaultEmails) || processEmails(baseDefaultEmails);

        // 6. Initialize live content (use stored session if available, otherwise use defaults)
        state.messages = storedMessages || state.defaultMessages;
        state.emails = processEmails(storedEmails) || state.defaultEmails;
        state.agentMessages = storedAgentMessages || [{ sender: "other", text: "Hello! How can I help you today?" }];
        state.pegaContextID = JSON.parse(localStorage.getItem('pegaContextID')) || null;
        state.pegaConversationID = JSON.parse(localStorage.getItem('pegaConversationID')) || null;
        
        // 7. Initialize other config values (localStorage override if present)
        state.hostServer = localStorage.getItem('hostServer') || config.hostServer || '';
        state.applicationAlias = localStorage.getItem('applicationAlias') || config.applicationAlias || '';
        state.persona = localStorage.getItem('persona') || config.persona || '';
        state.pegaInfinityVersion = localStorage.getItem('pegaInfinityVersion') || config.pegaInfinityVersion || '25.1.0';
        state.backgroundColor = localStorage.getItem('backgroundColor') || config.backgroundColor || '#f0f4f8';
        state.logoSrc = localStorage.getItem('logoSrc') || config.logoSrc || '';
        state.employeePaneSrc = storedChannelOverrides.employee?.src || config.employee?.src || '';
      })
      .addCase(fetchConfig.rejected, (state, action) => {
        state.status = 'failed';
        state.error = action.payload;
      });
  },
});

export const { 
  setChannel, 
  updateConfig, 
  updateChannelConfig, 
  updateDefaultContent, 
  toggleConfigModal, 
  resetState, 
  addMessage, 
  addEmail, 
  setEmailRead,
  setSelectedEmailId,
  setIsViewingEmail,
  viewEmail,
  clearNewEmailAnimation,
  setCallInProgress,
  setActiveCallContact,
  setPendingMessage,
  commitPendingMessage,
  addAgentMessage,
  setAgentStatus,
  resetAgent,
  toggleFollowMode,
  setFollowMode,
  setVibrating,
  setCalendarDate, // Export the new action
  resetCalendarUpdateFromWebSocket, // Export the new action
  setLastAnimatedCalendarDate, // Export the new action
  setBrowserUrl, // Export the new setBrowserUrl action
  setAppUrl,
  setCallInfo,
  setAppChannelUrl, // Export the new setAppChannelUrl action
  setEmployeePaneSrc, // Export the new action
  setPegaContextID,
  setPegaConversationID,
  clearPegaConversationID,
  setPegaAccessToken,
} = channelSlice.actions;
export default channelSlice.reducer;
