// Placeholder for ChannelButtons component

import { useDispatch, useSelector } from "react-redux";
import { setChannel, setCallInProgress } from "../features/channelSlice";
import { clearNotifications } from "../features/notificationSlice";
import React from "react";

export default function ChannelButtons() {
  const dispatch = useDispatch();
  const current = useSelector((state) => state.channel.currentChannel);
  const channels = useSelector((state) => state.channel.channels);
  const channelConfig = useSelector((state) => state.channel.channelConfig);
  const isCallInProgress = useSelector((state) => state.channel.isCallInProgress);

  // Create a sorted copy of the channels array
  const sortedChannels = React.useMemo(() => {
    if (!Array.isArray(channels) || !channelConfig) {
      return [];
    }
    return [...channels].sort((a, b) => {
      const titleA = channelConfig[a]?.title || '';
      const titleB = channelConfig[b]?.title || '';
      return titleA.localeCompare(titleB);
    });
  }, [channels, channelConfig]);

  const handleChannelSwitch = (id) => {
    if (isCallInProgress) {
      dispatch(setCallInProgress(false));
    }
    dispatch(clearNotifications()); // Clear notifications on channel switch
    dispatch(setChannel(id));
  };

  return (
    <div className="channel-buttons flex flex-col items-start space-y-2">
      {sortedChannels.map((id) => {
        const config = channelConfig[id];
        if (!config || !config.visible) return null; // Hide channel if not visible

        const isSelected = current === id;
        
        // Define the style for the button, dynamically setting the ring color when selected.
        const buttonStyle = {
          backgroundColor: config.color,
          '--tw-ring-color': isSelected ? 'black' : 'transparent',
        };

        return (
          <div key={id} className="flex items-center space-x-3 group cursor-pointer" onClick={() => handleChannelSwitch(id)}>
            <button
              style={buttonStyle}
              className={`text-white shadow-lg p-2 rounded-full transition-transform transform hover:scale-110 w-10 h-10 flex items-center justify-center ${isSelected ? "ring-2 scale-110" : "ring-0"}`}
              aria-label={config.title}
              data-channel={id}
              title={config.title}
            >
              <span className="material-icons-outlined text-xl">{config.icon}</span>
            </button>
            <span className="text-gray-600 text-xs font-semibold tracking-wider uppercase opacity-0 group-hover:opacity-100 transition-opacity duration-300" style={{ fontSize: '8pt' }}>
              {config.title}
            </span>
          </div>
        );
      })}
    </div>
  );
}
