import { useSelector, useDispatch } from "react-redux";
import React, { useState, useEffect } from "react";
import { toggleDevice, setDevice } from "../features/deviceSlice"; // Import the action
import ChannelContent from "./ChannelContent";
import NotificationContainer from "./NotificationContainer"; // Import NotificationContainer

// Device style config for phone/tablet
const deviceStyles = {
  phone: {
    className: "device-bezel is-iphone bg-[#111] flex flex-col items-center justify-center",
    style: {
      width: '420px',
      height: '820px',
      borderRadius: 50,
      padding: '12px',
      boxSizing: 'border-box',
      boxShadow: '0 20px 40px -10px rgba(0,0,0,0.6), inset 0 0 0 2px #444',
      position: 'relative',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      background: '#111',
      transition: 'all 0.5s cubic-bezier(0.25, 0.8, 0.25, 1)',
    },
    screenClass: "device-screen bg-white w-full h-full flex flex-col rounded-[38px] select-none text-[11px]",
    screenStyle: {
      position: 'relative',
      width: '100%',
      height: '100%',
      zIndex: 0,
      borderRadius: 38,
      overflow: 'hidden',
      display: 'flex',
      flexDirection: 'column',
      WebkitOverflowScrolling: 'touch',
      userSelect: 'none',
    },
    notch: true,
  },
  tablet: {
    className: "device-bezel is-ipad bg-[#111] flex flex-col items-center justify-center",
    style: {
      width: '1180px',
      height: '820px',
      borderRadius: 30,
      padding: '15px',
      boxSizing: 'border-box',
      boxShadow: '0 20px 40px -10px rgba(0,0,0,0.6), inset 0 0 0 2px #444',
      position: 'relative',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      background: '#111',
      aspectRatio: 'auto',
      transition: 'all 0.5s cubic-bezier(0.25, 0.8, 0.25, 1)',
    },
    screenClass: "device-screen bg-white w-full h-full flex flex-col overflow-hidden rounded-[15px]",
    screenStyle: {
      position: 'relative',
      width: '100%',
      height: '100%',
      zIndex: 0,
      borderRadius: 15,
      overflow: 'hidden',
      display: 'flex',
      flexDirection: 'column',
    },
    notch: false,
  },
  fullscreen: {
    className: "fixed inset-0 z-50 w-screen h-screen bg-white",
    style: {
      width: '100vw',
      height: '100vh',
      minWidth: 0,
      minHeight: 0,
      maxWidth: '100vw',
      maxHeight: '100vh',
      borderRadius: 0,
      padding: 0,
      boxShadow: 'none',
      background: 'white',
      overflow: 'auto',
      touchAction: 'manipulation',
    },
    screenClass: "w-full h-full flex flex-col",
    screenStyle: {
      borderRadius: 0,
      width: '100%',
      height: '100%',
      minWidth: 0,
      minHeight: 0,
      maxWidth: '100vw',
      maxHeight: '100vh',
      overflow: 'auto',
    },
    notch: false,
  }
};

export default function DeviceFrame() {
  const dispatch = useDispatch();
  // State
  const channel = useSelector((state) => state.channel.currentChannel);
  const channelConfig = useSelector((state) => state.channel.channelConfig);
  const deviceType = useSelector((state) => state.device.type);
  const isVibrating = useSelector((state) => state.channel.isVibrating);
  const calendarDate = useSelector((state) => state.channel.calendarDate);
  const [currentTime, setCurrentTime] = useState(new Date());

  const isMobile = window.innerWidth <= 768;
  const isFullscreen = deviceType === 'fullscreen';

  const currentDeviceStyle = deviceStyles[deviceType];
  const showNotch = !isFullscreen && deviceType === 'phone';

  const handleToggleDevice = () => {
    dispatch(toggleDevice());
  };

  const handleExitFullscreen = () => {
    dispatch(setDevice('phone')); // Go back to phone from fullscreen
  }

  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentTime(new Date());
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  const meta = channelConfig[channel]?.meta || {};

  return (
    <div
      className={`${currentDeviceStyle.className} ${isVibrating ? 'vibrate' : ''} ${isFullscreen ? 'no-transition' : ''}`}
      style={currentDeviceStyle.style}
    >
      {showNotch && (
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-32 h-7 bg-black rounded-b-xl z-20 flex justify-center items-center">
          <div className="w-12 h-2 bg-gray-800 rounded-full"></div>
        </div>
      )}

      <div className={currentDeviceStyle.screenClass} style={currentDeviceStyle.screenStyle}>
        <div className="status-bar h-10 flex items-center justify-between px-4 pt-2 text-xs font-semibold z-10 text-black" style={{ minHeight: '40px', position: 'relative' }}>
          <div className="time w-1/3 text-left">
            {currentTime.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false })}
          </div>
          <div className="w-1/3 flex justify-end items-center" style={{ gap: '6px' }}>
            {!isMobile && (
              <button
                onClick={isFullscreen ? handleExitFullscreen : handleToggleDevice}
                className="z-30 text-gray-500 hover:text-gray-900 transition-colors"
                title={
                  isFullscreen ? "Exit Fullscreen to Phone" :
                  deviceType === 'phone' ? "Switch to Tablet" : "Switch to Fullscreen"
                }
              >
                { isFullscreen ? <span className="material-icons-outlined" style={{fontSize: '20px'}}>phone_iphone</span>
                  : deviceType === 'phone' ? <span className="material-icons-outlined" style={{fontSize: '20px'}}>tablet_mac</span>
                  : <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M8 3H5a2 2 0 0 0-2 2v3m18 0V5a2 2 0 0 0-2-2h-3m0 18h3a2 2 0 0 0 2-2v-3M3 16v3a2 2 0 0 0 2 2h3"/></svg>
                }
              </button>
            )}
            <div className="flex items-end space-x-0.5">
                <div className="w-1 h-1 bg-gray-800 rounded-sm"></div>
                <div className="w-1 h-2 bg-gray-800 rounded-sm"></div>
                <div className="w-1 h-3 bg-gray-800 rounded-sm"></div>
                <div className="w-1 h-4 bg-gray-400 rounded-sm"></div>
            </div>
            <span className="material-icons-outlined" style={{fontSize: '16px'}}>wifi</span>
            <div className="flex items-center">
                <div className="w-6 h-3 border border-gray-800 rounded-sm flex items-center p-0.5">
                    <div className="w-full h-full bg-gray-800 rounded-sm"></div>
                </div>
            </div>
          </div>
        </div>
        {/* In-device notifications */}
        <NotificationContainer />
        {/* Main content area */}
        <div className="flex-1 overflow-y-auto scrollbar-thin scrollbar-thumb-gray-300 scrollbar-track-gray-100">
          <ChannelContent />
        </div>
      </div>
    </div>
  );
}
