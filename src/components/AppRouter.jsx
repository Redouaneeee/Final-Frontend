import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import Login from './Login';
import Register from './Register';
import Dashboard from './Dashboard';

const LoadingSpinner = () => (
  <div style={{
    minHeight: '100vh',
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    background: 'radial-gradient(ellipse at 20% 30%, #0a0a2a, #020210)',
    color: 'white',
    gap: '20px'
  }}>
    <div className="loader" style={{
      width: '50px',
      height: '50px',
      border: '3px solid rgba(255, 51, 102, 0.3)',
      borderTopColor: '#ff3366',
      borderRadius: '50%',
      animation: 'spin 1s linear infinite'
    }}></div>
    <p style={{ color: 'rgba(0, 255, 255, 0.7)' }}>Loading your arena...</p>
    <style>{`
      @keyframes spin {
        to { transform: rotate(360deg); }
      }
    `}</style>
  </div>
);

const AppRouter = () => {
  const { isAuthenticated, loading, user, socketReady } = useAuth();
  const [showLogin, setShowLogin] = useState(true);

  console.log('AppRouter state:', { isAuthenticated, loading, hasUser: !!user, socketReady });

  // Show loading spinner while checking authentication
  if (loading) {
    return <LoadingSpinner />;
  }

  // User is authenticated, show dashboard
  if (isAuthenticated && user) {
    return <Dashboard />;
  }

  // User is not authenticated, show login/register
  return showLogin ? (
    <Login onSwitchToRegister={() => setShowLogin(false)} />
  ) : (
    <Register onSwitchToLogin={() => setShowLogin(true)} />
  );
};

export default AppRouter;