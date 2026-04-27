import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';

const Sidebar = ({ onlineUsers, selectedUser, onSelectUser, onGlobalChat, activeChat }) => {
  const { user, logout } = useAuth();
  const [isMobileOpen, setIsMobileOpen] = useState(false);

  return (
    <>
      <button 
        className="mobile-menu-btn"
        onClick={() => setIsMobileOpen(!isMobileOpen)}
        style={{
          position: 'fixed',
          top: '20px',
          left: '20px',
          zIndex: 100,
          background: 'var(--primary)',
          border: 'none',
          borderRadius: '50%',
          width: '50px',
          height: '50px',
          fontSize: '24px',
          cursor: 'pointer',
          display: 'none',
          boxShadow: '0 0 15px var(--primary-glow)'
        }}
      >
        ☰
      </button>
      
      <div className={`sidebar ${isMobileOpen ? 'open' : ''}`}>
        <div className="sidebar-header">
          <h2>
            <span className="animate-float">🎮</span> Gaming Chat
          </h2>
        </div>
        
        <div className="online-section">
          <div className="section-title">
            Online Now
            <span className="online-count">{onlineUsers.length}</span>
          </div>
          
          <div className="online-users">
            <div 
              className={`user ${activeChat === 'global' ? 'active' : ''}`}
              onClick={() => {
                onGlobalChat();
                setIsMobileOpen(false);
              }}
            >
              <span className="user-status" style={{ background: 'var(--primary)' }}></span>
              <span className="user-name">🌍 Global Chat</span>
              {activeChat === 'global' && <span className="user-badge">Active</span>}
            </div>
            
            {onlineUsers.map((u) => (
              <div
                key={u.socketId}
                className={`user ${selectedUser?.socketId === u.socketId ? 'active' : ''}`}
                onClick={() => {
                  onSelectUser(u);
                  setIsMobileOpen(false);
                }}
              >
                <div className="user-status status-online"></div>
                <span className="user-name">{u.username}</span>
                {selectedUser?.socketId === u.socketId && <span className="user-badge">DM</span>}
              </div>
            ))}
          </div>
        </div>
        
        <div className="user-footer">
          <div className="user-avatar animate-pulse">
            {user?.username?.[0]?.toUpperCase()}
          </div>
          <div className="user-details">
            <div className="user-fullname">{user?.username}</div>
            <div className="user-status-text">● Online</div>
          </div>
          <button onClick={logout} className="logout-btn">
            Logout
          </button>
        </div>
      </div>
    </>
  );
};

export default Sidebar;