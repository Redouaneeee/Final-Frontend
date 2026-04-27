import { io } from 'socket.io-client';

const SOCKET_URL = 'http://localhost:4000';

let socket = null;
let isConnecting = false;

export const connectSocket = (userId, username) => {
  if (socket && socket.connected) {
    console.log('Socket already connected, re-registering...');
    socket.emit('register-user', { userId, username });
    return socket;
  }
  
  if (isConnecting) {
    console.log('Socket connection in progress, waiting...');
    return socket;
  }
  
  isConnecting = true;
  
  socket = io(SOCKET_URL, {
    autoConnect: true,
    withCredentials: true,
    reconnection: true,
    reconnectionAttempts: 5,
    reconnectionDelay: 1000,
  });
  
  socket.on('connect', () => {
    console.log('✅ Socket connected:', socket.id);
    // Register user immediately after connection
    if (userId && username) {
      socket.emit('register-user', { userId, username });
    }
    isConnecting = false;
  });
  
  socket.on('register-success', () => {
    console.log('✅ User registered successfully on server');
  });
  
  socket.on('connect_error', (error) => {
    console.error('❌ Socket connection error:', error);
    isConnecting = false;
  });
  
  socket.on('disconnect', () => {
    console.log('❌ Socket disconnected');
  });
  
  return socket;
};

export const disconnectSocket = () => {
  if (socket) {
    socket.disconnect();
    socket = null;
  }
  isConnecting = false;
};

export const getSocket = () => socket;

export default socket;