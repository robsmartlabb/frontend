import { useEffect } from "react";
import { useDispatch, useSelector } from 'react-redux';
import { 
  addMessage, 
  addEmail, 
  setChannel, 
  setPendingMessage, 
  viewEmail,
  setCalendarDate,
  setBrowserUrl,
  setAppUrl,
  setCallInfo,
  setEmployeePaneSrc
} from "../features/channelSlice";
import { addNotification } from "../features/notificationSlice";
import { setLiveVideo } from "../features/liveSlice";

// This hook manages all WebSocket connections for the application.
export default function useWebSocket() {
  const dispatch = useDispatch();
  const { 
    hostServer, 
    applicationAlias, 
    persona, 
    channelConfig, 
    currentChannel, 
    followMode,
    isViewingEmail,
    isCallInProgress
  } = useSelector((state) => state.channel);

  console.log('useWebSocket hook loaded', { hostServer, applicationAlias, persona });

  // Effect for the Customer WebSocket (/ws/customer)
  useEffect(() => {
    let ws;
    let reconnectTimer;

    function connect() {
      if (!applicationAlias || !hostServer) {
        console.warn("Customer WS delayed: hostServer or applicationAlias is not yet available.");
        return;
      }

      const wsProtocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      const wsHost = window.location.host;
      const wsUrl = `${wsProtocol}//${wsHost}/ws/customer?hostName=${hostServer}&appAlias=${applicationAlias}&persona=${persona || ''}`;
      
      console.log(`Connecting Customer WS to: ${wsUrl} for alias: ${applicationAlias}`);
      ws = new window.WebSocket(wsUrl);

      ws.onopen = () => {
        console.log('Customer WS connection established');
      };

      ws.onclose = () => {
        console.log('Customer WS connection closed. Reconnecting...');
        clearTimeout(reconnectTimer);
        reconnectTimer = setTimeout(connect, 2000);
      };

      ws.onerror = (err) => {
        console.error('Customer WS error - connection failed', err);
        ws.close();
      };

      ws.onmessage = (event) => {
        try {
          const msg = JSON.parse(event.data);
          
          if (msg.hostServer !== hostServer || msg.applicationAlias !== applicationAlias) {
            return;
          }

          if (persona && msg.persona !== persona) {
            return;
          }

          const messageType = msg.type;

          if (messageType === 'sms') {
            if (followMode) {
              dispatch(setPendingMessage(msg.payload));
              dispatch(setChannel('sms'));
            } else {
              if (currentChannel === 'sms') {
                dispatch(setPendingMessage(msg.payload));
              } else {
                if (msg.payload.sender !== 'me') {
                  dispatch(addMessage(msg.payload));
                  dispatch(addNotification({
                    message: `${channelConfig.sms?.subtitle || 'New Message'}: ${msg.payload.text}`,
                    type: 'info',
                    channel: 'sms'
                  }));
                }
              }
            }
          } else if (messageType === 'email') {
            const newEmail = {
              id: msg.payload.id || `email-${Date.now()}`,
              senderName: msg.payload.senderName,
              subject: msg.payload.subject,
              timestamp: msg.payload.timestamp || new Date().toISOString(),
              body: msg.payload.body,
              attachments: msg.payload.attachments || [],
              isRead: false,
            };
            dispatch(addEmail(newEmail));

            if (followMode) {
              if (currentChannel === 'email') {
                if (isViewingEmail) {
                  // Rule 5
                  dispatch(addNotification({
                    message: `New Email from ${newEmail.senderName}: ${newEmail.subject}`,
                    type: 'info',
                    channel: 'email'
                  }));
                }
                // Rule 1 is handled by the logic in EmailView.js
              } else {
                // Rule 3
                dispatch(setChannel('email'));
              }
            } else {
              if (currentChannel === 'email') {
                if (isViewingEmail) {
                  // Rule 6
                  dispatch(addNotification({
                    message: `New Email from ${newEmail.senderName}: ${newEmail.subject}`,
                    type: 'info',
                    channel: 'email'
                  }));
                }
                // Rule 2: do nothing special, just add the email
              } else {
                // Rule 4
                dispatch(addNotification({
                  message: `New Email from ${newEmail.senderName}: ${newEmail.subject}`,
                  type: 'info',
                  channel: 'email'
                }));
              }
            }
          } else if (messageType === 'calendar') {
            dispatch(setCalendarDate(msg.payload.time));
            if (followMode) {
              dispatch(setChannel('calendar'));
            } else {
              // Only notify if not already on calendar channel
              if (currentChannel !== 'calendar') {
                const dateObj = new Date(msg.payload.time);
                const shortDate = dateObj.toLocaleDateString(undefined, { year: '2-digit', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' });
                dispatch(addNotification({
                  message: `Calendar updated to ${shortDate}`,
                  type: 'info',
                  channel: 'calendar'
                }));
              }
              // Always progress to the date (setCalendarDate is always called above)
            }
          } else if (messageType === 'browser') {
            dispatch(setBrowserUrl(msg.payload.url)); // Pass just the URL string
            if (followMode) {
              dispatch(setChannel('browser'));
            } else {
              // Only notify if not already on browser channel
              if (currentChannel !== 'browser') {
                dispatch(addNotification({
                  message: `New content available in browser`,
                  type: 'info',
                  channel: 'browser'
                }));
              }
            }
          } else if (messageType === 'app') {
            dispatch(setAppUrl(msg.payload.url));
            if (followMode) {
              dispatch(setChannel('app'));
            } else {
              if (currentChannel !== 'app') {
                dispatch(addNotification({
                  message: 'New content available in app',
                  type: 'info',
                  channel: 'app'
                }));
              }
            }
          } else if (messageType === 'call') {
            dispatch(setCallInfo(msg.payload));
            if (!isCallInProgress) {
              dispatch(setChannel('call'));
            }
          } else if (messageType === 'offer') {
            dispatch(addNotification({
              image: msg.payload.image,
              title: msg.payload.title,
              message: msg.payload.message,
              type: 'info',
              channel: 'offer',
              action: msg.payload.action
            }));
          } else if (messageType === 'employee') {
            // Set the employee pane URL and always expand the panel
            if (msg.payload && msg.payload.url) {
              dispatch(setEmployeePaneSrc(msg.payload.url));
            }
            // Always expand the employee panel (employeeSlice)
            dispatch({ type: 'employee/setEmployeeExpanded', payload: true });
            if (followMode) {
              // Optionally, switch to a channel or show a notification if needed
              // dispatch(setChannel('employee')); // Only if you have an employee channel
            } else {
              dispatch(addNotification({
                message: 'Employee panel updated',
                type: 'info',
                channel: 'employee'
              }));
            }
          }
        } catch (err) {
          console.error("Error parsing Customer WS message", err);
        }
      };
    }
    
    connect();

    return () => {
      if (ws) {
        ws.onclose = null;
        ws.close();
        clearTimeout(reconnectTimer);
      }
    };
  }, [hostServer, applicationAlias, persona, dispatch, channelConfig, currentChannel, followMode, isViewingEmail, isCallInProgress]);

  // Effect for the live WebSocket (/ws/live)
  useEffect(() => {
    let liveWs;
    let reconnectTimer;

    function connectLive() {
      if (!applicationAlias || !hostServer) {
        console.warn("live WS delayed: hostServer or applicationAlias is not yet available.");
        return;
      }

      const wsProtocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      const wsHost = window.location.host;
      const wsUrl = `${wsProtocol}//${wsHost}/ws/live?hostName=${hostServer}&appAlias=${applicationAlias}&persona=${persona || ''}`;

      console.log(`Connecting live WS to: ${wsUrl}`);
      liveWs = new window.WebSocket(wsUrl);

      liveWs.onopen = () => {
        console.log('live WS connection established');
      };

      liveWs.onclose = () => {
        console.log('live WS connection closed. Reconnecting...');
        clearTimeout(reconnectTimer);
        reconnectTimer = setTimeout(connectLive, 2000);
      };

      liveWs.onerror = (err) => {
        console.error('live WS error - connection failed', err);
        liveWs.close();
      };

      liveWs.onmessage = (event) => {
        try {
          const msg = JSON.parse(event.data);
          console.log('live WS message received:', msg);

          if (msg.hostServer !== hostServer || msg.applicationAlias !== applicationAlias) {
            return;
          }

          if (persona && msg.persona !== persona) {
            return;
          }
          
          if (msg.type === 'video') {
            // Always update the live video state
            dispatch(setLiveVideo(msg));
            // Only switch to 'live' channel if followMode is true
            if (followMode) {
              // Only switch to 'live' channel, do not notify if already on live
              if (currentChannel !== 'live') {
                dispatch(setChannel('live'));
              }
            } else {
              // Only notify if not already on live channel
              if (currentChannel !== 'live') {
                dispatch(addNotification({
                  message: 'Live event started',
                  type: 'info',
                  channel: 'live'
                }));
              }
            }
          } else {
            console.warn('Invalid message format received on live WS:', msg);
          }
        } catch (err) {
          console.error("Error parsing live WS message", err);
        }
      };
    }

    connectLive();

    return () => {
      if (liveWs) {
        liveWs.onclose = null;
        liveWs.close();
        clearTimeout(reconnectTimer);
      }
    };
  }, [hostServer, applicationAlias, persona, dispatch, followMode]);
}
