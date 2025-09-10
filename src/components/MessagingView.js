import React, { useEffect, useLayoutEffect, useRef, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { commitPendingMessage } from "../features/channelSlice";

export default function MessagingView() {
  const dispatch = useDispatch();
  const { 
    messages: reduxMessages, 
    smsJustReceived, 
    pendingMessage,
    channelConfig,
    currentChannel 
  } = useSelector((state) => state.channel);

  const meta = channelConfig[currentChannel] || {};

  // The local state now represents only the messages that are fully visible.
  const [displayedMessages, setDisplayedMessages] = useState(reduxMessages);
  const [isTyping, setIsTyping] = useState(false);
  const scrollRef = useRef(null);

  useEffect(() => {
    // This effect now handles the entire animation sequence.
    if (smsJustReceived) {
      // 1. A new message is pending. Show the typing indicator.
      setIsTyping(true);
      
      const timer = setTimeout(() => {
        // 2. After 1.5s, the "typing" is done. Hide the indicator.
        setIsTyping(false);
        // 3. Dispatch an action to commit the pending message to the real list.
        dispatch(commitPendingMessage());
      }, 1500);

      return () => clearTimeout(timer);
    }
  }, [smsJustReceived, dispatch]);

  useEffect(() => {
    // This separate effect syncs the local display with the Redux state
    // whenever the canonical list changes. This happens AFTER the animation.
    setDisplayedMessages(reduxMessages);
  }, [reduxMessages]);


  // Effect to auto-scroll to the bottom instantly.
  useLayoutEffect(() => {
    const scrollContainer = scrollRef.current;
    if (scrollContainer) {
      scrollContainer.scrollTop = scrollContainer.scrollHeight;
    }
  }, [displayedMessages, isTyping]);


  // Drag-to-scroll logic (remains unchanged)
  const isDragging = useRef(false);
  const startY = useRef(0);
  const scrollTop = useRef(0);

  const handleMouseDown = (e) => {
    if (scrollRef.current && scrollRef.current.scrollTop > 0) {
      e.preventDefault();
    }
    isDragging.current = true;
    const y = e.touches ? e.touches[0].clientY : e.clientY;
    startY.current = y;
    scrollTop.current = scrollRef.current.scrollTop;
    if (scrollRef.current) {
      scrollRef.current.style.cursor = 'grabbing';
      scrollRef.current.style.userSelect = 'none';
    }
  };

  const handleMouseMove = (e) => {
    if (!isDragging.current || !scrollRef.current) return;
    e.preventDefault();
    const y = e.touches ? e.touches[0].clientY : e.clientY;
    const walk = y - startY.current;
    scrollRef.current.scrollTop = scrollTop.current - walk;
  };

  const handleMouseUp = () => {
    isDragging.current = false;
    if (scrollRef.current) {
      scrollRef.current.style.cursor = 'grab';
      scrollRef.current.style.userSelect = 'auto';
    }
  };

  useEffect(() => {
    const scrollable = scrollRef.current;
    if (scrollable) {
      scrollable.addEventListener('mousedown', handleMouseDown);
      window.addEventListener('mousemove', handleMouseMove);
      window.addEventListener('mouseup', handleMouseUp);
      scrollable.addEventListener('touchstart', handleMouseDown, { passive: true });
      window.addEventListener('touchmove', handleMouseMove);
      window.addEventListener('touchend', handleMouseUp);
    }

    return () => {
      if (scrollable) {
        scrollable.removeEventListener('mousedown', handleMouseDown);
      }
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
      window.removeEventListener('touchmove', handleMouseMove);
      window.removeEventListener('touchend', handleMouseUp);
    };
  }, []);

  // Determine the alignment and color of the typing indicator
  const typingIndicatorAlign = pendingMessage?.sender === 'me' ? 'self-end' : 'self-start';
  const typingIndicatorBg = pendingMessage?.sender === 'me' ? '#007aff' : '#e5e5ea';
  const typingDotColor = pendingMessage?.sender === 'me' ? 'white' : 'grey';

  return (
    <div className="bg-white h-full flex flex-col">
      {/* Header */}
      <div className="flex items-center justify-center p-4 border-b relative">
          <div className="text-center">
              <h1 className="text-lg font-bold text-gray-800">{meta.title || 'Messages'}</h1>
              {meta.subtitle && <p className="text-sm text-gray-500">{meta.subtitle}</p>}
          </div>
      </div>

      {/* Messages container */}
      <div
        ref={scrollRef}
        className={`flex-1 overflow-y-auto no-scrollbar p-4 flex flex-col space-y-3`}
        style={{
          WebkitOverflowScrolling: 'touch',
          cursor: 'grab',
          userSelect: 'auto',
          scrollbarWidth: 'none', /* For Firefox */
        }}
      >
        {/* Render the local `displayedMessages` state */}
        {displayedMessages.map((msg, index) => (
          <div
            key={index}
            className={`max-w-[80%] p-3 rounded-2xl shadow-sm break-words ${
              msg.sender === "me"
                ? "self-end text-white"
                : "self-start text-black"
            }`}
            style={{
              backgroundColor: msg.sender === 'me' ? '#007aff' : '#e5e5ea',
              fontSize: '1rem',
            }}
          >
            {msg.text}
          </div>
        ))}
        {isTyping && (
          <div className={typingIndicatorAlign}>
            <div
              className="p-3 rounded-2xl shadow-sm flex items-center justify-center"
              style={{ backgroundColor: typingIndicatorBg, minHeight: '44px' }} // Ensure consistent height
            >
              <div className="flex space-x-1">
                <span
                  className="h-2 w-2 rounded-full animate-bounce-1"
                  style={{ backgroundColor: typingDotColor }}
                ></span>
                <span
                  className="h-2 w-2 rounded-full animate-bounce-2"
                  style={{ backgroundColor: typingDotColor }}
                ></span>
                <span
                  className="h-2 w-2 rounded-full animate-bounce-3"
                  style={{ backgroundColor: typingDotColor }}
                ></span>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
