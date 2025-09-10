import React from 'react';
import { useSelector, useDispatch } from 'react-redux';
import { motion, AnimatePresence } from 'framer-motion';
import { dismissNotification } from '../features/notificationSlice';
import { setChannel, setBrowserUrl, setAppChannelUrl } from '../features/channelSlice';
import Notification from './Notification';

// In-device notification container (renders inside the phone/tablet screen)
const NotificationContainer = () => {
  const notifications = useSelector((state) => state.notifications.notifications);
  const channelConfig = useSelector((state) => state.channel.channelConfig);
  const dispatch = useDispatch();

  // Try to infer the channel from the notification message (simple heuristic)
  const getChannelIcon = (message) => {
    if (!message) return undefined;
    const lower = message.toLowerCase();
    if (lower.includes('sms') || lower.includes('message')) return channelConfig.sms?.notificationIcon;
    if (lower.includes('email')) return channelConfig.email?.notificationIcon;
    if (lower.includes('call')) return channelConfig.call?.notificationIcon;
    if (lower.includes('calendar')) return channelConfig.calendar?.notificationIcon;
    if (lower.includes('browser')) return channelConfig.browser?.notificationIcon;
    if (lower.includes('live')) return channelConfig.live?.notificationIcon;
    if (lower.includes('agent')) return channelConfig.agent?.notificationIcon;
    return undefined;
  };

  return (
    <div className="absolute top-12 left-0 right-0 w-auto flex flex-col items-center z-50 pointer-events-none">
      <AnimatePresence>
        {notifications.map((notification) => (
          <motion.div
            key={notification.id}
            initial={{ opacity: 0, y: -40 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -40, transition: { duration: 0.2 } }}
            transition={{ type: 'spring', stiffness: 400, damping: 30 }}
            className="mb-2 pointer-events-auto w-full"
            onClick={() => {
              if (notification.action) {
                dispatch(setChannel(notification.action.channel));
                if (notification.action.channel === 'browser') {
                  dispatch(setBrowserUrl(notification.action.src));
                } else if (notification.action.channel === 'app') {
                  dispatch(setAppChannelUrl({ url: notification.action.src }));
                }
              } else if (notification.channel) {
                dispatch(setChannel(notification.channel));
              }
              dispatch(dismissNotification(notification.id));
            }}
          >
            <Notification
              image={getChannelIcon(notification.message)}
              title={notification.title || ''}
              message={notification.message}
            />
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
};

export default NotificationContainer;

