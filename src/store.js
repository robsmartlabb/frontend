import { configureStore, createListenerMiddleware } from '@reduxjs/toolkit';
import { loadState, saveState } from './utils/localStorage';

import channelReducer from './features/channelSlice';
import deviceReducer from './features/deviceSlice';
import notificationReducer, { addNotification, dismissNotification } from './features/notificationSlice';
import employeeReducer from './features/employeeSlice';
import videoReducer from './features/videoSlice';
import liveReducer from './features/liveSlice';

const persistedState = loadState();

const notificationMiddleware = createListenerMiddleware();

notificationMiddleware.startListening({
  actionCreator: addNotification,
  effect: async (action, listenerApi) => {
    // Debounce notifications: if a new one comes in, cancel the previous timer.
    listenerApi.cancelActiveListeners();
    // Dismiss after 5 seconds
    await listenerApi.delay(5000);
    listenerApi.dispatch(dismissNotification(action.payload.id));
  },
});

export const store = configureStore({
  reducer: {
    channel: channelReducer,
    device: deviceReducer,
    notifications: notificationReducer,
    employee: employeeReducer,
    videos: videoReducer,
    live: liveReducer,
  },
  preloadedState: persistedState,
  middleware: (getDefaultMiddleware) =>
    getDefaultMiddleware().concat(notificationMiddleware.middleware),
});

store.subscribe(() => {
  saveState({
    channel: store.getState().channel,
  });
});
