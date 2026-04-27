import React, { createContext, useState, useContext, useEffect } from 'react';
import { connectSocket, disconnectSocket, getSocket } from '../socket';

const AuthContext = createContext();
const API_URL = 'http://localhost:4000/api';

export const useAuth = () => useContext(AuthContext);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [socketReady, setSocketReady] = useState(false);
  const [initialized, setInitialized] = useState(false);

  useEffect(() => {
    const token = localStorage.getItem('token');
    if (token) {
      loadUser();
    } else {
      setLoading(false);
      setInitialized(true);
    }
  }, []);

  const loadUser = async () => {
    try {
      const token = localStorage.getItem('token');
      console.log('Loading user with token:', token ? 'Yes' : 'No');
      
      const response = await fetch(`${API_URL}/auth/me`, {
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      });
      
      if (response.ok) {
        const data = await response.json();
        console.log('User loaded:', data.user.username);
        setUser(data.user);
        
        // Connect socket after user is loaded
        await connectAndRegisterSocket(data.user._id, data.user.username);
      } else {
        console.log('Failed to load user, logging out');
        localStorage.removeItem('token');
        setUser(null);
      }
    } catch (error) {
      console.error('Load user error:', error);
      localStorage.removeItem('token');
      setUser(null);
    } finally {
      setLoading(false);
      setInitialized(true);
    }
  };

  const connectAndRegisterSocket = (userId, username) => {
    return new Promise((resolve) => {
      console.log('Connecting socket for user:', username);
      const socket = connectSocket(userId, username);
      
      // If socket is already connected and registered
      if (socket && socket.connected && socket.userId === userId) {
        console.log('Socket already connected and registered');
        setSocketReady(true);
        resolve(true);
        return;
      }
      
      // Listen for registration confirmation
      const onRegister = () => {
        console.log('✅ Socket registered successfully');
        setSocketReady(true);
        socket.off('register-success', onRegister);
        resolve(true);
      };
      
      socket.on('register-success', onRegister);
      
      // Timeout fallback
      setTimeout(() => {
        socket.off('register-success', onRegister);
        console.log('⚠️ Socket registration timeout, but continuing...');
        setSocketReady(true);
        resolve(true);
      }, 5000);
    });
  };

  const login = async (email, password) => {
    try {
      console.log('Attempting login for:', email);
      const response = await fetch(`${API_URL}/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });
      
      const data = await response.json();
      
      if (response.ok) {
        console.log('Login successful for:', data.user.username);
        localStorage.setItem('token', data.token);
        setUser(data.user);
        
        // Connect socket before marking loading as complete
        await connectAndRegisterSocket(data.user._id, data.user.username);
        
        console.log('Login complete, user and socket ready');
        return { success: true };
      } else {
        console.log('Login failed:', data.error);
        return { success: false, error: data.error || 'Login failed' };
      }
    } catch (error) {
      console.error('Login network error:', error);
      return { success: false, error: 'Network error' };
    }
  };

  const register = async (userData) => {
    try {
      console.log('Attempting registration for:', userData.username);
      const response = await fetch(`${API_URL}/auth/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          username: userData.username,
          email: userData.email,
          password: userData.password,
        }),
      });
      
      const data = await response.json();
      
      if (response.ok) {
        console.log('Registration successful for:', data.user.username);
        localStorage.setItem('token', data.token);
        setUser(data.user);
        
        // Connect socket before marking loading as complete
        await connectAndRegisterSocket(data.user._id, data.user.username);
        
        console.log('Registration complete, user and socket ready');
        return { success: true };
      } else {
        console.log('Registration failed:', data.error);
        return { success: false, error: data.error || 'Registration failed' };
      }
    } catch (error) {
      console.error('Registration network error:', error);
      return { success: false, error: 'Network error' };
    }
  };

  const logout = () => {
    console.log('Logging out user:', user?.username);
    localStorage.removeItem('token');
    setUser(null);
    setSocketReady(false);
    disconnectSocket();
  };

  const updateUser = (updatedUser) => {
    console.log('Updating user in context:', updatedUser);
    setUser(updatedUser);
  };

  // Wait for both loading and initialization to complete
  const isReady = !loading && initialized;

  return (
    <AuthContext.Provider value={{
      user,
      loading: !isReady,
      socketReady,
      login,
      register,
      logout,
      updateUser,
      isAuthenticated: !!user && isReady,
    }}>
      {children}
    </AuthContext.Provider>
  );
};