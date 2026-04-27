import React, { useState, useEffect, useRef } from 'react';
import { useAuth } from '../context/AuthContext';
import { friendAPI } from '../services/api';
import { getSocket } from '../socket';
import GroupsList from './GroupsList';
import GroupChat from './GroupChat';
import ProfileModal from './ProfileModal';
import FriendProfileModal from './FriendProfileModal';
import ImageUploadButton from './ImageUploadButton';
import ImageViewer from './ImageViewer';
import './Dashboard.css';

const Dashboard = () => {
  const { user, logout, socketReady, updateUser } = useAuth();
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [friends, setFriends] = useState([]);
  const [friendRequests, setFriendRequests] = useState([]);
  const [selectedChat, setSelectedChat] = useState(null);
  const [selectedGroup, setSelectedGroup] = useState(null);
  const [messages, setMessages] = useState([]);
  const [groupMessages, setGroupMessages] = useState([]);
  const [newMessage, setNewMessage] = useState('');
  const [showSearch, setShowSearch] = useState(false);
  const [isTyping, setIsTyping] = useState(false);
  const [typingUser, setTypingUser] = useState(null);
  const [showScrollButton, setShowScrollButton] = useState(false);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('friends');
  const [groups, setGroups] = useState([]);
  const [showProfileModal, setShowProfileModal] = useState(false);
  const [selectedFriendProfile, setSelectedFriendProfile] = useState(null);
  const [showBlockedModal, setShowBlockedModal] = useState(false);
  const [blockedUsers, setBlockedUsers] = useState([]);
  const [viewingImage, setViewingImage] = useState(null);
  const messagesEndRef = useRef(null);
  const messagesContainerRef = useRef(null);
  const socket = getSocket();

  // Load initial data
  useEffect(() => {
    loadInitialData();
    loadGroups();
    fetchBlockedUsers();
  }, []);

  // Load messages when selectedChat changes and socket is ready
  useEffect(() => {
    if (selectedChat && user && socketReady) {
      loadMessageHistory(selectedChat.id);
    }
  }, [selectedChat, user, socketReady]);

  // Load group messages when selectedGroup changes
  useEffect(() => {
    if (selectedGroup && user) {
      loadGroupMessages(selectedGroup._id);
      if (socket && socketReady) {
        socket.emit('join-group', { groupId: selectedGroup._id });
      }
    }

    return () => {
      if (selectedGroup && socket && socketReady) {
        socket.emit('leave-group', { groupId: selectedGroup._id });
      }
    };
  }, [selectedGroup, user, socketReady]);

  // Socket event listeners
  useEffect(() => {
    if (!socket || !socketReady) {
      console.log('Waiting for socket to be ready...');
      return;
    }

    console.log('Setting up socket listeners...');

    socket.on('receive-private-message', (data) => {
      console.log('Received private message:', { 
        hasMessage: !!data.message, 
        hasImage: !!data.imageUrl,
        messageType: data.messageType,
        imageUrl: data.imageUrl
      });
      setMessages(prev => [...prev, {
        id: data.id,
        text: data.message || '',
        imageUrl: data.imageUrl || '',
        messageType: data.messageType || (data.imageUrl ? 'image' : 'text'),
        sender: 'them',
        senderId: data.senderId,
        senderUsername: data.senderUsername,
        timestamp: new Date(data.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        status: 'delivered'
      }]);
      scrollToBottom();
    });

    socket.on('message-delivered', (data) => {
      setMessages(prev => prev.map(msg =>
        msg.tempId === data.tempId ? { ...msg, id: data.messageId, status: 'delivered' } : msg
      ));
    });

    socket.on('message-sent', (data) => {
      setMessages(prev => prev.map(msg =>
        msg.tempId === data.tempId ? { ...msg, status: 'sent' } : msg
      ));
    });

    socket.on('user-online', (data) => {
      setFriends(prev => prev.map(friend =>
        friend.id === data.userId ? { ...friend, status: 'online' } : friend
      ));
    });

    socket.on('user-offline', (data) => {
      setFriends(prev => prev.map(friend =>
        friend.id === data.userId ? { ...friend, status: 'offline' } : friend
      ));
    });

    socket.on('user-typing', (data) => {
      if (data.isTyping && selectedChat?.id === data.userId) {
        setTypingUser(data.username);
        setTimeout(() => setTypingUser(null), 1500);
      } else if (!data.isTyping) {
        setTypingUser(null);
      }
    });

    socket.on('message-history', (history) => {
      console.log(`Received ${history.length} messages from history`);
      const formattedMessages = history.map(msg => ({
        id: msg._id,
        text: msg.message || '',
        imageUrl: msg.imageUrl || '',
        messageType: msg.imageUrl ? 'image' : 'text',
        sender: msg.senderId === user?._id ? 'me' : 'them',
        senderId: msg.senderId,
        timestamp: new Date(msg.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        status: msg.isRead ? 'read' : 'delivered'
      }));
      setMessages(formattedMessages);
      scrollToBottom();
    });

    socket.on('group-message', (data) => {
      console.log('Received group message:', data);
      if (selectedGroup?._id === data.groupId) {
        setGroupMessages(prev => [...prev, {
          id: data.id,
          message: data.message || '',
          imageUrl: data.imageUrl || '',
          messageType: data.messageType || (data.imageUrl ? 'image' : 'text'),
          senderId: data.senderId,
          senderUsername: data.senderUsername,
          createdAt: data.createdAt
        }]);
        scrollToBottom();
      }
    });

    socket.on('group-typing', (data) => {
      if (data.isTyping && selectedGroup?._id === data.groupId) {
        setTypingUser(data.username);
        setTimeout(() => setTypingUser(null), 1500);
      }
    });

    return () => {
      socket.off('receive-private-message');
      socket.off('message-delivered');
      socket.off('message-sent');
      socket.off('user-online');
      socket.off('user-offline');
      socket.off('user-typing');
      socket.off('message-history');
      socket.off('group-message');
      socket.off('group-typing');
    };
  }, [socket, socketReady, user, selectedChat, selectedGroup]);

  const loadInitialData = async () => {
    setLoading(true);
    try {
      const friendsData = await friendAPI.getFriendsList();
      setFriends(friendsData.friends.map(f => ({
        id: f._id,
        username: f.username,
        status: f.status || 'offline',
        avatar_url: f.avatar_url,
        avatar: f.avatar_url || f.username.charAt(0).toUpperCase(),
        bio: f.bio || 'Gamer 🎮',
        level: f.level || 1,
        friendsCount: f.friends?.length || 0,
        groupsCount: f.groups?.length || 0,
        createdAt: f.createdAt,
        lastMessage: 'Click to chat',
        unread: 0
      })));

      const requestsData = await friendAPI.getPendingRequests();
      setFriendRequests(requestsData.requests.map(r => ({
        id: r.id,
        username: r.username,
        avatar_url: r.avatar_url,
        avatar: r.avatar_url || r.username.charAt(0).toUpperCase(),
        message: r.message
      })));
    } catch (error) {
      console.error('Error loading data:', error);
    } finally {
      setLoading(false);
    }
  };

  const loadGroups = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await fetch('http://localhost:4000/api/groups', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await response.json();
      if (data.success) {
        setGroups(data.groups);
      }
    } catch (error) {
      console.error('Error loading groups:', error);
    }
  };

  const loadGroupMessages = async (groupId) => {
    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`http://localhost:4000/api/groups/${groupId}/messages`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await response.json();
      if (data.success) {
        setGroupMessages(data.messages);
        scrollToBottom();
      }
    } catch (error) {
      console.error('Error loading group messages:', error);
    }
  };

  const loadMessageHistory = async (friendId) => {
    if (socket && socketReady) {
      console.log('Loading message history via socket...');
      socket.emit('get-message-history', { friendId, limit: 50 });
      socket.emit('mark-messages-read', { senderId: friendId });
      return;
    }

    try {
      console.log('Loading message history via REST API...');
      const token = localStorage.getItem('token');
      const response = await fetch(`http://localhost:4000/api/messages/${friendId}?limit=50`, {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
          'userId': user._id
        }
      });

      if (response.ok) {
        const data = await response.json();
        const formattedMessages = data.messages.map(msg => ({
          id: msg._id,
          text: msg.message || '',
          imageUrl: msg.imageUrl || '',
          messageType: msg.imageUrl ? 'image' : 'text',
          sender: msg.senderId === user._id ? 'me' : 'them',
          senderId: msg.senderId,
          timestamp: new Date(msg.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          status: msg.isRead ? 'read' : 'delivered'
        }));
        setMessages(formattedMessages);
        scrollToBottom();
      }
    } catch (error) {
      console.error('Error loading message history:', error);
    }
  };

  const fetchBlockedUsers = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await fetch('http://localhost:4000/api/friends/blocked', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await response.json();
      if (data.success) {
        setBlockedUsers(data.blockedUsers);
      }
    } catch (error) {
      console.error('Error fetching blocked users:', error);
    }
  };

  const handleSearch = async (query) => {
    setSearchQuery(query);
    if (query.length > 1) {
      try {
        const results = await friendAPI.searchUsers(query);
        setSearchResults(results.users);
        setShowSearch(true);
      } catch (error) {
        console.error('Search error:', error);
        setSearchResults([]);
      }
    } else {
      setSearchResults([]);
      setShowSearch(false);
    }
  };

  const sendFriendRequest = async (friend) => {
    try {
      await friendAPI.sendRequest(friend.id, `Hey ${friend.username}! Let's play together! 🎮`);
      alert(`Friend request sent to ${friend.username}! ✨`);
      setShowSearch(false);
      setSearchQuery('');
      const requestsData = await friendAPI.getPendingRequests();
      setFriendRequests(requestsData.requests.map(r => ({
        id: r.id,
        username: r.username,
        avatar_url: r.avatar_url,
        avatar: r.avatar_url || r.username.charAt(0).toUpperCase(),
        message: r.message
      })));
    } catch (error) {
      console.error('Error sending friend request:', error);
      alert(error.message || 'Failed to send friend request');
    }
  };

  const acceptRequest = async (request) => {
    try {
      await friendAPI.acceptRequest(request.id);
      const friendsData = await friendAPI.getFriendsList();
      setFriends(friendsData.friends.map(f => ({
        id: f._id,
        username: f.username,
        status: f.status || 'offline',
        avatar_url: f.avatar_url,
        avatar: f.avatar_url || f.username.charAt(0).toUpperCase(),
        bio: f.bio || 'Gamer 🎮',
        lastMessage: 'You are now friends!',
        unread: 0
      })));
      setFriendRequests(friendRequests.filter(r => r.id !== request.id));
      alert(`🎉 You are now friends with ${request.username}! Start chatting!`);
    } catch (error) {
      console.error('Error accepting request:', error);
      alert('Failed to accept friend request');
    }
  };

  const declineRequest = async (requestId) => {
    setFriendRequests(friendRequests.filter(r => r.id !== requestId));
    alert('Friend request declined ❌');
  };

  const blockUser = async (friendId, friendUsername) => {
    try {
      const result = await friendAPI.blockUser(friendId);
      if (result.success) {
        setFriends(friends.filter(f => f.id !== friendId));
        if (selectedChat?.id === friendId) {
          setSelectedChat(null);
          setMessages([]);
        }
        alert(`${friendUsername} blocked 🚫`);
        fetchBlockedUsers();
      } else {
        alert(result.error || 'Failed to block user');
      }
    } catch (error) {
      console.error('Error blocking user:', error);
      alert('Failed to block user');
    }
  };

  const unblockUser = async (userId, username) => {
    try {
      const result = await friendAPI.unblockUser(userId);
      if (result.success) {
        alert(`${username} unblocked ✅`);
        fetchBlockedUsers();
      } else {
        alert(result.error || 'Failed to unblock user');
      }
    } catch (error) {
      console.error('Error unblocking user:', error);
      alert('Failed to unblock user');
    }
  };

  const openChat = (friend) => {
    setSelectedChat(friend);
    setSelectedGroup(null);
    setMessages([]);
    setTypingUser(null);
  };

  const openGroup = (group) => {
    setSelectedGroup(group);
    setSelectedChat(null);
    setGroupMessages([]);
    setTypingUser(null);
  };

  const viewFriendProfile = (friend) => {
    setSelectedFriendProfile(friend);
  };

  const startChatFromProfile = (friend) => {
    openChat(friend);
  };

  const sendMessage = (e) => {
    e.preventDefault();
    if (!newMessage.trim() || !selectedChat || !socket || !socketReady) {
      console.log('Cannot send message');
      return;
    }

    const tempId = Date.now();
    const newMsg = {
      id: tempId,
      text: newMessage,
      imageUrl: '',
      messageType: 'text',
      sender: 'me',
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      status: 'sending',
      tempId: tempId
    };

    setMessages(prev => [...prev, newMsg]);

    socket.emit('send-private-message', {
      receiverId: selectedChat.id,
      message: newMessage,
      tempId: tempId
    });

    setNewMessage('');
    scrollToBottom();
  };

  const sendImageMessage = async (imageUrl) => {
    if (!selectedChat || !socket || !socketReady) {
      console.log('Cannot send image - no chat selected or socket not ready');
      return;
    }

    console.log('Sending image message:', imageUrl);

    const tempId = Date.now();
    const newMsg = {
      id: tempId,
      text: '',
      imageUrl: imageUrl,
      messageType: 'image',
      sender: 'me',
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      status: 'sending',
      tempId: tempId
    };

    setMessages(prev => [...prev, newMsg]);

    socket.emit('send-private-message', {
      receiverId: selectedChat.id,
      message: '',
      imageUrl: imageUrl,
      tempId: tempId
    });

    scrollToBottom();
  };

  const sendGroupMessage = async (message) => {
    if (!message.trim() || !selectedGroup || !socket || !socketReady) return;

    const tempId = Date.now();
    const newMsg = {
      id: tempId,
      message: message,
      imageUrl: '',
      messageType: 'text',
      senderId: user._id,
      senderUsername: user.username,
      createdAt: new Date(),
      tempId: tempId,
      isLocal: true
    };

    setGroupMessages(prev => [...prev, newMsg]);

    socket.emit('send-group-message', {
      groupId: selectedGroup._id,
      message: message,
      tempId: tempId
    });

    scrollToBottom();
  };

  const sendGroupImageMessage = async (imageUrl) => {
    if (!selectedGroup || !socket || !socketReady) return;

    console.log('Sending group image:', imageUrl);

    const tempId = Date.now();
    const newMsg = {
      id: tempId,
      message: '',
      imageUrl: imageUrl,
      messageType: 'image',
      senderId: user._id,
      senderUsername: user.username,
      createdAt: new Date(),
      tempId: tempId,
      isLocal: true
    };

    setGroupMessages(prev => [...prev, newMsg]);

    socket.emit('send-group-message', {
      groupId: selectedGroup._id,
      message: '',
      imageUrl: imageUrl,
      tempId: tempId
    });

    scrollToBottom();
  };

  const handleTyping = (e) => {
    setNewMessage(e.target.value);
    if (!socket || !socketReady || !selectedChat) return;

    if (e.target.value.length > 0 && !isTyping) {
      setIsTyping(true);
      socket.emit('typing-start', { receiverId: selectedChat.id });
    } else if (e.target.value.length === 0 && isTyping) {
      setIsTyping(false);
      socket.emit('typing-stop', { receiverId: selectedChat.id });
    }
  };

  const scrollToBottom = () => {
    setTimeout(() => {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, 100);
  };

  const handleScroll = () => {
    if (messagesContainerRef.current) {
      const { scrollTop, scrollHeight, clientHeight } = messagesContainerRef.current;
      setShowScrollButton(scrollHeight - scrollTop - clientHeight > 100);
    }
  };

  const handleProfileUpdate = (updatedUser) => {
    console.log('Dashboard: Profile update received', updatedUser);
    if (updateUser) {
      updateUser(updatedUser);
    }
    loadInitialData();
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, groupMessages]);

  if (loading) {
    return (
      <div className="dashboard-container">
        <div className="loading-screen">
          <div className="loader"></div>
          <p>Loading your arena...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="dashboard-container">
      <div className="dashboard-bg">
        <div className="gradient-orb orb-1"></div>
        <div className="gradient-orb orb-2"></div>
        <div className="gradient-orb orb-3"></div>
      </div>
      <div className="grid-pattern"></div>

      <div className="dashboard-main">
        {/* Top Bar */}
        <div className="top-bar">
          <div className="logo-area">
            <div className="logo-icon">🎮</div>
            <div className="logo-text">NEXUSARENA</div>
          </div>
          <div className="nav-links">
          
          </div>
          <div className="user-menu">
            <button className="notification-btn">
              🔔
              {friendRequests.length > 0 && (
                <span className="notification-badge">{friendRequests.length}</span>
              )}
            </button>
            <button 
              className="blocked-btn" 
              onClick={() => {
                fetchBlockedUsers();
                setShowBlockedModal(true);
              }}
              style={{
                background: 'none',
                border: 'none',
                color: '#949ba4',
                fontSize: '20px',
                cursor: 'pointer',
                padding: '8px',
                borderRadius: '50%',
                transition: 'all 0.2s'
              }}
              onMouseEnter={(e) => e.currentTarget.style.background = '#2a2a4a'}
              onMouseLeave={(e) => e.currentTarget.style.background = 'none'}
              title="Blocked Users"
            >
              🚫
            </button>
            <div className="user-profile" onClick={() => setShowProfileModal(true)} style={{ cursor: 'pointer' }}>
              <div className="user-avatar-small">
                {user?.avatar_url ? (
                  <img src={user.avatar_url} alt="avatar" style={{ width: '36px', height: '36px', borderRadius: '50%', objectFit: 'cover' }} />
                ) : (
                  <div style={{
                    width: '36px',
                    height: '36px',
                    borderRadius: '50%',
                    background: 'linear-gradient(135deg, #5865F2, #00d4ff)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontWeight: 'bold',
                    fontSize: '16px'
                  }}>
                    {user?.username?.charAt(0)?.toUpperCase() || 'U'}
                  </div>
                )}
              </div>
              <span className="user-name-small">{user?.username || 'Gamer'}</span>
            </div>
            <button onClick={logout} className="logout-btn-top">
              Logout
            </button>
          </div>
        </div>

        {/* Socket Status Indicator */}
        <div style={{
          textAlign: 'center',
          fontSize: '10px',
          marginBottom: '10px',
          color: socketReady ? '#00ff88' : '#ff3366'
        }}>
          {socketReady ? '🔌 Socket Connected' : '🔌 Connecting to server...'}
        </div>

        {/* Welcome Section */}
        <div className="welcome-section">
          <div className="welcome-card">
            <h1 className="welcome-title">
              Welcome back, <span>{user?.username || 'Champion'}!</span>
            </h1>
            <p className="welcome-subtitle">
              Ready to dominate the arena? Your gaming journey continues here.
            </p>
          </div>
        </div>

        {/* Tab Switcher */}
        <div className="tab-switcher">
          <button
            className={`tab-btn ${activeTab === 'friends' ? 'active' : ''}`}
            onClick={() => {
              setActiveTab('friends');
              setSelectedGroup(null);
            }}
          >
            💬 Friends
          </button>
          <button
            className={`tab-btn ${activeTab === 'groups' ? 'active' : ''}`}
            onClick={() => {
              setActiveTab('groups');
              setSelectedChat(null);
            }}
          >
            👥 Groups
          </button>
        </div>

        {/* Stats Grid */}
        <div className="stats-grid">
          <div className="stat-card">
            <div className="stat-icon">👥</div>
            <div className="stat-value">{friends.filter(f => f.status === 'online').length}</div>
            <div className="stat-label">Online Friends</div>
          </div>
          <div className="stat-card">
            <div className="stat-icon">🎮</div>
            <div className="stat-value">{friends.length}</div>
            <div className="stat-label">Total Friends</div>
          </div>
          <div className="stat-card">
            <div className="stat-icon">📨</div>
            <div className="stat-value">{friendRequests.length}</div>
            <div className="stat-label">Pending Requests</div>
          </div>
          <div className="stat-card">
            <div className="stat-icon">👥</div>
            <div className="stat-value">{groups.length}</div>
            <div className="stat-label">Groups</div>
          </div>
        </div>

        {/* Main Content Grid */}
        <div className="content-grid">
          {/* Left Sidebar - Friends or Groups List */}
          <div className="chat-section">
            {activeTab === 'friends' ? (
              <>
                <div className="chat-header">
                  <h3>💬 Friends</h3>
                  <div className="chat-online-badge">
                    {friends.filter(f => f.status === 'online').length} Online
                  </div>
                </div>
                <div className="friends-list" style={{ maxHeight: 'calc(100% - 60px)', overflowY: 'auto' }}>
                  {friends.map(friend => (
                    <div
                      key={friend.id}
                      className={`friend-item ${selectedChat?.id === friend.id ? 'active' : ''}`}
                    >
                      <div 
                        className="friend-info" 
                        onClick={() => viewFriendProfile(friend)} 
                        style={{ cursor: 'pointer', flex: 1 }}
                      >
                        <div className="friend-avatar-sm" style={{ position: 'relative' }}>
                          {friend.avatar_url ? (
                            <img 
                              src={friend.avatar_url} 
                              alt={friend.username} 
                              style={{ 
                                width: '40px', 
                                height: '40px', 
                                borderRadius: '50%', 
                                objectFit: 'cover' 
                              }} 
                            />
                          ) : (
                            <div style={{
                              width: '40px',
                              height: '40px',
                              borderRadius: '50%',
                              background: 'linear-gradient(135deg, #5865F2, #00d4ff)',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              fontSize: '18px',
                              fontWeight: 'bold',
                              color: 'white'
                            }}>
                              {friend.username?.charAt(0)?.toUpperCase()}
                            </div>
                          )}
                          {friend.status === 'online' && <div className="online-dot"></div>}
                        </div>
                        <div>
                          <div style={{ fontWeight: 500 }}>{friend.username}</div>
                          <div style={{ fontSize: '10px', color: friend.status === 'online' ? '#23A55A' : '#6a6a8a' }}>
                            {friend.status === 'online' ? '● Online' : '○ Offline'}
                          </div>
                        </div>
                      </div>
                      <div className="friend-actions">
                        <button className="message-friend" onClick={() => openChat(friend)}>💬</button>
                        <button className="block-friend" onClick={() => blockUser(friend.id, friend.username)}>🚫</button>
                      </div>
                    </div>
                  ))}
                  {friends.length === 0 && (
                    <div className="empty-state">
                      No friends yet. Search and add some!
                    </div>
                  )}
                </div>
              </>
            ) : (
              <GroupsList
                onSelectGroup={openGroup}
                onCreateGroup={() => loadGroups()}
              />
            )}
          </div>

          {/* Active Chat/Group Area */}
          <div className="chat-section" style={{ display: 'flex', flexDirection: 'column' }}>
            {selectedChat ? (
              // Private Chat View
              <>
                <div className="chat-header">
                  <div className="chat-header-with-back">
                    <button className="back-to-chat" onClick={() => setSelectedChat(null)}>
                      ←
                    </button>
                    <div className="chat-user-info">
                      <div className="chat-avatar">
                        {selectedChat.avatar_url ? (
                          <img 
                            src={selectedChat.avatar_url} 
                            alt={selectedChat.username} 
                            style={{ width: '50px', height: '50px', borderRadius: '50%', objectFit: 'cover' }} 
                          />
                        ) : (
                          <div style={{
                            width: '50px',
                            height: '50px',
                            borderRadius: '50%',
                            background: 'linear-gradient(135deg, #5865F2, #00d4ff)',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            fontSize: '24px',
                            fontWeight: 'bold',
                            color: 'white'
                          }}>
                            {selectedChat.username?.charAt(0)?.toUpperCase()}
                          </div>
                        )}
                      </div>
                      <div className="chat-user-name">
                        <h3>{selectedChat.username}</h3>
                        <p>
                          {selectedChat.status === 'online' ? '● Online' : '○ Offline'}
                        </p>
                      </div>
                    </div>
                  </div>
                  <div className="private-chat-indicator">
                    🔒 Private DM
                  </div>
                </div>

                <div
                  className="messages-container"
                  ref={messagesContainerRef}
                  onScroll={handleScroll}
                  style={{ position: 'relative' }}
                >
                  {messages.length === 0 ? (
                    <div className="empty-messages">
                      <p>💬 No messages yet</p>
                      <p style={{ fontSize: '12px', color: 'gray' }}>Send a message to start the conversation!</p>
                    </div>
                  ) : (
                    messages.map((msg, idx) => (
                      <div
                        key={msg.id}
                        className={`message-item ${idx === messages.length - 1 ? 'new' : ''}`}
                        style={{ alignSelf: msg.sender === 'me' ? 'flex-end' : 'flex-start' }}
                      >
                        {msg.sender !== 'me' && (
                          <div className="message-avatar">
                            {selectedChat.avatar_url ? (
                              <img 
                                src={selectedChat.avatar_url} 
                                alt={selectedChat.username} 
                                style={{ width: '40px', height: '40px', borderRadius: '50%', objectFit: 'cover' }} 
                              />
                            ) : (
                              <div style={{
                                width: '40px',
                                height: '40px',
                                borderRadius: '50%',
                                background: 'linear-gradient(135deg, #5865F2, #00d4ff)',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                fontSize: '18px',
                                fontWeight: 'bold',
                                color: 'white'
                              }}>
                                {selectedChat.username?.charAt(0)?.toUpperCase()}
                              </div>
                            )}
                          </div>
                        )}
                        <div className="message-content" style={{
                          maxWidth: '70%',
                          background: msg.sender === 'me'
                            ? 'linear-gradient(135deg, #00d4ff, #ff3366)'
                            : 'rgba(255, 255, 255, 0.05)',
                          padding: msg.messageType === 'image' ? '4px' : '12px 16px',
                          borderRadius: '20px',
                        }}>
                          {msg.messageType === 'image' && msg.imageUrl ? (
                            <img 
                              src={msg.imageUrl} 
                              alt="shared" 
                              className="message-image"
                              onClick={() => setViewingImage(msg.imageUrl)}
                              style={{ 
                                maxWidth: '200px', 
                                maxHeight: '200px', 
                                borderRadius: '12px', 
                                cursor: 'pointer',
                                objectFit: 'cover'
                              }}
                            />
                          ) : (
                            <div className="message-text">{msg.text || '📷 Image'}</div>
                          )}
                          <div className="message-status">
                            {msg.status === 'sending' && '⟳ Sending...'}
                            {msg.status === 'sent' && '✓ Sent'}
                            {msg.status === 'delivered' && '✓✓ Delivered'}
                            {msg.status === 'read' && '✓✓ Read'}
                          </div>
                        </div>
                      </div>
                    ))
                  )}
                  {typingUser && (
                    <div className="typing-indicator-chat">
                      <div className="typing-dots-chat">
                        <span></span>
                        <span></span>
                        <span></span>
                      </div>
                      <span>{typingUser} is typing...</span>
                    </div>
                  )}
                  <div ref={messagesEndRef} />
                </div>

                {showScrollButton && (
                  <div className="scroll-to-bottom" onClick={scrollToBottom}>
                    ↓
                  </div>
                )}

                <form onSubmit={sendMessage} className="chat-input-area">
                  <input
                    type="text"
                    placeholder={`Message ${selectedChat.username}...`}
                    className="chat-input"
                    value={newMessage}
                    onChange={handleTyping}
                  />
                  <div className="input-actions">
                    <ImageUploadButton onImageUpload={sendImageMessage} disabled={!selectedChat} />
                    <button type="submit" className="input-action">➤</button>
                  </div>
                </form>
              </>
            ) : selectedGroup ? (
              // Group Chat View
              <GroupChat
                group={selectedGroup}
                onBack={() => setSelectedGroup(null)}
                onSendMessage={sendGroupMessage}
                onSendImage={sendGroupImageMessage}
                messages={groupMessages}
                currentUser={user}
                onGroupDeleted={() => {
                  loadGroups();
                  setSelectedGroup(null);
                }}
                onViewImage={setViewingImage}
              />
            ) : (
              <div className="empty-dm-state">
                <span className="emoji">💬</span>
                <h3>Select a chat</h3>
                <p>Choose a friend or group to start messaging</p>
                <p style={{ fontSize: '12px', marginTop: '16px', color: '#00d4ff' }}>
                  ✨ {activeTab === 'friends' ? friends.length : groups.length} {activeTab === 'friends' ? 'friends' : 'groups'} available
                </p>
              </div>
            )}
          </div>

          {/* Right Sidebar - Search & Requests */}
          {activeTab === 'friends' && (
            <div className="right-sidebar">
              {/* Search Friends */}
              <div className="search-card">
                <div className="search-title">
                  🔍 Find Friends
                </div>
                <div className="search-box">
                  <input
                    type="text"
                    placeholder="Search by username..."
                    value={searchQuery}
                    onChange={(e) => handleSearch(e.target.value)}
                  />
                </div>
                {showSearch && (
                  <div className="search-results">
                    {searchResults.length > 0 ? (
                      searchResults.map(result => (
                        <div key={result.id} className="search-result">
                          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flex: 1 }}>
                            <div className="friend-avatar-sm">
                              {result.avatar_url ? (
                                <img 
                                  src={result.avatar_url} 
                                  alt={result.username} 
                                  style={{ width: '32px', height: '32px', borderRadius: '50%', objectFit: 'cover' }} 
                                />
                              ) : (
                                <div style={{
                                  width: '32px',
                                  height: '32px',
                                  borderRadius: '50%',
                                  background: 'linear-gradient(135deg, #5865F2, #00d4ff)',
                                  display: 'flex',
                                  alignItems: 'center',
                                  justifyContent: 'center',
                                  fontSize: '14px',
                                  fontWeight: 'bold',
                                  color: 'white'
                                }}>
                                  {result.username?.charAt(0)?.toUpperCase()}
                                </div>
                              )}
                            </div>
                            <div>
                              <div style={{ fontWeight: 500 }}>{result.username}</div>
                              <div style={{ fontSize: '10px', color: result.status === 'online' ? '#23A55A' : '#6a6a8a' }}>
                                {result.status === 'online' ? '🟢 Online' : '⚫ Offline'}
                              </div>
                            </div>
                          </div>
                          {result.isFriend ? (
                            <span style={{ color: '#23A55A', fontSize: '11px' }}>✓ Friend</span>
                          ) : result.isRequestSent ? (
                            <span style={{ color: '#FEE75C', fontSize: '11px' }}>⏳ Pending</span>
                          ) : (
                            <button className="add-friend-btn-small" onClick={() => sendFriendRequest(result)}>
                              Add
                            </button>
                          )}
                        </div>
                      ))
                    ) : (
                      <div className="empty-state">No users found</div>
                    )}
                  </div>
                )}
              </div>

              {/* Friend Requests */}
              {friendRequests.length > 0 && (
                <div className="requests-card">
                  <div className="search-title">
                    📨 Friend Requests
                    <span style={{ marginLeft: 'auto', background: '#ff3366', padding: '2px 8px', borderRadius: '20px', fontSize: '11px' }}>
                      {friendRequests.length}
                    </span>
                  </div>
                  {friendRequests.map(request => (
                    <div key={request.id} className="request-item">
                      <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flex: 1 }}>
                        <div className="friend-avatar-sm">
                          {request.avatar_url ? (
                            <img 
                              src={request.avatar_url} 
                              alt={request.username} 
                              style={{ width: '32px', height: '32px', borderRadius: '50%', objectFit: 'cover' }} 
                            />
                          ) : (
                            <div style={{
                              width: '32px',
                              height: '32px',
                              borderRadius: '50%',
                              background: 'linear-gradient(135deg, #5865F2, #00d4ff)',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              fontSize: '14px',
                              fontWeight: 'bold',
                              color: 'white'
                            }}>
                              {request.username?.charAt(0)?.toUpperCase()}
                            </div>
                          )}
                        </div>
                        <div>
                          <div style={{ fontWeight: 500 }}>{request.username}</div>
                          <div style={{ fontSize: '10px', color: 'rgba(255,255,255,0.5)' }}>{request.message}</div>
                        </div>
                      </div>
                      <div className="request-actions">
                        <button className="accept-req" onClick={() => acceptRequest(request)}>✓</button>
                        <button className="decline-req" onClick={() => declineRequest(request.id)}>✗</button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Profile Modal */}
      {showProfileModal && (
        <ProfileModal
          user={user}
          onClose={() => setShowProfileModal(false)}
          onUpdate={handleProfileUpdate}
        />
      )}

      {/* Friend Profile Modal */}
      {selectedFriendProfile && (
        <FriendProfileModal
          friend={selectedFriendProfile}
          onClose={() => setSelectedFriendProfile(null)}
          onStartChat={startChatFromProfile}
        />
      )}

      {/* Blocked Users Modal */}
      {showBlockedModal && (
        <div className="modal-overlay" onClick={() => setShowBlockedModal(false)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3>Blocked Users</h3>
              <button className="modal-close" onClick={() => setShowBlockedModal(false)}>✕</button>
            </div>
            <div className="modal-body">
              {blockedUsers.length === 0 ? (
                <div style={{ textAlign: 'center', padding: '40px', color: '#6a6a8a' }}>
                  No blocked users
                </div>
              ) : (
                blockedUsers.map(user => (
                  <div key={user.id} style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    padding: '12px',
                    borderBottom: '1px solid rgba(255,255,255,0.05)'
                  }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                      <div style={{
                        width: '40px',
                        height: '40px',
                        borderRadius: '50%',
                        background: 'linear-gradient(135deg, #5865F2, #00d4ff)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        overflow: 'hidden'
                      }}>
                        {user.avatar_url ? (
                          <img src={user.avatar_url} alt={user.username} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                        ) : (
                          user.username?.charAt(0)?.toUpperCase()
                        )}
                      </div>
                      <div>
                        <div style={{ fontWeight: 500 }}>{user.username}</div>
                        <div style={{ fontSize: '10px', color: '#6a6a8a' }}>Blocked</div>
                      </div>
                    </div>
                    <button
                      onClick={() => unblockUser(user.id, user.username)}
                      style={{
                        background: '#23A55A',
                        border: 'none',
                        padding: '6px 16px',
                        borderRadius: '20px',
                        color: 'white',
                        cursor: 'pointer',
                        transition: 'all 0.2s'
                      }}
                      onMouseEnter={(e) => e.currentTarget.style.transform = 'scale(1.05)'}
                      onMouseLeave={(e) => e.currentTarget.style.transform = 'scale(1)'}
                    >
                      Unblock
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* Image Viewer Modal */}
      {viewingImage && (
        <ImageViewer imageUrl={viewingImage} onClose={() => setViewingImage(null)} />
      )}
    </div>
  );
};

export default Dashboard;