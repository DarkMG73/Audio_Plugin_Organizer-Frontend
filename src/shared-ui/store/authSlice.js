import { createSlice } from '@reduxjs/toolkit';

const initState = {
  user: false,
  authToken: false,
  refreshUser: false,
  loginPanelOpen: false,
  loginPanelMode: 'login',
  adminPanelOpen: false,
};

export const authSlice = createSlice({
  name: 'auth',
  initialState: initState,
  reducers: {
    logIn: (state, action) => {
      const user = action.payload ? { ...action.payload } : false;
      if (user) {
        delete user.token;
        delete user.hash_password;
      }
      state.user = user;
      state.authToken = false;
      state.loginPanelOpen = false;
    },

    logOut: () => {
      return initState;
    },
    refreshUser: (state, action) => {
      state.refreshUser = action.payload;
    },
    openLoginPanel: (state, action) => {
      const mode =
        action.payload === 'signup' ||
        (action.payload && action.payload.mode === 'signup')
          ? 'signup'
          : 'login';
      state.loginPanelOpen = true;
      state.loginPanelMode = mode;
    },
    closeLoginPanel: (state) => {
      state.loginPanelOpen = false;
    },
    openAdminPanel: (state) => {
      state.adminPanelOpen = true;
      state.loginPanelOpen = false;
    },
    closeAdminPanel: (state) => {
      state.adminPanelOpen = false;
    },
    toggleAdminPanel: (state) => {
      state.adminPanelOpen = !state.adminPanelOpen;
      if (state.adminPanelOpen) state.loginPanelOpen = false;
    },
  },
});

// Action creators are generated for each case reducer function
export const authActions = authSlice.actions;

export default authSlice.reducer;
