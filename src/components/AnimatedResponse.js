import React, { useEffect, useRef, forwardRef, useImperativeHandle } from 'react';

const AnimatedResponse = forwardRef(({ responseData, onEnd, isTranscript, audioContext, showFullText = false, maxHeight = "220px" }, ref) => {
  const responseRef = useRef(null);
  const audioSourceRef = useRef(null);
  const timeoutsRef = useRef([]);
  const lastAudioContentRef = useRef();

  useImperativeHandle(ref, () => ({
    stopAudio: () => {
      if (audioSourceRef.current) {
        try {
          audioSourceRef.current.onended = null;
          audioSourceRef.current.stop();
        } catch (e) {}
        audioSourceRef.current = null;
      }
      timeoutsRef.current.forEach(clearTimeout);
      timeoutsRef.current = [];
      // Show all words immediately if stopped
      if (responseRef.current && responseData?.text) {
        responseRef.current.innerHTML = responseData.text;
      }
    }
  }));

  useEffect(() => {
    let cancelled = false;
    function cleanup() {
      if (audioSourceRef.current) {
        try {
          audioSourceRef.current.onended = null;
          audioSourceRef.current.stop();
        } catch (e) {}
        audioSourceRef.current = null;
      }
      timeoutsRef.current.forEach(clearTimeout);
      timeoutsRef.current = [];
    }

    if (!responseData?.audioContent) {
      return undefined;
    }
    if (lastAudioContentRef.current === responseData.audioContent) {
      return;
    }
    lastAudioContentRef.current = responseData.audioContent;

    const { text, audioContent } = responseData;
    const targetElement = responseRef.current;

    if (!targetElement || !audioContent) {
      return;
    }

    if (showFullText && responseData?.text) {
      if (responseRef.current) {
        responseRef.current.innerHTML = responseData.text;
      }
      return;
    }

    // Split into tokens (words and whitespace)
    const tokens = text.split(/(\s+)/);
    targetElement.innerHTML = tokens
      .map((token, index) => {
        if (/^\s+$/.test(token)) {
          return token;
        } else {
          return `<span class=\"word\" id=\"word-${index}\">${token}</span>`;
        }
      })
      .join('');

    // Animate each word in sequence, fixed interval
    const wordElements = targetElement.querySelectorAll('.word');
    const interval = 250; // ms per word
    wordElements.forEach((span, i) => {
      const timeout = setTimeout(() => {
        span.classList.add('visible');
      }, i * interval);
      timeoutsRef.current.push(timeout);
    });

    // Play audio as before
    const playAudio = async () => {
      try {
        if (!audioContext) {
          return;
        }
        if (audioContext.state === 'suspended') {
          await audioContext.resume();
        }
        const audioData = atob(responseData.audioContent);
        const audioBuffer = await audioContext.decodeAudioData(
          Uint8Array.from(audioData, c => c.charCodeAt(0)).buffer
        );
        if (cancelled) return;
        const source = audioContext.createBufferSource();
        source.buffer = audioBuffer;
        source.connect(audioContext.destination);
        source.onended = () => {
          if (audioSourceRef.current === source) {
            // Show all text when audio ends
            if (responseRef.current && responseData.text) {
              responseRef.current.innerHTML = responseData.text;
            }
            cleanup();
            if (onEnd) onEnd();
          }
        };
        audioSourceRef.current = source;
        source.start(0);
      } catch (error) {
        if (onEnd && !cancelled) onEnd();
      }
    };

    playAudio();
    // Only cleanup on unmount or audioContent change
    return () => {
      cancelled = true;
      cleanup();
    };
  }, [responseData?.audioContent, showFullText]);

  // Auto-scroll to top and scroll down as words appear
  useEffect(() => {
    if (!responseRef.current) return;
    const el = responseRef.current;
    el.scrollTop = 0;
  }, [responseData?.audioContent]);

  // Scroll to last visible word as it appears
  useEffect(() => {
    if (!responseRef.current) return;
    const el = responseRef.current;
    // Observe when a word becomes visible and scroll to it
    const observer = new MutationObserver(() => {
      const words = el.querySelectorAll('.word.visible');
      if (words.length > 0) {
        const lastWord = words[words.length - 1];
        lastWord.scrollIntoView({ behavior: 'smooth', block: 'end' });
      }
    });
    observer.observe(el, { childList: true, subtree: true, attributes: true, attributeFilter: ['class'] });
    return () => observer.disconnect();
  }, [responseData?.audioContent, showFullText]);

  // When showFullText becomes true, scroll to bottom
  useEffect(() => {
    // When showFullText becomes true, scroll to bottom
    if (showFullText && responseRef.current) {
      const el = responseRef.current;
      el.scrollTop = el.scrollHeight;
    }
  }, [showFullText]);

  if (isTranscript) {
    return <div ref={responseRef} className="max-w-[80%] p-3 rounded-2xl shadow-sm break-words self-start text-black new-bubble-animation" style={{ backgroundColor: '#e5e5ea', whiteSpace: 'pre-wrap' }}></div>;
  }

  return <div ref={responseRef} className="text-lg font-medium text-gray-800 animated-response-scroll" style={{ whiteSpace: 'pre-wrap', maxHeight, overflowY: 'auto', fontSize: '1rem', transition: 'font-size 0.2s', textAlign: 'left' }}></div>;
});

// Add CSS for animated scroll
const style = document.createElement('style');
style.innerHTML = `
.animated-response-scroll::-webkit-scrollbar { display: none; }
.animated-response-scroll {
  scrollbar-width: none;
  -ms-overflow-style: none;
}
`;
document.head.appendChild(style);

export default AnimatedResponse;