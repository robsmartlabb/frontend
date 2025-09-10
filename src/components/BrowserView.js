import React, { useState, useRef, useEffect, useCallback } from 'react';
import { useSelector } from 'react-redux';
import { ArrowLeftIcon, ArrowRightIcon, ArrowPathIcon } from '@heroicons/react/24/solid';
import styled from 'styled-components';

const Iframe = styled.iframe`
  width: 100%;
  height: 100%;
  border: 0;
`;

export default function BrowserView() {
  const { channelConfig, currentChannel, browserUrl } = useSelector((state) => state.channel);
  const channelInfo = channelConfig[currentChannel] || {};
  const { url: initialUrl } = channelInfo;

  const iframeRef = useRef(null);
  const [currentUrl, setCurrentUrl] = useState(initialUrl);
  const [history, setHistory] = useState([initialUrl]);
  const [historyIndex, setHistoryIndex] = useState(0);

  useEffect(() => {
    const newUrl = browserUrl && browserUrl !== currentUrl ? browserUrl : initialUrl || 'about:blank';
    if (newUrl !== currentUrl) {
      setCurrentUrl(newUrl);
      // No need to set iframeRef.current.src here
      const newHistory = history.slice(0, historyIndex + 1);
      newHistory.push(newUrl);
      setHistory(newHistory);
      setHistoryIndex(newHistory.length - 1);
    }
  }, [browserUrl, initialUrl, currentChannel]);

  const canGoBack = historyIndex > 0;
  const canGoForward = historyIndex < history.length - 1;

  const handleIframeLoad = () => {
    try {
      const iframeLocation = iframeRef.current.contentWindow.location.href;
      if (iframeLocation !== 'about:blank' && iframeLocation !== history[historyIndex]) {
        console.log(`Iframe navigated to: ${iframeLocation}`);
        const newHistory = history.slice(0, historyIndex + 1);
        newHistory.push(iframeLocation);
        setHistory(newHistory);
        setHistoryIndex(newHistory.length - 1);
        setCurrentUrl(iframeLocation);
      }
    } catch (error) {
      console.warn("Could not access iframe location due to cross-origin restrictions. Navigation inside the iframe will not be tracked.");
    }
  };

  const navigate = useCallback((url, isNavigatingHistory = false) => {
    if (iframeRef.current) {
      iframeRef.current.src = url;
    }
    if (!isNavigatingHistory) {
      const newHistory = history.slice(0, historyIndex + 1);
      newHistory.push(url);
      setHistory(newHistory);
      setHistoryIndex(newHistory.length - 1);
    }
    setCurrentUrl(url);
  }, [history, historyIndex]);

  const handleBack = () => {
    if (canGoBack) {
      const newIndex = historyIndex - 1;
      setHistoryIndex(newIndex);
      const newUrl = history[newIndex];
      navigate(newUrl, true);
    }
  };

  const handleForward = () => {
    if (canGoForward) {
      const newIndex = historyIndex + 1;
      setHistoryIndex(newIndex);
      const newUrl = history[newIndex];
      navigate(newUrl, true);
    }
  };

  const handleRefresh = () => {
    if (iframeRef.current) {
      iframeRef.current.src = iframeRef.current.src;
    }
  };

  const handleUrlSubmit = (e) => {
    e.preventDefault();
    let newUrl = currentUrl.trim();
    if (newUrl && !/^(https?:\/\/|file:)/i.test(newUrl)) {
      newUrl = 'https://' + newUrl;
    }
    navigate(newUrl);
  };

  return (
    <div className="flex flex-col h-full bg-gray-100">
      <div className="flex items-center p-2 bg-gray-200 border-b border-gray-300 shrink-0">
        <div className="flex space-x-1">
          <button onClick={handleBack} disabled={!canGoBack} className="p-2 rounded-full disabled:opacity-50 disabled:cursor-not-allowed hover:bg-gray-300">
            <ArrowLeftIcon className="w-5 h-5 text-gray-700" />
          </button>
          <button onClick={handleForward} disabled={!canGoForward} className="p-2 rounded-full disabled:opacity-50 disabled:cursor-not-allowed hover:bg-gray-300">
            <ArrowRightIcon className="w-5 h-5 text-gray-700" />
          </button>
          <button onClick={handleRefresh} className="p-2 rounded-full hover:bg-gray-300">
            <ArrowPathIcon className="w-5 h-5 text-gray-700" />
          </button>
        </div>
        <div className="flex-grow mx-2">
          <form onSubmit={handleUrlSubmit}>
            <input
              type="text"
              value={currentUrl}
              onChange={(e) => setCurrentUrl(e.target.value)}
              className="w-full px-3 py-1 text-sm bg-white border border-gray-300 rounded-full shadow-inner focus:outline-none focus:ring-2 focus:ring-blue-500"
              aria-label="Address bar"
            />
          </form>
        </div>
      </div>
      <div className="relative flex-grow bg-white">
        <Iframe
          ref={iframeRef}
          src={currentUrl}
          onLoad={handleIframeLoad}
          title={channelInfo.name}
          sandbox="allow-scripts allow-same-origin allow-forms allow-popups allow-top-navigation"
        />
      </div>
    </div>
  );
};
