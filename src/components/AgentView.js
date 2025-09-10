import React, { useEffect, useRef, useState, useCallback } from "react";
import { useSelector, useDispatch } from "react-redux";
import { IconButton } from "@mui/material";
import MicIcon from "@mui/icons-material/Mic";
import StopIcon from "@mui/icons-material/Stop";
import ArrowBackIosNewIcon from "@mui/icons-material/ArrowBackIosNew";
import { addAgentMessage, setAgentStatus, resetAgent, setPegaConversationID, clearPegaConversationID } from "../features/channelSlice";
import { startConversation, sendMessage, closeConversation } from '../utils/pegaApi';
import AnimatedResponse from "./AnimatedResponse";

const AgentViewStyles = () => (
  <style>{`
    .agent-avatar-large {
      width: 120px;
      height: 120px;
      background: linear-gradient(145deg, #a855f7, #6d28d9);
      border-radius: 50%;
      display: flex;
      align-items: center;
      justify-content: center;
      box-shadow: 0 8px 25px rgba(128, 90, 213, 0.5);
    }

    .agent-avatar-large.is-listening {
      animation: spin 1.5s linear infinite;
    }
    .agent-avatar-large.is-speaking {
      animation: pulse 1.5s ease-in-out infinite;
    }
    .agent-avatar-large.is-thinking {
      animation: breathe 2s ease-in-out infinite;
    }

    @keyframes spin {
      from { transform: rotate(0deg); }
      to { transform: rotate(360deg); }
    }
    @keyframes breathe {
      0%, 100% { transform: scale(1); }
      50% { transform: scale(1.02); }
    }

    .mic-button {
      transition: all 0.2s ease-in-out;
    }
    .mic-button.is-recording {
      transform: scale(1.1);
      background-color: #ef4444 !important;
    }
    .mic-button.is-speaking {
      animation: pulse 1.5s ease-in-out infinite;
    }
    @keyframes pulse {
      0%, 100% { transform: scale(1); }
      50% { transform: scale(1.05); }
    }

    .word {
      opacity: 0;
      transition: opacity 0.4s ease-in-out;
    }
    .word.visible {
      opacity: 1;
    }
  `}</style>
);

function Avatar({ isThinking, isListening, isSpeaking }) {
  let anim = "";
  if (isListening) anim = "is-listening";
  else if (isSpeaking) anim = "is-speaking";
  else if (isThinking) anim = "is-thinking";
  const agentConfig = useSelector((state) => state.channel.channelConfig.agent);
  const gradient = `linear-gradient(145deg, ${agentConfig?.color || '#a855f7'}, #6d28d9)`;
  const avatarUrl = agentConfig?.avatar;

  return (
    <div className={`agent-avatar-large mb-6 flex-shrink-0 ${anim}`} style={{background: gradient, position: 'relative', overflow: 'hidden'}}>
      {avatarUrl ? (
        <img src={avatarUrl} alt="Agent Avatar" className="w-full h-full object-cover rounded-full" style={{position: 'absolute', top: 0, left: 0, width: '100%', height: '100%'}} />
      ) : (
        <svg xmlns="http://www.w3.org/2000/svg" className="h-16 w-16 text-white" viewBox="0 0 20 20" fill="currentColor"><path fillRule="evenodd" d="M11.3 1.046A1 1 0 0112 2v5h4a1 1 0 01.82 1.573l-7 10A1 1 0 018 18v-5H4a1 1 0 01-.82-1.573l7-10a1 1 0 011.12-.38z" clipRule="evenodd" /></svg>
      )}
    </div>
  );
}

function Header() {
  const { channelConfig, currentChannel } = useSelector((state) => state.channel);
  const meta = channelConfig[currentChannel] || {};

  return (
    <div className="text-center mb-8">
      <h1 className="text-3xl font-bold text-gray-800">{meta.title || 'Agent'}</h1>
      {meta.subtitle && <p className="text-md text-gray-500 mt-1">{meta.subtitle}</p>}
    </div>
  );
}

function MicrophoneButton({ onStart, onStop, isRecording, isSpeaking, isPlaying, onStopAudio }) {
  const buttonClass = `mic-button ${isRecording ? 'is-recording' : ''} ${isSpeaking ? 'is-speaking' : ''}`;
  if (isPlaying) {
    return (
      <IconButton onClick={onStopAudio} className={buttonClass} aria-label="Stop audio"
        sx={{
          width: '64px',
          height: '64px',
          backgroundColor: '#ef4444',
          color: 'white',
          '&:hover': { backgroundColor: '#dc2626' }
        }}
      >
        <StopIcon sx={{ fontSize: '32px' }} />
      </IconButton>
    );
  }
  return (
    <IconButton onClick={isRecording ? onStop : onStart} className={buttonClass} aria-label={isRecording ? 'Stop recording' : 'Start recording'}
      sx={{
        width: '64px',
        height: '64px',
        backgroundColor: isRecording ? '#ef4444' : '#3b82f6',
        color: 'white',
        '&:hover': {
          backgroundColor: isRecording ? '#dc2626' : '#2563eb',
        }
      }}
    >
      <MicIcon sx={{ fontSize: '32px' }} />
    </IconButton>
  );
}

const useVoiceRecording = (onStopRecording, audioContextRef) => {
  const [isRecording, setIsRecording] = useState(false);
  const [permissionError, setPermissionError] = useState(false);
  const mediaRecorderRef = useRef(null);
  const audioChunksRef = useRef([]);

  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      audioContextRef.current = new (window.AudioContext || window.webkitAudioContext)();
      const source = audioContextRef.current.createMediaStreamSource(stream);
      mediaRecorderRef.current = new MediaRecorder(stream);

      mediaRecorderRef.current.ondataavailable = (event) => {
        audioChunksRef.current.push(event.data);
      };

      mediaRecorderRef.current.onstop = () => {
        const audioBlob = new Blob(audioChunksRef.current, { type: 'audio/webm' });
        onStopRecording(audioBlob);
        audioChunksRef.current = [];
        stream.getTracks().forEach(track => track.stop());
      };

      mediaRecorderRef.current.start();
      setIsRecording(true);
      setPermissionError(false);
    } catch (error) {
      console.error("Error accessing microphone:", error);
      setPermissionError(true);
      setIsRecording(false);
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state === 'recording') {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
    }
  };

  return {
    isRecording,
    permissionError,
    startRecording,
    stopRecording,
  };
};

export default function AgentView() {
  const dispatch = useDispatch();
  const {
    agentStatus,
    agentMessages,
    channelConfig,
    pegaContextID,
    pegaConversationID,
  } = useSelector((state) => state.channel);
  const agentConfig = channelConfig.agent;

  const handleStopRecording = (audioBlob) => {
    dispatch(setAgentStatus({ agentStatus: 'thinking' }));
    sendAudioToServer(audioBlob);
  };

  const audioContextRef = useRef(null);
  const ensureAudioContextResumed = () => {
    // Placeholder for audio context resume logic
  };

  const { isRecording, permissionError, startRecording, stopRecording } = useVoiceRecording(
    handleStopRecording,
    audioContextRef
  );

  const isListening = agentStatus === 'listening';
  const isThinking = agentStatus === 'thinking';
  const isSpeaking = agentStatus === 'speaking';
  const [showFullText, setShowFullText] = useState(false);
  const [showConversation, setShowConversation] = useState(false);
  const animatedResponseRef = useRef();

  useEffect(() => {
    // Only close conversation and reset agent on full app unmount, not after every response
    return () => {
      // Remove closeConversation and resetAgent from here
      // Conversation should persist until user clicks reset
    };
  }, []);

  useEffect(() => {
    if (isRecording) {
      dispatch(setAgentStatus({ agentStatus: 'listening' }));
    }
  }, [isRecording, dispatch]);

  const sendAudioToServer = async (audioBlob) => {
    const formData = new FormData();
    formData.append('audio', audioBlob, 'recording.webm');
    
    try {
      const response = await fetch('/api/v1/speech-to-text', {
        method: 'POST',
        body: formData,
      });
      const data = await response.json();
      if (response.ok) {
        dispatch(addAgentMessage({ sender: 'user', text: data.transcript }));
        getAndPlayResponse(data.transcript);
      } else {
        throw new Error(data.error || 'Server error');
      }
    } catch (error) {
      console.error('Error sending audio:', error);
      dispatch(addAgentMessage({ sender: 'agent', text: "Sorry, I couldn't process that." }));
      dispatch(setAgentStatus({ agentStatus: 'idle' }));
    }
  };

  const getAndPlayResponse = async (transcript) => {
    dispatch(setAgentStatus({ agentStatus: 'thinking' }));

    if (!agentConfig || !agentConfig.agentID || !agentConfig.auth) {
      dispatch(addAgentMessage({ sender: 'agent', text: "The agent is not configured. Please set the Agent ID and authentication details in the configuration." }));
      dispatch(setAgentStatus({ agentStatus: 'idle' }));
      return;
    }

    try {
      let agentResponse;
      if (pegaConversationID) {
        agentResponse = await sendMessage(agentConfig.agentID, pegaConversationID, transcript, agentConfig.auth);
      } else {
        const newConversation = await startConversation(agentConfig.agentID, pegaContextID, agentConfig.auth);
        dispatch(setPegaConversationID(newConversation.ID));
        agentResponse = newConversation;
      }

      const responseText = agentResponse.response;
      
      const ttsResponse = await fetch('/api/v1/text-to-speech', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: responseText }),
      });

      if (!ttsResponse.ok) {
        throw new Error('Failed to get audio from TTS service.');
      }

      const ttsData = await ttsResponse.json();
      
      dispatch(addAgentMessage({
        sender: 'agent',
        text: responseText,
        audioContent: ttsData.audioContent,
        timepoints: ttsData.timepoints,
      }));

      dispatch(setAgentStatus({ agentStatus: 'speaking' }));

    } catch (error) {
      console.error('Error in conversation flow:', error);
      dispatch(addAgentMessage({ sender: 'agent', text: "Sorry, something went wrong." }));
      dispatch(setAgentStatus({ agentStatus: 'idle' }));
    }
  };

  const lastAgentMessage = agentMessages.filter(m => m.sender === 'agent').pop();

  const handleStopAudio = () => {
    if (animatedResponseRef.current && animatedResponseRef.current.stopAudio) {
      animatedResponseRef.current.stopAudio();
    }
    setShowFullText(true);
    dispatch(setAgentStatus({ agentStatus: 'idle' }));
  };

  useEffect(() => {
    if (agentStatus !== 'speaking') {
      setShowFullText(false);
    }
  }, [agentStatus]);

  // Conversation view in-device (not modal)
  const transcriptScrollRef = useRef();
  const transcriptScrollPos = useRef(0);

  // Save scroll position on unmount
  useEffect(() => {
    return () => {
      if (transcriptScrollRef.current) {
        transcriptScrollPos.current = transcriptScrollRef.current.scrollTop;
      }
    };
  }, [showConversation]);

  // Restore scroll position on mount
  useEffect(() => {
    if (showConversation && transcriptScrollRef.current) {
      transcriptScrollRef.current.scrollTop = transcriptScrollPos.current;
    }
  }, [showConversation]);

  // --- Drag-to-scroll logic for transcript view ---
  const isDragging = useRef(false);
  const startY = useRef(0);
  const scrollTop = useRef(0);

  const handleMouseDown = (e) => {
    if (!transcriptScrollRef.current) return;
    isDragging.current = true;
    const y = e.touches ? e.touches[0].clientY : e.clientY;
    startY.current = y;
    scrollTop.current = transcriptScrollRef.current.scrollTop;
    transcriptScrollRef.current.style.cursor = 'grabbing';
    transcriptScrollRef.current.style.userSelect = 'none';
  };

  const handleMouseMove = (e) => {
    if (!isDragging.current || !transcriptScrollRef.current) return;
    e.preventDefault();
    const y = e.touches ? e.touches[0].clientY : e.clientY;
    const walk = y - startY.current;
    transcriptScrollRef.current.scrollTop = scrollTop.current - walk;
  };

  const handleMouseUp = () => {
    isDragging.current = false;
    if (transcriptScrollRef.current) {
      transcriptScrollRef.current.style.cursor = 'grab';
      transcriptScrollRef.current.style.userSelect = 'auto';
    }
  };

  useEffect(() => {
    const el = transcriptScrollRef.current;
    if (!el) return;
    el.addEventListener('mousedown', handleMouseDown);
    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mouseup', handleMouseUp);
    el.addEventListener('touchstart', handleMouseDown, { passive: true });
    window.addEventListener('touchmove', handleMouseMove);
    window.addEventListener('touchend', handleMouseUp);
    return () => {
      if (el) el.removeEventListener('mousedown', handleMouseDown);
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
      window.removeEventListener('touchmove', handleMouseMove);
      window.removeEventListener('touchend', handleMouseUp);
    };
  }, [showConversation]);

  const ConversationView = () => (
    <div className="absolute inset-0 bg-white z-40 flex flex-col">
      <div className="flex items-center justify-between p-4 border-b">
        <h2 className="text-lg font-bold">Transcript</h2>
        <button className="flex items-center gap-1 px-3 py-1 rounded bg-gray-200 hover:bg-gray-300 text-gray-700 font-medium transition" onClick={() => setShowConversation(false)}>
          <ArrowBackIosNewIcon fontSize="small" />
          <span>Back to Voice</span>
        </button>
      </div>
      <div ref={transcriptScrollRef} className="flex-1 p-4 space-y-2" style={{overflow: 'hidden', cursor: 'grab', userSelect: 'auto'}}>
        {agentMessages.map((msg, i) => (
          <div
            key={i}
            className={`max-w-[75%] p-2 rounded flex flex-col ${msg.sender === 'agent' ? 'bg-purple-100 text-purple-900 float-left clear-both ml-0 mr-auto items-start' : 'bg-blue-100 text-blue-900 float-right clear-both mr-0 ml-auto items-end'}`}
            style={{ alignItems: msg.sender === 'agent' ? 'flex-start' : 'flex-end', float: msg.sender === 'agent' ? 'left' : 'right', clear: 'both', marginLeft: msg.sender === 'agent' ? 0 : 'auto', marginRight: msg.sender === 'agent' ? 'auto' : 0 }}
          >
            <span className="block text-xs font-semibold mb-1 opacity-70">
              {msg.sender === 'agent' ? 'Agent' : 'You'}
            </span>
            <span className="text-base">{msg.text}</span>
          </div>
        ))}
      </div>
    </div>
  );

  // Thinking/Working status
  const [thinkingStatus, setThinkingStatus] = useState('Thinking...');
  useEffect(() => {
    let timer;
    let isMounted = true;
    function loopStatus(current) {
      if (!isMounted || !isThinking) return;
      if (current === 'Thinking...') {
        setThinkingStatus('Working...');
        timer = setTimeout(() => loopStatus('Working...'), 2000);
      } else {
        setThinkingStatus('Thinking...');
        timer = setTimeout(() => loopStatus('Thinking...'), 5000);
      }
    }
    if (isThinking) {
      setThinkingStatus('Thinking...');
      timer = setTimeout(() => loopStatus('Thinking...'), 2000);
    }
    return () => {
      isMounted = false;
      if (timer) clearTimeout(timer);
    };
  }, [isThinking]);

  // Only animate if not on first load (i.e., not restoring from localStorage)
  const [hasAnimated, setHasAnimated] = useState(false);
  useEffect(() => {
    // If there is only one agent message and it is from localStorage, show full text
    if (agentMessages.length === 1 && !hasAnimated) {
      setShowFullText(true);
    } else if (agentMessages.length > 1) {
      setShowFullText(false);
      setHasAnimated(true);
    }
  }, [agentMessages.length]);

  return (
    <>
      <AgentViewStyles />
      <div className="bg-gray-50 h-full flex flex-col items-center justify-center p-6 font-inter relative">
        {showConversation && <ConversationView />}
        <div className={`flex flex-col items-center flex-grow w-full ${showConversation ? 'hidden' : ''}`} style={{paddingTop: '32px'}}>
          <div className="w-full flex flex-col items-center" style={{marginTop: '-32px'}}>
            <Header />
            <Avatar isThinking={isThinking} isListening={isListening} isSpeaking={isSpeaking} />
            {/* Status text below avatar, always reserve space */}
            <div className="mt-2 mb-4 min-h-[28px] flex items-center justify-center" style={{height: '28px'}}>
              <span className="text-gray-500 text-md" style={{opacity: (isRecording || isThinking) ? 1 : 0}}>
                {isRecording ? 'Listening...' : (isThinking ? thinkingStatus : '')}
              </span>
            </div>
          </div>
          {lastAgentMessage && (
            <div className="mb-6 text-center w-full flex flex-col items-center">
              <AnimatedResponse
                ref={animatedResponseRef}
                responseData={lastAgentMessage}
                onEnd={() => dispatch(setAgentStatus({ agentStatus: 'idle' }))}
                isVisible={!isListening && !isThinking}
                audioContext={audioContextRef.current}
                showFullText={showFullText || showConversation} // Always show full text in transcript view
                maxHeight="220px"
              />
            </div>
          )}
        </div>
        {/* Footer bar for mic and transcript, fixed to bottom of device */}
        <div className={`absolute left-0 right-0 bottom-0 w-full flex flex-col items-center justify-center py-4 border-t bg-white ${showConversation ? 'hidden' : ''}`}> 
          {permissionError && <p className="text-red-500 text-sm mb-4">Microphone access is required. Please enable it in your browser settings.</p>}
          <MicrophoneButton
            onStart={startRecording}
            onStop={stopRecording}
            isRecording={isRecording}
            isSpeaking={isSpeaking}
            isPlaying={isSpeaking && lastAgentMessage && lastAgentMessage.audioContent && !showFullText}
            onStopAudio={handleStopAudio}
          />
          <span
            className="mt-3 text-base text-gray-600 cursor-pointer select-none hover:text-blue-600 transition"
            onClick={() => setShowConversation(true)}
            style={{ fontWeight: 500 }}
          >
            View Transcript
          </span>
        </div>
      </div>
    </>
  );
}
