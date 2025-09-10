import { createSlice } from '@reduxjs/toolkit';

const initialState = {
  type: typeof window !== 'undefined' && localStorage.getItem('deviceType')
    ? localStorage.getItem('deviceType')
    : 'tablet', // Default to tablet on first load
};

const deviceSlice = createSlice({
  name: 'device',
  initialState,
  reducers: {
    toggleDevice(state) {
      const sequence = ['phone', 'tablet', 'fullscreen'];
      const currentIndex = sequence.indexOf(state.type);
      const nextIndex = (currentIndex + 1) % sequence.length;
      state.type = sequence[nextIndex];
      localStorage.setItem('deviceType', state.type);
    },
    setDevice(state, action) {
      state.type = action.payload;
      localStorage.setItem('deviceType', state.type);
    },
  },
});

export const { toggleDevice, setDevice } = deviceSlice.actions;
export default deviceSlice.reducer;
