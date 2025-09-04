import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext.jsx';
import { PermissionsProvider } from './context/PermissionsContext.jsx';
import { PWAProvider } from './context/PWAContext.jsx';
import ProtectedRoute from './components/shared/ProtectedRoute.jsx';
import { Login, Dashboard } from './pages';
import ProtectedUserManagement from './components/others/ProtectedUserManagement.jsx';
import ProtectedAddUser from './components/others/ProtectedAddUser.jsx';
import Sidebar from './components/layout/Sidebar.jsx';
import InstallPrompt from './components/ui/InstallPrompt.jsx';
import UpdateNotification from './components/ui/UpdateNotification.jsx';
import PWAStatus from './components/ui/PWAStatus.jsx';
import './App.css';

function App() {
  return (
    <PWAProvider>
      <AuthProvider>
        <PermissionsProvider>
          <Router>
            <div className="App min-h-screen bg-gray-50">
              <InstallPrompt />
              <UpdateNotification />
              
              <Routes>
                {/* Public Login Route */}
                <Route path="/login" element={<Login />} />
                
                {/* Protected Routes */}
                <Route path="/" element={
                  <ProtectedRoute>
                    <MainLayout />
                  </ProtectedRoute>
                }>
                  {/* Dashboard */}
                  <Route index element={<Dashboard />} />
                  
                  {/* User Management Routes */}
                  <Route path="users" element={<ProtectedUserManagement />} />
                  <Route path="users/add" element={<ProtectedAddUser />} />
                  
                  {/* Other protected routes can go here */}
                  <Route path="settings" element={<div>Settings (needs permission implementation)</div>} />
                  <Route path="reports" element={<div>Reports (needs permission implementation)</div>} />
                </Route>
                
                {/* Fallback */}
                <Route path="*" element={<Navigate to="/" replace />} />
              </Routes>
            </div>
          </Router>
        </PermissionsProvider>
      </AuthProvider>
    </PWAProvider>
  );
}

// Main layout with sidebar
const MainLayout = () => {
  return (
    <div className="flex min-h-screen">
      <Sidebar />
      <main className="flex-1 p-6">
        <div className="mb-4">
          <PWAStatus />
        </div>
        <Routes>
          <Route path="*" element={<div>Select a page from the sidebar</div>} />
        </Routes>
      </main>
    </div>
  );
};

export default App;
