import React, { useState, useEffect, useRef } from 'react';
import { getSocket } from '../socket';
import ImageUploadButton from './ImageUploadButton';
import './GroupChat.css';

const GroupChat = ({ group, onBack, onSendMessage, onSendImage, messages, currentUser, onGroupDeleted, onViewImage }) => {
  const [newMessage, setNewMessage] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [typingUsers, setTypingUsers] = useState([]);
  const [showMembers, setShowMembers] = useState(false);
  const [members, setMembers] = useState([]);
  const [currentUserRole, setCurrentUserRole] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const messagesEndRef = useRef(null);
  const socket = getSocket();

  useEffect(() => {
    scrollToBottom();
    fetchGroupMembers();
  }, [messages, group]);

  useEffect(() => {
    if (!socket) return;

    socket.on('group-typing', (data) => {
      if (data.isTyping && data.groupId === group._id) {
        setTypingUsers(prev => [...new Set([...prev, data.username])]);
        setTimeout(() => {
          setTypingUsers(prev => prev.filter(u => u !== data.username));
        }, 1500);
      }
    });

    socket.on('member-left', (data) => {
      if (data.groupId === group._id) {
        fetchGroupMembers();
      }
    });

    socket.on('member-kicked', (data) => {
      if (data.groupId === group._id) {
        fetchGroupMembers();
        if (data.memberId === currentUser?._id) {
          alert('You were kicked from the group!');
          onBack();
        }
      }
    });

    socket.on('group-deleted', (data) => {
      if (data.groupId === group._id) {
        alert('This group has been deleted!');
        onBack();
        if (onGroupDeleted) onGroupDeleted();
      }
    });

    return () => {
      socket.off('group-typing');
      socket.off('member-left');
      socket.off('member-kicked');
      socket.off('group-deleted');
    };
  }, [socket, group, currentUser, onBack, onGroupDeleted]);

  const fetchGroupMembers = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`http://localhost:4000/api/groups/${group._id}/members`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await response.json();
      if (data.success) {
        setMembers(data.members);
        setCurrentUserRole(data.currentUserRole);
      }
    } catch (error) {
      console.error('Error fetching members:', error);
    }
  };

  const handleLeaveGroup = async () => {
    if (!confirm('Are you sure you want to leave this group?')) return;
    
    setIsLoading(true);
    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`http://localhost:4000/api/groups/${group._id}/leave`, {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await response.json();
      if (data.success) {
        alert('You left the group');
        onBack();
      } else {
        alert(data.error);
      }
    } catch (error) {
      console.error('Error leaving group:', error);
      alert('Failed to leave group');
    } finally {
      setIsLoading(false);
    }
  };

  const handleDeleteGroup = async () => {
    if (!confirm('⚠️ WARNING: This will permanently delete the group and all messages! Are you sure?')) return;
    
    setIsLoading(true);
    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`http://localhost:4000/api/groups/${group._id}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await response.json();
      if (data.success) {
        alert('Group deleted successfully');
        if (onGroupDeleted) onGroupDeleted();
        onBack();
      } else {
        alert(data.error);
      }
    } catch (error) {
      console.error('Error deleting group:', error);
      alert('Failed to delete group');
    } finally {
      setIsLoading(false);
    }
  };

  const handleKickMember = async (memberId, memberName) => {
    if (!confirm(`Kick ${memberName} from the group?`)) return;
    
    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`http://localhost:4000/api/groups/${group._id}/members/${memberId}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await response.json();
      if (data.success) {
        alert(`${memberName} was kicked from the group`);
        fetchGroupMembers();
      } else {
        alert(data.error);
      }
    } catch (error) {
      console.error('Error kicking member:', error);
      alert('Failed to kick member');
    }
  };

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!newMessage.trim()) return;
    onSendMessage(newMessage);
    setNewMessage('');
  };

  const handleTyping = (e) => {
    setNewMessage(e.target.value);
    if (!socket) return;

    if (e.target.value.length > 0 && !isTyping) {
      setIsTyping(true);
      socket.emit('group-typing-start', { groupId: group._id, username: currentUser?.username });
    } else if (e.target.value.length === 0 && isTyping) {
      setIsTyping(false);
      socket.emit('group-typing-stop', { groupId: group._id, username: currentUser?.username });
    }
  };

  const handleSendImage = (imageUrl) => {
    if (onSendImage) {
      console.log('📤 Sending group image:', imageUrl);
      onSendImage(imageUrl);
    }
  };

  const isCreator = currentUser?._id === group.createdBy;
  const isAdmin = currentUserRole === 'admin' || isCreator;

  return (
    <div className="group-chat-container">
      <div className="group-chat-header">
        <button className="back-btn" onClick={onBack}>←</button>
        <div className="group-info" onClick={() => setShowMembers(!showMembers)}>
          <div className="group-avatar">{group.name?.charAt(0)?.toUpperCase()}</div>
          <div>
            <h3>{group.name}</h3>
            <p>{members.length} members • {isCreator ? '👑 Creator' : isAdmin ? '👮 Admin' : '👤 Member'}</p>
          </div>
        </div>
        <div className="group-actions-header">
          <button className="members-btn" onClick={() => setShowMembers(!showMembers)} title="Members">
            👥
          </button>
          {!isCreator && (
            <button className="leave-btn-header" onClick={handleLeaveGroup} title="Leave Group" disabled={isLoading}>
              🚪
            </button>
          )}
          {isCreator && (
            <button className="delete-btn-header" onClick={handleDeleteGroup} title="Delete Group" disabled={isLoading}>
              🗑️
            </button>
          )}
        </div>
      </div>

      {/* Members Sidebar */}
      {showMembers && (
        <div className="members-sidebar">
          <div className="members-header">
            <h4>Members ({members.length})</h4>
            <button className="close-members" onClick={() => setShowMembers(false)}>✕</button>
          </div>
          <div className="members-list">
            {members.map(member => (
              <div key={member.id} className="member-item">
                <div className="member-avatar">
                  {member.avatar_url ? (
                    <img src={member.avatar_url} alt={member.username} style={{ width: '100%', height: '100%', borderRadius: '50%', objectFit: 'cover' }} />
                  ) : (
                    member.username?.charAt(0)?.toUpperCase()
                  )}
                  {member.status === 'online' && <div className="member-online-dot"></div>}
                </div>
                <div className="member-info">
                  <div className="member-name">
                    {member.username}
                    {member.isCreator && <span className="creator-badge">👑</span>}
                    {member.role === 'admin' && !member.isCreator && <span className="admin-badge">👮</span>}
                  </div>
                  <div className="member-status">
                    {member.status === 'online' ? 'Online' : 'Offline'}
                  </div>
                </div>
                {isAdmin && !member.isCreator && member.id !== currentUser?._id && (
                  <button className="kick-btn" onClick={() => handleKickMember(member.id, member.username)}>
                    Kick
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="group-messages">
        {messages.length === 0 ? (
          <div className="empty-messages">
            <p>💬 No messages yet</p>
            <p style={{ fontSize: '12px', color: 'gray' }}>Be the first to send a message!</p>
          </div>
        ) : (
          messages.map((msg, idx) => (
            <div 
              key={msg.id || idx} 
              className={`group-message ${msg.senderId === currentUser?._id ? 'sent' : 'received'}`}
            >
              {msg.senderId !== currentUser?._id && (
                <div className="message-sender">{msg.senderUsername}</div>
              )}
              <div className="message-bubble">
                {/* Check for image URL first */}
                {msg.imageUrl && msg.imageUrl !== '' ? (
                  <img 
                    src={msg.imageUrl} 
                    alt="shared" 
                    className="message-image"
                    onClick={() => onViewImage && onViewImage(msg.imageUrl)}
                    style={{ 
                      maxWidth: '200px', 
                      maxHeight: '200px', 
                      borderRadius: '12px', 
                      cursor: 'pointer',
                      objectFit: 'cover'
                    }}
                    onError={(e) => {
                      console.error('Image failed to load:', msg.imageUrl);
                      e.target.style.display = 'none';
                      e.target.parentElement.innerHTML = '<p>❌ Image failed to load</p>';
                    }}
                  />
                ) : msg.message ? (
                  <p>{msg.message}</p>
                ) : (
                  <p>📷 Image</p>
                )}
                <span className="message-time">
                  {new Date(msg.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                </span>
              </div>
            </div>
          ))
        )}
        {typingUsers.length > 0 && (
          <div className="typing-indicator">
            {typingUsers.join(', ')} {typingUsers.length === 1 ? 'is' : 'are'} typing...
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      <form onSubmit={handleSubmit} className="group-input-area">
        <input
          type="text"
          placeholder={`Message ${group.name}...`}
          value={newMessage}
          onChange={handleTyping}
          className="group-input"
        />
        <div className="input-actions">
          <ImageUploadButton onImageUpload={handleSendImage} disabled={!group} />
          <button type="submit" className="send-btn">➤</button>
        </div>
      </form>
    </div>
  );
};

export default GroupChat;