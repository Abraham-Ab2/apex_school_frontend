import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import { authAPI } from '../../api/auth.js';

// Async thunks for user session management
export const fetchActiveSessions = createAsyncThunk(
  'userSessions/fetchActiveSessions',
  async (_, { rejectWithValue }) => {
    try {
      const response = await authAPI.getActiveSessions();
      return response.data || response;
    } catch (error) {
      return rejectWithValue(error.response?.data?.message || 'Failed to fetch active sessions');
    }
  }
);

export const terminateSession = createAsyncThunk(
  'userSessions/terminateSession',
  async (sessionId, { rejectWithValue }) => {
    try {
      await authAPI.terminateSession(sessionId);
      return sessionId;
    } catch (error) {
      return rejectWithValue(error.response?.data?.message || 'Failed to terminate session');
    }
  }
);

export const broadcastMessage = createAsyncThunk(
  'userSessions/broadcastMessage',
  async ({ message, targetSessions = [] }, { rejectWithValue }) => {
    try {
      const response = await authAPI.broadcastMessage({
        message,
        targetSessions,
        timestamp: new Date().toISOString()
      });
      return response.data || response;
    } catch (error) {
      return rejectWithValue(error.response?.data?.message || 'Failed to broadcast message');
    }
  }
);

// Real-time session updates
export const receiveSessionUpdate = createAsyncThunk(
  'userSessions/receiveSessionUpdate',
  async (sessionUpdate) => {
    return sessionUpdate;
  }
);

// Initial state
const initialState = {
  // Current session info
  currentSession: {
    id: null,
    userId: null,
    terminalId: null,
    location: null,
    startTime: null,
    lastActivity: null,
    permissions: [],
    role: null
  },
  
  // All active sessions
  activeSessions: {},
  sessionsList: [],
  
  // Session activity tracking
  userActivities: [],
  systemEvents: [],
  
  // Real-time collaboration
  realtimeUpdates: [],
  sharedCart: null, // For collaborative sales
  lockStatus: {}, // Track which resources are locked by which user
  
  // Notifications and messages
  notifications: [],
  broadcastMessages: [],
  
  // Session conflicts
  conflicts: [],
  
  // Performance metrics
  sessionMetrics: {
    averageSessionDuration: 0,
    concurrentUsers: 0,
    peakConcurrency: 0,
    totalSessions: 0
  },
  
  // Terminal management
  terminals: {},
  terminalStatus: {},
  
  // Loading states
  loading: {
    fetchSessions: false,
    terminateSession: false,
    broadcastMessage: false
  },
  
  // Error states
  errors: {
    fetchSessions: null,
    terminateSession: null,
    broadcastMessage: null
  },
  
  // Session settings
  settings: {
    sessionTimeout: 30, // minutes
    maxConcurrentSessions: 10,
    requireUniqueTerminals: true,
    allowSessionSharing: false,
    broadcastUpdates: true
  }
};

const userSessionsSlice = createSlice({
  name: 'userSessions',
  initialState,
  reducers: {
    // Current session management
    initializeSession: (state, action) => {
      const { sessionId, userId, terminalId, location, permissions, role } = action.payload;
      state.currentSession = {
        id: sessionId,
        userId,
        terminalId,
        location,
        startTime: new Date().toISOString(),
        lastActivity: new Date().toISOString(),
        permissions,
        role
      };
    },
    
    updateLastActivity: (state) => {
      state.currentSession.lastActivity = new Date().toISOString();
      
      // Update in active sessions list if exists
      if (state.activeSessions[state.currentSession.id]) {
        state.activeSessions[state.currentSession.id].lastActivity = state.currentSession.lastActivity;
      }
    },
    
    updateSessionPermissions: (state, action) => {
      state.currentSession.permissions = action.payload;
      
      // Update in active sessions list
      if (state.activeSessions[state.currentSession.id]) {
        state.activeSessions[state.currentSession.id].permissions = action.payload;
      }
    },
    
    // Activity tracking
    addUserActivity: (state, action) => {
      const activity = {
        ...action.payload,
        timestamp: new Date().toISOString(),
        sessionId: state.currentSession.id,
        userId: state.currentSession.userId
      };
      
      state.userActivities.unshift(activity);
      // Keep only last 100 activities
      state.userActivities = state.userActivities.slice(0, 100);
    },
    
    addSystemEvent: (state, action) => {
      const event = {
        ...action.payload,
        timestamp: new Date().toISOString()
      };
      
      state.systemEvents.unshift(event);
      // Keep only last 100 events
      state.systemEvents = state.systemEvents.slice(0, 100);
    },
    
    // Real-time updates
    addRealtimeUpdate: (state, action) => {
      const update = {
        ...action.payload,
        timestamp: new Date().toISOString()
      };
      
      state.realtimeUpdates.unshift(update);
      // Keep only last 50 updates
      state.realtimeUpdates = state.realtimeUpdates.slice(0, 50);
    },
    
    // Notifications
    addNotification: (state, action) => {
      const notification = {
        id: Date.now().toString(),
        ...action.payload,
        timestamp: new Date().toISOString(),
        read: false
      };
      
      state.notifications.unshift(notification);
      // Keep only last 20 notifications
      state.notifications = state.notifications.slice(0, 20);
    },
    
    markNotificationRead: (state, action) => {
      const notificationId = action.payload;
      const notification = state.notifications.find(n => n.id === notificationId);
      if (notification) {
        notification.read = true;
      }
    },
    
    clearNotifications: (state) => {
      state.notifications = [];
    },
    
    // Broadcast messages
    addBroadcastMessage: (state, action) => {
      const message = {
        id: Date.now().toString(),
        ...action.payload,
        timestamp: new Date().toISOString(),
        read: false
      };
      
      state.broadcastMessages.unshift(message);
      // Keep only last 10 messages
      state.broadcastMessages = state.broadcastMessages.slice(0, 10);
    },
    
    markBroadcastRead: (state, action) => {
      const messageId = action.payload;
      const message = state.broadcastMessages.find(m => m.id === messageId);
      if (message) {
        message.read = true;
      }
    },
    
    // Resource locking for concurrent access
    lockResource: (state, action) => {
      const { resourceType, resourceId, userId, sessionId } = action.payload;
      const lockKey = `${resourceType}:${resourceId}`;
      
      state.lockStatus[lockKey] = {
        userId,
        sessionId,
        lockedAt: new Date().toISOString(),
        resourceType,
        resourceId
      };
    },
    
    unlockResource: (state, action) => {
      const { resourceType, resourceId } = action.payload;
      const lockKey = `${resourceType}:${resourceId}`;
      delete state.lockStatus[lockKey];
    },
    
    // Conflict resolution
    addConflict: (state, action) => {
      const conflict = {
        id: Date.now().toString(),
        ...action.payload,
        timestamp: new Date().toISOString(),
        status: 'pending' // 'pending', 'resolved', 'escalated'
      };
      
      state.conflicts.unshift(conflict);
    },
    
    resolveConflict: (state, action) => {
      const { conflictId, resolution } = action.payload;
      const conflict = state.conflicts.find(c => c.id === conflictId);
      if (conflict) {
        conflict.status = 'resolved';
        conflict.resolution = resolution;
        conflict.resolvedAt = new Date().toISOString();
      }
    },
    
    // Terminal management
    updateTerminalStatus: (state, action) => {
      const { terminalId, status, info } = action.payload;
      state.terminalStatus[terminalId] = {
        status, // 'online', 'offline', 'busy', 'maintenance'
        ...info,
        lastUpdate: new Date().toISOString()
      };
    },
    
    // Settings
    updateSettings: (state, action) => {
      state.settings = { ...state.settings, ...action.payload };
    },
    
    // Error handling
    clearError: (state, action) => {
      const errorType = action.payload;
      if (state.errors[errorType]) {
        state.errors[errorType] = null;
      }
    },
    
    // Session cleanup
    cleanupInactiveSessions: (state) => {
      const timeoutMinutes = state.settings.sessionTimeout;
      const cutoffTime = new Date(Date.now() - timeoutMinutes * 60 * 1000);
      
      // Remove inactive sessions
      const activeSessions = {};
      Object.entries(state.activeSessions).forEach(([sessionId, session]) => {
        const lastActivity = new Date(session.lastActivity);
        if (lastActivity > cutoffTime) {
          activeSessions[sessionId] = session;
        }
      });
      
      state.activeSessions = activeSessions;
      state.sessionsList = Object.values(activeSessions);
      
      // Update metrics
      state.sessionMetrics.concurrentUsers = state.sessionsList.length;
    }
  },
  extraReducers: (builder) => {
    builder
      // Fetch active sessions
      .addCase(fetchActiveSessions.pending, (state) => {
        state.loading.fetchSessions = true;
        state.errors.fetchSessions = null;
      })
      .addCase(fetchActiveSessions.fulfilled, (state, action) => {
        state.loading.fetchSessions = false;
        const sessions = action.payload;
        
        // Update sessions
        state.activeSessions = {};
        sessions.forEach(session => {
          state.activeSessions[session.id] = session;
        });
        state.sessionsList = sessions;
        
        // Update metrics
        state.sessionMetrics.concurrentUsers = sessions.length;
        state.sessionMetrics.peakConcurrency = Math.max(
          state.sessionMetrics.peakConcurrency,
          sessions.length
        );
      })
      .addCase(fetchActiveSessions.rejected, (state, action) => {
        state.loading.fetchSessions = false;
        state.errors.fetchSessions = action.payload;
      })
      
      // Terminate session
      .addCase(terminateSession.pending, (state) => {
        state.loading.terminateSession = true;
        state.errors.terminateSession = null;
      })
      .addCase(terminateSession.fulfilled, (state, action) => {
        state.loading.terminateSession = false;
        const sessionId = action.payload;
        
        // Remove from active sessions
        delete state.activeSessions[sessionId];
        state.sessionsList = state.sessionsList.filter(s => s.id !== sessionId);
        
        // Update metrics
        state.sessionMetrics.concurrentUsers = state.sessionsList.length;
        
        // Add system event
        userSessionsSlice.caseReducers.addSystemEvent(state, {
          payload: {
            type: 'session_terminated',
            sessionId,
            description: 'Session was terminated'
          }
        });
      })
      .addCase(terminateSession.rejected, (state, action) => {
        state.loading.terminateSession = false;
        state.errors.terminateSession = action.payload;
      })
      
      // Broadcast message
      .addCase(broadcastMessage.pending, (state) => {
        state.loading.broadcastMessage = true;
        state.errors.broadcastMessage = null;
      })
      .addCase(broadcastMessage.fulfilled, (state, action) => {
        state.loading.broadcastMessage = false;
        const broadcast = action.payload;
        
        // Add to broadcast messages
        userSessionsSlice.caseReducers.addBroadcastMessage(state, {
          payload: broadcast
        });
        
        // Add system event
        userSessionsSlice.caseReducers.addSystemEvent(state, {
          payload: {
            type: 'message_broadcast',
            description: `Message broadcast to ${broadcast.targetSessions?.length || 'all'} sessions`
          }
        });
      })
      .addCase(broadcastMessage.rejected, (state, action) => {
        state.loading.broadcastMessage = false;
        state.errors.broadcastMessage = action.payload;
      })
      
      // Real-time session updates
      .addCase(receiveSessionUpdate.fulfilled, (state, action) => {
        const update = action.payload;
        
        switch (update.type) {
          case 'session_started':
            state.activeSessions[update.sessionId] = update.session;
            state.sessionsList.push(update.session);
            state.sessionMetrics.concurrentUsers = state.sessionsList.length;
            break;
            
          case 'session_ended':
            delete state.activeSessions[update.sessionId];
            state.sessionsList = state.sessionsList.filter(s => s.id !== update.sessionId);
            state.sessionMetrics.concurrentUsers = state.sessionsList.length;
            break;
            
          case 'session_activity':
            if (state.activeSessions[update.sessionId]) {
              state.activeSessions[update.sessionId].lastActivity = update.timestamp;
            }
            break;
            
          case 'broadcast_message':
            userSessionsSlice.caseReducers.addBroadcastMessage(state, {
              payload: update.message
            });
            break;
            
          case 'notification':
            userSessionsSlice.caseReducers.addNotification(state, {
              payload: update.notification
            });
            break;
            
          default:
            userSessionsSlice.caseReducers.addRealtimeUpdate(state, {
              payload: update
            });
        }
      });
  },
});

// Export actions
export const {
  initializeSession,
  updateLastActivity,
  updateSessionPermissions,
  addUserActivity,
  addSystemEvent,
  addRealtimeUpdate,
  addNotification,
  markNotificationRead,
  clearNotifications,
  addBroadcastMessage,
  markBroadcastRead,
  lockResource,
  unlockResource,
  addConflict,
  resolveConflict,
  updateTerminalStatus,
  updateSettings,
  clearError,
  cleanupInactiveSessions
} = userSessionsSlice.actions;

// Selectors
export const selectUserSessions = (state) => state.userSessions;
export const selectCurrentSession = (state) => state.userSessions.currentSession;
export const selectActiveSessions = (state) => state.userSessions.sessionsList;
export const selectSessionMetrics = (state) => state.userSessions.sessionMetrics;
export const selectNotifications = (state) => state.userSessions.notifications;
export const selectBroadcastMessages = (state) => state.userSessions.broadcastMessages;
export const selectUserActivities = (state) => state.userSessions.userActivities;
export const selectSystemEvents = (state) => state.userSessions.systemEvents;
export const selectConflicts = (state) => state.userSessions.conflicts;
export const selectLockStatus = (state) => state.userSessions.lockStatus;

// Computed selectors
export const selectUnreadNotifications = (state) => 
  state.userSessions.notifications.filter(n => !n.read);

export const selectUnreadBroadcasts = (state) => 
  state.userSessions.broadcastMessages.filter(m => !m.read);

export const selectActiveConflicts = (state) => 
  state.userSessions.conflicts.filter(c => c.status === 'pending');

export const selectResourceLocks = (state) => (resourceType, resourceId) => {
  const lockKey = `${resourceType}:${resourceId}`;
  return state.userSessions.lockStatus[lockKey];
};

export const selectSessionsByUser = (state) => {
  const sessionsByUser = {};
  state.userSessions.sessionsList.forEach(session => {
    if (!sessionsByUser[session.userId]) {
      sessionsByUser[session.userId] = [];
    }
    sessionsByUser[session.userId].push(session);
  });
  return sessionsByUser;
};

export default userSessionsSlice.reducer;
