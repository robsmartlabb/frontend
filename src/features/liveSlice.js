import { createSlice } from '@reduxjs/toolkit';

const initialState = {
  videoInfo: null,
};

const liveSlice = createSlice({
  name: 'live',
  initialState,
  reducers: {
    setLiveVideo: (state, action) => {
      state.videoInfo = action.payload;
    },
    clearLiveVideo: (state) => {
      state.videoInfo = null;
    },
  },
});

export const { setLiveVideo, clearLiveVideo } = liveSlice.actions;

export default liveSlice.reducer;
