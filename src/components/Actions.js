import React from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { toggleConfigModal, resetState, toggleFollowMode } from '../features/channelSlice';
import html2canvas from 'html2canvas';

const ActionButton = ({ icon, title, onClick, active = false }) => (
  <div className="flex items-center space-x-3 group cursor-pointer" onClick={onClick}>
    <button
      style={{ backgroundColor: active ? 'rgb(62, 186, 249)' : 'rgb(204, 204, 204)' }}
      className={`text-white shadow-lg p-2 rounded-full transition-transform transform hover:scale-110 w-10 h-10 flex items-center justify-center ${active ? "ring-2 ring-labb scale-110" : "ring-0"}`}
      aria-label={title}
      title={title}
    >
      <span className="material-icons-outlined text-xl">{icon}</span>
    </button>
    <span className="text-gray-600 text-xs font-semibold tracking-wider uppercase opacity-0 group-hover:opacity-100 transition-opacity duration-300" style={{ fontSize: '8pt' }}>
      {title}
    </span>
  </div>
);

export default function Actions({ onShowQR }) {
  const dispatch = useDispatch();
  const followMode = useSelector((state) => state.channel.followMode);

  const handleScreenshot = () => {
    html2canvas(document.body).then(canvas => {
      const link = document.createElement('a');
      link.href = canvas.toDataURL('image/png');
      const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
      link.download = `demo.labb.live.${timestamp}.png`;
      link.click();
    });
  };

  const handleFollowToggle = () => dispatch(toggleFollowMode());
  const handleConfig = () => dispatch(toggleConfigModal());
  const handleReset = () => {
    if (window.confirm("Are you sure you want to reset all messages and emails? This will clear the current conversation history.")) {
      dispatch(resetState());
    }
  };

  return (
    <div className="actions-container flex flex-col space-y-2">
      <ActionButton
        icon="route"
        title={"Follow"}
        onClick={handleFollowToggle}
        active={followMode}
      />
      <ActionButton
        icon="photo_camera"
        title="Screenshot"
        onClick={handleScreenshot}
      />
      <ActionButton
        icon="qr_code_scanner"
        title="Share"
        onClick={onShowQR}
      />
      <ActionButton
        icon="settings"
        title="Config"
        onClick={handleConfig}
      />
      <ActionButton
        icon="refresh"
        title="Reset"
        onClick={handleReset}
      />
    </div>
  );
};
