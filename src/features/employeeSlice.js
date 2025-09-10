import { createSlice } from '@reduxjs/toolkit';

const initialState = {
  employeeExpanded: false,
  windowWidth: window.innerWidth,
};

export const employeeSlice = createSlice({
  name: 'employee',
  initialState,
  reducers: {
    toggleEmployee: (state) => {
      state.employeeExpanded = !state.employeeExpanded;
    },
    setWindowWidth: (state, action) => {
      state.windowWidth = action.payload;
    },
    setEmployeeExpanded: (state, action) => {
      // Always set to true, regardless of payload
      state.employeeExpanded = true;
    },
  },
});

export const { toggleEmployee, setWindowWidth, setEmployeeExpanded } = employeeSlice.actions;

export default employeeSlice.reducer;
