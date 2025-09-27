import React, { useRef, useState } from 'react';

interface VideoUploadProps {
  onVideoSelect: (file: File) => void;
  onUrlSelect: (url: string) => void;
  isLoading?: boolean;
  error?: string;
}

const VideoUpload: React.FC<VideoUploadProps> = ({ 
  onVideoSelect, 
  onUrlSelect, 
  isLoading = false, 
  error 
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [dragActive, setDragActive] = useState(false);
  const [urlInput, setUrlInput] = useState('');
  const [showUrlInput, setShowUrlInput] = useState(false);

  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === 'dragenter' || e.type === 'dragover') {
      setDragActive(true);
    } else if (e.type === 'dragleave') {
      setDragActive(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    
    try {
      if (e.dataTransfer.files && e.dataTransfer.files[0]) {
        const file = e.dataTransfer.files[0];
        if (file.type.startsWith('video/')) {
          onVideoSelect(file);
        }
      }
    } catch (error) {
      console.error('File drop failed:', error);
    }
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    try {
      if (e.target.files && e.target.files[0]) {
        const file = e.target.files[0];
        if (file.type.startsWith('video/')) {
          onVideoSelect(file);
        }
      }
    } catch (error) {
      console.error('File select failed:', error);
    }
  };

  const handleUrlSubmit = () => {
    if (urlInput.trim()) {
      onUrlSelect(urlInput.trim());
      setUrlInput('');
      setShowUrlInput(false);
    }
  };

  return (
    <div className="video-upload">
      <div 
        className={`upload-dropzone ${dragActive ? 'active' : ''} ${isLoading ? 'loading' : ''}`}
        onDragEnter={handleDrag}
        onDragLeave={handleDrag}
        onDragOver={handleDrag}
        onDrop={handleDrop}
        onClick={() => !isLoading && fileInputRef.current?.click()}
      >
        <input
          ref={fileInputRef}
          type="file"
          accept="video/*"
          onChange={handleFileSelect}
          style={{ display: 'none' }}
          disabled={isLoading}
        />
        
        {isLoading ? (
          <div className="upload-loading">
            <div className="spinner"></div>
            <p>Processing video...</p>
          </div>
        ) : (
          <>
            <div className="upload-icon">📁</div>
            <h3 className="upload-title">Drop video here or click to upload</h3>
            <p className="upload-subtitle">Supports MP4, MOV, AVI • Max 200MB</p>
            
            <div className="upload-actions">
              <button className="upload-btn primary" type="button">
                Choose File
              </button>
              <button 
                className="upload-btn secondary" 
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setShowUrlInput(!showUrlInput);
                }}
              >
                Use URL
              </button>
            </div>
          </>
        )}
      </div>

      {showUrlInput && (
        <div className="url-input-section">
          <div className="url-input-group">
            <input
              type="url"
              placeholder="Enter video URL..."
              value={urlInput}
              onChange={(e) => setUrlInput(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleUrlSubmit()}
              className="url-input"
            />
            <button onClick={handleUrlSubmit} className="url-submit-btn">
              Load
            </button>
          </div>
        </div>
      )}

      {error && (
        <div className="upload-error">
          <span className="error-icon">⚠️</span>
          <span>{error}</span>
        </div>
      )}
    </div>
  );
};

export default VideoUpload;
