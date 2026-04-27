// src/services/api.js
const API_URL = 'http://localhost:4000/api';

const getToken = () => localStorage.getItem('token');

const request = async (endpoint, options = {}) => {
  const token = getToken();
  
  const response = await fetch(`${API_URL}${endpoint}`, {
    headers: {
      'Content-Type': 'application/json',
      ...(token && { 'Authorization': `Bearer ${token}` }),
      ...options.headers,
    },
    ...options,
  });

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.error || 'Something went wrong');
  }

  return data;
};

// Friend API
export const friendAPI = {
  searchUsers: (query) => request(`/friends/search?query=${encodeURIComponent(query)}`),
  sendRequest: (userId, message) => request(`/friends/request/${userId}`, {
    method: 'POST',
    body: JSON.stringify({ message }),
  }),
  acceptRequest: (requestId) => request(`/friends/requests/${requestId}/accept`, {
    method: 'POST',
  }),
  getPendingRequests: () => request('/friends/requests/pending'),
  getFriendsList: () => request('/friends/list'),
  removeFriend: (friendId) => request(`/friends/${friendId}`, {
    method: 'DELETE',
  }),
  // New block/unblock functions
  blockUser: (userId) => request(`/friends/block/${userId}`, {
    method: 'POST',
  }),
  unblockUser: (userId) => request(`/friends/block/${userId}`, {
    method: 'DELETE',
  }),
  getBlockedUsers: () => request('/friends/blocked'),
};

// Message API
export const messageAPI = {
  getMessageHistory: (friendId, limit = 50) => 
    request(`/messages/${friendId}?limit=${limit}`),
};

// User API
export const userAPI = {
  getProfile: () => request('/auth/me'),
  updateProfile: (data) => request('/auth/profile', {
    method: 'PUT',
    body: JSON.stringify(data),
  }),
};

export default { friendAPI, userAPI, messageAPI };