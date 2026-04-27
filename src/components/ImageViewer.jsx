import React, { useState } from 'react';
import './ImageViewer.css';

const ImageViewer = ({ imageUrl, onClose }) => {
  const [isZoomed, setIsZoomed] = useState(false);

  if (!imageUrl) return null;

  return (
    <div className="image-viewer-overlay" onClick={onClose}>
      <div className="image-viewer-content" onClick={(e) => e.stopPropagation()}>
        <img
          src={imageUrl}
          alt="Full size"
          className={`image-viewer-img ${isZoomed ? 'zoomed' : ''}`}
          onClick={() => setIsZoomed(!isZoomed)}
        />
        <button className="image-viewer-close" onClick={onClose}>✕</button>
        <div className="image-viewer-controls">
          <button onClick={() => setIsZoomed(!isZoomed)}>
            {isZoomed ? '−' : '+'}
          </button>
          <a href={imageUrl} download target="_blank" rel="noopener noreferrer">
            ↓
          </a>
        </div>
      </div>
    </div>
  );
};

export default ImageViewer;