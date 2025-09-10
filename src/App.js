import React, { useState, useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, useLocation } from 'react-router-dom';
import DeviceFrame from './components/DeviceFrame';
import ChannelButtons from './components/ChannelButtons';
import Actions from './components/Actions';
import ConfigModal from './components/ConfigModal';
import QRModal from './components/QRModal';
import { useSelector, useDispatch } from 'react-redux';
import useWebSocket from './hooks/useWebSocket';
import { fetchConfig, setFollowMode, setCalendarDate, setPegaContextID } from './features/channelSlice';
import { toggleDevice } from './features/deviceSlice';
import LiveView from './components/LiveView';
import ChannelRedirect from './components/ChannelRedirect';
import EmployeeView from './components/EmployeeView';
import { toggleEmployee, setWindowWidth } from './features/employeeSlice';
import NotificationContainer from './components/NotificationContainer';
import { getOrCreateContextID } from './utils/contextId';


function MainApp() {
  const location = useLocation();
  const [fullscreen, setFullscreen] = useState(false);
  const [isQrModalOpen, setQrModalOpen] = useState(false);
  const dispatch = useDispatch();

  // --- Start in tablet mode by default ---
  useEffect(() => {
    dispatch(toggleDevice('tablet'));
  }, [dispatch]);
  // --- End tablet mode default ---

  // Initialize the single, unified WebSocket connection hook
  useWebSocket();

  const animationKey = useSelector((state) => state.channel.animationKey);
  const deviceType = useSelector((state) => state.device.type);
  const isConfigModalOpen = useSelector((state) => state.channel.isConfigModalOpen);
  const employeeExpanded = useSelector((state) => state.employee.employeeExpanded);
  const windowWidth = useSelector((state) => state.employee.windowWidth);
  const devicePxWidth = deviceType === 'phone' ? 380 : 820;
  // Employee pane: in phone mode, take all whitespace up to phone minus 20px; otherwise, use half the whitespace minus 20px
  const employeePaneWidth = deviceType === 'phone'
    ? Math.max(windowWidth - devicePxWidth - 20, 0)
    : (windowWidth - devicePxWidth) / 2 - 20;
  const backgroundColor = useSelector((state) => state.channel.backgroundColor);
  const logoSrc = useSelector((state) => state.channel.logoSrc);

  useEffect(() => {
    dispatch(fetchConfig()); // Fetch the configuration on app load
    const contextID = getOrCreateContextID();
    dispatch(setPegaContextID(contextID));

    // On first load, if calendarDate is null, set it to current system date/time
    dispatch((dispatch, getState) => {
      const state = getState();
      if (!state.channel.calendarDate) {
        dispatch(setCalendarDate(new Date().toISOString()));
      }
    });

    const params = new URLSearchParams(location.search);
    const followModeParam = params.get('followMode');
    const fullscreenParam = params.get('fullscreen');

    if (followModeParam === 'true') {
      dispatch(setFollowMode(true));
    } else if (followModeParam === 'false') {
      dispatch(setFollowMode(false));
    }

    if (fullscreenParam === 'true') {
      dispatch(toggleDevice('fullscreen'));
    }

    const handleResize = () => dispatch(setWindowWidth(window.innerWidth));
    window.addEventListener('resize', handleResize);
    window.scrollTo(0, 0);
    return () => window.removeEventListener('resize', handleResize);
  }, [dispatch, location.search]);


  if (fullscreen) {
    return (
      <div className="w-screen h-screen">
        <DeviceFrame fullscreen={fullscreen} setFullscreen={setFullscreen} />
      </div>
    );
  }

  return (
    <div className="app-container relative h-screen font-inter" style={{ backgroundColor: backgroundColor }}>
      {/* NotificationContainer is only rendered inside DeviceFrame (the phone) to prevent duplicate notifications */}
      {/* Right-side container for logo and controls */}
      <div className="absolute top-4 right-4 flex flex-col items-end space-y-4">
        {/* Logo and URL */}
        <div className="flex items-baseline space-x-2">
          {logoSrc ? (
            <>
              <img src={logoSrc} alt="Logo" className="h-8" />
              <div className="text-xs font-semibold" style={{ color: '#757575' }}>{window.location.hostname.replace(/^www\./, '')}</div>
            </>
          ) : (
            <>
              <div className="font-bold text-2xl" style={{ color: '#4a4a4a' }}>labb</div>
              <div className="text-xs font-semibold" style={{ color: '#757575' }}>demo.labb.live</div>
            </>
          )}
        </div>

        {/* Controls - This section is removed to avoid duplicate buttons */}
      </div>

      {/* Main Content */}
      <main className="main-content flex h-full items-center justify-center overflow-hidden">
        <EmployeeView 
          expanded={employeeExpanded} 
          onToggle={() => dispatch(toggleEmployee())} 
          maxWidth={employeePaneWidth} 
        />
        {/* Main content area that shifts */}
        <div 
          className="device-container flex-grow h-full flex items-center justify-center relative transition-all duration-300"
        >
          {/* This container holds the device and its side buttons */}
          <div 
            className="device-and-buttons-container relative flex items-center justify-center"
            style={{ 
              height: deviceType === 'phone' ? '738px' : '738px',
            }}
          >
            <div key={animationKey} className="device-frame-container animate-zoom-in-out relative" style={{ margin: '10px' }}>
              <DeviceFrame fullscreen={fullscreen} setFullscreen={setFullscreen} />
            </div>
            {/* New container for both button groups */}
            <div className="all-buttons-container flex flex-col space-y-8 ml-4">
              <div className="channel-buttons-container">
                <ChannelButtons />
              </div>
              <div className="actions-container">
                <Actions onShowQR={() => setQrModalOpen(true)} />
              </div>
            </div>
          </div>
        </div>
      </main>
      {isConfigModalOpen && <ConfigModal />}
      <QRModal show={isQrModalOpen} onClose={() => setQrModalOpen(false)} />
    </div>
  );
}

function App() {
  return (
    <Router>
      <AppRoutes />
    </Router>
  );
}

function AppRoutes() {
  const location = useLocation();
  const dispatch = useDispatch();

  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const fullscreenParam = params.get('fullscreen');
    if (fullscreenParam === 'true') {
      dispatch(toggleDevice('fullscreen'));
    }
  }, [location.search, dispatch]);

  return (
    <Routes>
      <Route path="/tv" element={<LiveView />} />
      <Route path="/:channelName" element={<ChannelRedirect />} />
      <Route path="/" element={<MainApp />} />
    </Routes>
  );
}

export default App;