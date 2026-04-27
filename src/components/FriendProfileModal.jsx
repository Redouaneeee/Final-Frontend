import React from 'react';
import './FriendProfileModal.css';

const FriendProfileModal = ({ friend, onClose, onStartChat }) => {
  const getStatusColor = () => {
    switch(friend.status) {
      case 'online': return '#23A55A';
      case 'in-game': return '#FEE75C';
      default: return '#6a6a8a';
    }
  };

  const getStatusText = () => {
    switch(friend.status) {
      case 'online': return 'Online';
      case 'in-game': return 'In Game';
      default: return 'Offline';
    }
  };

  return (
    <div className="friend-profile-modal-overlay" onClick={onClose}>
      <div className="friend-profile-modal" onClick={(e) => e.stopPropagation()}>
        <button className="friend-profile-close" onClick={onClose}>✕</button>
        
        <div className="friend-profile-avatar">
          {friend.avatar_url ? (
            <img src={friend.avatar_url} alt={friend.username} />
          ) : (
            <div className="friend-profile-avatar-placeholder">
              {friend.username?.charAt(0)?.toUpperCase()}
            </div>
          )}
          <div className="friend-status-badge" style={{ background: getStatusColor() }}></div>
        </div>

        <h2 className="friend-profile-name">{friend.username}</h2>
        <p className="friend-profile-bio">{friend.bio || 'Gamer 🎮'}</p>

        <div className="friend-profile-stats">
          <div className="friend-stat">
            <span className="friend-stat-value">{friend.friendsCount || 0}</span>
            <span className="friend-stat-label">Friends</span>
          </div>
          <div className="friend-stat">
            <span className="friend-stat-value">{friend.groupsCount || 0}</span>
            <span className="friend-stat-label">Groups</span>
          </div>
          <div className="friend-stat">
            <span className="friend-stat-value">{friend.level || 1}</span>
            <span className="friend-stat-label">Level</span>
          </div>
        </div>

        <div className="friend-profile-info">
          <div className="info-row">
            <span className="info-label">Status</span>
            <span className="info-value" style={{ color: getStatusColor() }}>{getStatusText()}</span>
          </div>
          <div className="info-row">
            <span className="info-label">Member Since</span>
            <span className="info-value">{new Date(friend.createdAt).toLocaleDateString()}</span>
          </div>
          <div className="info-row">
            <span className="info-label">User ID</span>
            <span className="info-value">#{friend.id?.slice(-6)}</span>
          </div>
        </div>

        <div className="friend-profile-actions">
          <button className="send-message-btn" onClick={() => {
            onStartChat(friend);
            onClose();
          }}>
            💬 Send Message
          </button>
          <button className="view-games-btn">🎮 View Games</button>
        </div>
      </div>
    </div>
  );
};

export default FriendProfileModal;