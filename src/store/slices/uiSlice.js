import { createSlice } from '@reduxjs/toolkit';

// Initial state
const initialState = {
  sidebarOpen: false,
  darkMode: false,
  activeModal: null,
  notifications: [],
  alerts: [],
  theme: 'light',
  language: 'en',
  layout: 'default'
};

const uiSlice = createSlice({
  name: 'ui',
  initialState,
  reducers: {
    toggleSidebar: (state) => {
      state.sidebarOpen = !state.sidebarOpen;
    },
    setSidebarOpen: (state, action) => {
      state.sidebarOpen = action.payload;
    },
    toggleDarkMode: (state) => {
      state.darkMode = !state.darkMode;
      state.theme = state.darkMode ? 'dark' : 'light';
    },
    setTheme: (state, action) => {
      state.theme = action.payload;
      state.darkMode = action.payload === 'dark';
    },
    openModal: (state, action) => {
      state.activeModal = action.payload;
    },
    closeModal: (state) => {
      state.activeModal = null;
    },
    addNotification: (state, action) => {
      state.notifications.unshift({
        id: Date.now().toString(),
        ...action.payload,
        timestamp: new Date().toISOString()
      });
    },
    removeNotification: (state, action) => {
      state.notifications = state.notifications.filter(
        notification => notification.id !== action.payload
      );
    },
    addAlert: (state, action) => {
      state.alerts.unshift({
        id: Date.now().toString(),
        ...action.payload,
        timestamp: new Date().toISOString()
      });
    },
    removeAlert: (state, action) => {
      state.alerts = state.alerts.filter(alert => alert.id !== action.payload);
    },
    clearAlerts: (state) => {
      state.alerts = [];
    },
    setLanguage: (state, action) => {
      state.language = action.payload;
    },
    setLayout: (state, action) => {
      state.layout = action.payload;
    }
  }
});

export const {
  toggleSidebar,
  setSidebarOpen,
  toggleDarkMode,
  setTheme,
  openModal,
  closeModal,
  addNotification,
  removeNotification,
  addAlert,
  removeAlert,
  clearAlerts,
  setLanguage,
  setLayout
} = uiSlice.actions;

export default uiSlice.reducer;
