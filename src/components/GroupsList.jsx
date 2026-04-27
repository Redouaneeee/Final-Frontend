import React, { useState, useEffect } from 'react';
import { getSocket } from '../socket';
import './GroupsList.css';

const GroupsList = ({ onSelectGroup, onCreateGroup }) => {
  const [groups, setGroups] = useState([]);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [newGroupName, setNewGroupName] = useState('');
  const [newGroupDesc, setNewGroupDesc] = useState('');
  const [inviteCode, setInviteCode] = useState('');
  const [showJoinModal, setShowJoinModal] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [friends, setFriends] = useState([]);
  const [selectedFriends, setSelectedFriends] = useState([]);
  const [loadingFriends, setLoadingFriends] = useState(false);
  const socket = getSocket();

  useEffect(() => {
    fetchGroups();
    fetchFriends();
  }, []);

  const fetchGroups = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await fetch('http://localhost:4000/api/groups', {
        headers: { 
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });
      
      const data = await response.json();
      
      if (data.success) {
        setGroups(data.groups);
      }
    } catch (error) {
      console.error('Error fetching groups:', error);
    }
  };

  const fetchFriends = async () => {
    setLoadingFriends(true);
    try {
      const token = localStorage.getItem('token');
      const response = await fetch('http://localhost:4000/api/friends/list', {
        headers: { 
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });
      
      const data = await response.json();
      
      if (data.success) {
        setFriends(data.friends);
      }
    } catch (error) {
      console.error('Error fetching friends:', error);
    } finally {
      setLoadingFriends(false);
    }
  };

  const toggleFriendSelection = (friendId) => {
    setSelectedFriends(prev => 
      prev.includes(friendId) 
        ? prev.filter(id => id !== friendId)
        : [...prev, friendId]
    );
  };
const handleCreateGroup = async () => {
  if (!newGroupName.trim()) {
    alert('Please enter a group name');
    return;
  }
  
  setIsLoading(true);
  try {
    const token = localStorage.getItem('token');
    
    console.log('Creating group with data:', { 
      name: newGroupName, 
      description: newGroupDesc,
      memberIds: selectedFriends,
      token: token ? 'Present' : 'Missing'
    });
    
    const response = await fetch('http://localhost:4000/api/groups', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`
      },
      body: JSON.stringify({ 
        name: newGroupName, 
        description: newGroupDesc,
        memberIds: selectedFriends
      })
    });
    
    const data = await response.json();
    console.log('Create group response:', data);
    
    if (response.ok && data.success) {
      setGroups([...groups, data.group]);
      setShowCreateModal(false);
      setNewGroupName('');
      setNewGroupDesc('');
      setSelectedFriends([]);
      
      if (onCreateGroup) {
        onCreateGroup(data.group);
      }
      
      alert(`✅ Group "${newGroupName}" created with ${selectedFriends.length} members!`);
    } else {
      alert(data.error || 'Failed to create group');
    }
  } catch (error) {
    console.error('Error creating group:', error);
    alert('Failed to create group. Please try again.');
  } finally {
    setIsLoading(false);
  }
};
  const handleJoinGroup = async () => {
    if (!inviteCode.trim()) {
      alert('Please enter an invite code');
      return;
    }
    
    setIsLoading(true);
    try {
      const token = localStorage.getItem('token');
      
      const response = await fetch('http://localhost:4000/api/groups/join', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ inviteCode: inviteCode.toUpperCase() })
      });
      
      const data = await response.json();
      
      if (data.success) {
        setGroups([...groups, data.group]);
        setShowJoinModal(false);
        setInviteCode('');
        
        if (onCreateGroup) {
          onCreateGroup(data.group);
        }
        
        alert(`✅ You joined "${data.group.name}" successfully!`);
      } else {
        alert(data.error || 'Invalid invite code');
      }
    } catch (error) {
      console.error('Error joining group:', error);
      alert('Failed to join group. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="groups-list-container">
      <div className="groups-header">
        <h3>👥 Group Chats</h3>
        <div className="group-actions">
          <button className="create-group-btn" onClick={() => setShowCreateModal(true)}>
            + New
          </button>
          <button className="join-group-btn" onClick={() => setShowJoinModal(true)}>
            🔗 Join
          </button>
        </div>
      </div>

      <div className="groups-list">
        {groups.map(group => (
          <div key={group._id} className="group-item" onClick={() => onSelectGroup(group)}>
            <div className="group-avatar-sm">{group.name?.charAt(0)?.toUpperCase()}</div>
            <div className="group-info">
              <div className="group-name">{group.name}</div>
              <div className="group-members">{group.members?.length || 0} members</div>
            </div>
          </div>
        ))}
        {groups.length === 0 && (
          <div className="no-groups">
            <p>No groups yet</p>
            <p className="hint">Click "+ New" to create a group or "Join" with an invite code</p>
          </div>
        )}
      </div>

      {/* Create Group Modal with Friend Selection */}
      {showCreateModal && (
        <div className="modal-overlay" onClick={() => setShowCreateModal(false)}>
          <div className="modal-content modal-large" onClick={(e) => e.stopPropagation()}>
            <h3>Create New Group</h3>
            
            <input
              type="text"
              placeholder="Group Name *"
              value={newGroupName}
              onChange={(e) => setNewGroupName(e.target.value)}
              className="modal-input"
              autoFocus
            />
            
            <input
              type="text"
              placeholder="Description (optional)"
              value={newGroupDesc}
              onChange={(e) => setNewGroupDesc(e.target.value)}
              className="modal-input"
            />
            
            <div className="friend-selection-section">
              <label>Add Members (Select from friends)</label>
              <div className="friends-list-modal">
                {loadingFriends ? (
                  <div className="loading-friends">Loading friends...</div>
                ) : friends.length === 0 ? (
                  <div className="no-friends">No friends yet. Add some friends first!</div>
                ) : (
                  friends.map(friend => (
                    <div 
                      key={friend._id} 
                      className={`friend-select-item ${selectedFriends.includes(friend._id) ? 'selected' : ''}`}
                      onClick={() => toggleFriendSelection(friend._id)}
                    >
                      <div className="friend-select-avatar">
                        {friend.username?.charAt(0)?.toUpperCase()}
                      </div>
                      <div className="friend-select-info">
                        <div className="friend-select-name">{friend.username}</div>
                        <div className="friend-select-status">
                          {friend.status === 'online' ? '🟢 Online' : '⚫ Offline'}
                        </div>
                      </div>
                      {selectedFriends.includes(friend._id) && (
                        <div className="check-mark">✓</div>
                      )}
                    </div>
                  ))
                )}
              </div>
              <div className="selected-count">
                {selectedFriends.length} friend(s) selected
              </div>
            </div>
            
            <div className="modal-buttons">
              <button 
                onClick={() => {
                  setShowCreateModal(false);
                  setSelectedFriends([]);
                  setNewGroupName('');
                  setNewGroupDesc('');
                }} 
                className="cancel-btn"
              >
                Cancel
              </button>
              <button 
                onClick={handleCreateGroup} 
                className="create-btn"
                disabled={isLoading || !newGroupName.trim()}
              >
                {isLoading ? 'Creating...' : 'Create Group'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Join Group Modal */}
      {showJoinModal && (
        <div className="modal-overlay" onClick={() => setShowJoinModal(false)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <h3>Join Group with Invite Code</h3>
            <p className="modal-hint">Enter the invite code you received from the group admin</p>
            <input
              type="text"
              placeholder="Enter Invite Code (e.g., ABC12345)"
              value={inviteCode}
              onChange={(e) => setInviteCode(e.target.value.toUpperCase())}
              className="modal-input"
              autoFocus
            />
            <div className="modal-buttons">
              <button 
                onClick={() => setShowJoinModal(false)} 
                className="cancel-btn"
              >
                Cancel
              </button>
              <button 
                onClick={handleJoinGroup} 
                className="join-btn"
                disabled={isLoading}
              >
                {isLoading ? 'Joining...' : 'Join'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default GroupsList;