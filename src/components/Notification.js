import React from 'react';

// iOS-style notification bubble with channel icon
const Notification = ({ image, title, message }) => {
  if (!title && !message) {
    return null;
  }

  return (
    <div 
      className="absolute top-1 left-1/2 -translate-x-1/2 w-[90%] max-w-xs bg-black bg-opacity-70 backdrop-blur-md rounded-3xl shadow-xl p-3 flex items-start space-x-3 animate-slide-down-fade-out z-50 border border-white border-opacity-20"
      style={{ animationFillMode: 'forwards', boxShadow: '0 4px 24px 0 rgba(0,0,0,0.10)' }}
    >
      <div className="flex-shrink-0 w-9 h-9 rounded-2xl flex items-center justify-center">
        <img src={image || '/images/labb-dark-blue-logo.webp'} alt="channel icon" className="w-7 h-7 object-contain" style={{ filter: 'invert(1)' }} />
      </div>
      <div className="flex-1 min-w-0 pt-0.5">
        <div className="font-semibold text-[15px] text-white leading-tight truncate">{title}</div>
        <div className="text-[14px] text-gray-200 leading-snug break-words">{message}</div>
      </div>
      <div className="text-[11px] text-gray-300 self-start pt-1 pl-2">now</div>
    </div>
  );
};

export default Notification;
