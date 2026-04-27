import React, { useRef, useState } from 'react';
import './ImageUploadButton.css';

const ImageUploadButton = ({ onImageUpload, disabled }) => {
  const [isUploading, setIsUploading] = useState(false);
  const fileInputRef = useRef(null);

  const handleFileSelect = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    // Check file type
    if (!file.type.startsWith('image/')) {
      alert('Please select an image file');
      return;
    }

    // Check file size (max 10MB)
    if (file.size > 10 * 1024 * 1024) {
      alert('Image must be less than 10MB');
      return;
    }

    setIsUploading(true);

    const formData = new FormData();
    formData.append('file', file);

    try {
      const token = localStorage.getItem('token');
      const response = await fetch('http://localhost:4000/api/upload/chat', {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${token}` },
        body: formData
      });
      const data = await response.json();
      
      if (data.success) {
        onImageUpload(data.url);
      } else {
        alert(data.error || 'Upload failed');
      }
    } catch (error) {
      console.error('Upload error:', error);
      alert('Failed to upload image');
    } finally {
      setIsUploading(false);
      fileInputRef.current.value = '';
    }
  };

  return (
    <div className="image-upload-btn">
      <input
        type="file"
        ref={fileInputRef}
        onChange={handleFileSelect}
        accept="image/*"
        style={{ display: 'none' }}
        disabled={disabled || isUploading}
      />
      <button
        type="button"
        onClick={() => fileInputRef.current.click()}
        disabled={disabled || isUploading}
        className="upload-trigger"
      >
        {isUploading ? '⏳' : '📎'}
      </button>
    </div>
  );
};

export default ImageUploadButton;