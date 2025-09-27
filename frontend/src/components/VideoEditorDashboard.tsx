import React, { useState, useRef, useCallback } from 'react';
import VideoPlayer from './VideoPlayer';
import BackgroundFilterCanvas from './BackgroundFilterCanvas';
import VideoUpload from './VideoUpload';
import { videoUrl } from '../consts';
import { apiPostFile } from '../api';
import { safeAsync } from '../utils/errorHandler';

interface Tool {
  id: string;
  name: string;
  icon: string;
}

interface Filter {
  id: string;
  name: string;
}

const VideoEditorDashboard: React.FC = () => {
  const videoRef = useRef<HTMLVideoElement>(null);
  
  // Video state
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(120);
  const [useWebcam, setUseWebcam] = useState(false);
  
  // Filter state
  const [filter, setFilter] = useState<'none' | 'grayscale' | 'sepia' | 'blur' | 'saturate'>('grayscale');
  const [intensity, setIntensity] = useState(1);
  const [target, setTarget] = useState<'background' | 'person'>('background');
  const [motionBlur, setMotionBlur] = useState<boolean>(false);
  const [motionBlurAmount, setMotionBlurAmount] = useState<number>(0.4);
  const [characterColor, setCharacterColor] = useState(true);
  
  // Advanced settings
  const [featherPx, setFeatherPx] = useState(6);
  const [temporal, setTemporal] = useState(0.6);
  const [fps, setFps] = useState(30);
  const [supersample, setSupersample] = useState(1);
  const [modelType, setModelType] = useState<'general' | 'landscape'>('general');
  const [running, setRunning] = useState(true);
  
  // UI state
  const [selectedTool, setSelectedTool] = useState('select');
  const [brightness, setBrightness] = useState(0);
  const [contrast, setContrast] = useState(0);
  const [saturation, setSaturation] = useState(0);
  const [hue, setHue] = useState(0);
  
  // Effects state
  const [selectedEffect, setSelectedEffect] = useState<string>('none');
  const [blurAmount, setBlurAmount] = useState(0);
  const [vignetteAmount, setVignetteAmount] = useState(0);
  const [cropSettings, setCropSettings] = useState({ x: 0, y: 0, width: 100, height: 100 });
  
  // Audio state
  const [volume, setVolume] = useState(80);
  const [voiceChange, setVoiceChange] = useState<string>('none');
  
  // Video source state
  const [currentVideoSrc, setCurrentVideoSrc] = useState<string>(videoUrl);
  const [hasVideo, setHasVideo] = useState(true);
  const [isProcessing, setIsProcessing] = useState(false);
  const [processError, setProcessError] = useState<string>('');
  const [downloadUrl, setDownloadUrl] = useState<string>('');
  const [maskEnabled, setMaskEnabled] = useState<boolean>(true);
  const [applyToPerson, setApplyToPerson] = useState<boolean>(true);
  const [applyToBackground, setApplyToBackground] = useState<boolean>(true);

  const tools: Tool[] = [
    { id: 'select', name: 'Select', icon: '↖' },
    { id: 'crop', name: 'Crop', icon: '⬚' },
    { id: 'mask', name: 'Mask', icon: '○' },
    { id: 'text', name: 'Text', icon: 'T' },
    { id: 'cut', name: 'Cut', icon: '✂' },
    { id: 'layers', name: 'Layers', icon: '⧉' },
  ];

  const filters: Filter[] = [
    { id: 'none', name: 'None' },
    { id: 'grayscale', name: 'Black & White' },
    { id: 'sepia', name: 'Sepia' },
    { id: 'blur', name: 'Blur' },
    { id: 'saturate', name: 'Vintage' },
  ];

  const togglePlayPause = () => {
    setIsPlaying(!isPlaying);
    if (videoRef.current) {
      if (isPlaying) {
        videoRef.current.pause();
      } else {
        videoRef.current.play();
      }
    }
  };

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const handleVideoUpload = useCallback(async (file: File) => {
    setIsProcessing(true);
    setProcessError('');
    
    await safeAsync(async () => {
      // Create local URL for immediate preview
      const localUrl = URL.createObjectURL(file);
      setCurrentVideoSrc(localUrl);
      setHasVideo(true);
      setUseWebcam(false);
      
      // Small delay to let video load before starting segmentation
      setTimeout(() => {
        setIsProcessing(false);
      }, 500);
      
      // Process video in background (separate from preview)
      await safeAsync(async () => {
        const result: any = await apiPostFile('/process', file);
        setDownloadUrl(result.path);
      }, undefined, 'Backend processing failed');
      
    }, undefined, 'Video upload failed');
  }, []);

  const handleVideoUrl = useCallback((url: string) => {
    setCurrentVideoSrc(url);
    setHasVideo(true);
    setUseWebcam(false);
    setProcessError('');
  }, []);

  const handleExport = useCallback(async () => {
    if (!downloadUrl) {
      return;
    }
    
    await safeAsync(async () => {
      const link = document.createElement('a');
      // For now, just download the original video file
      link.href = downloadUrl;
      link.download = 'processed_video.mp4';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    }, undefined, 'Export failed');
  }, [downloadUrl]);

  const handleUndo = useCallback(() => {
    // TODO: Implement undo functionality
    console.log('Undo action');
  }, []);

  const handleRedo = useCallback(() => {
    // TODO: Implement redo functionality  
    console.log('Redo action');
  }, []);

  const handleZoomOut = useCallback(() => {
    // TODO: Implement zoom out
    console.log('Zoom out');
  }, []);

  const handleZoomIn = useCallback(() => {
    // TODO: Implement zoom in
    console.log('Zoom in');
  }, []);

  const handleToolClick = useCallback((toolId: string) => {
    setSelectedTool(toolId);
  }, []);

  const handleEffectClick = useCallback((effectId: string) => {
    setSelectedEffect(effectId);
    // Apply effect-specific defaults
    switch (effectId) {
      case 'blur':
        setBlurAmount(blurAmount || 5);
        break;
      case 'vignette':
        setVignetteAmount(vignetteAmount || 0.5);
        break;
      case 'crop':
        // Crop tool activation
        break;
      case 'color':
        // Color effect activation
        break;
      default:
        break;
    }
  }, [blurAmount, vignetteAmount]);

  const handleVolumeChange = useCallback((newVolume: number) => {
    setVolume(newVolume);
    if (videoRef.current) {
      videoRef.current.volume = newVolume / 100;
    }
  }, []);

  return (
    <div className="video-editor">
      {/* Left Panel - Tools */}
      <div className="editor-panel editor-left">
        <div className="panel-section">
          <h3 className="panel-title">Tools</h3>
          <div className="tools-grid">
            {tools.map((tool) => (
              <button
                key={tool.id}
                className={`tool-btn ${selectedTool === tool.id ? 'active' : ''}`}
                onClick={() => handleToolClick(tool.id)}
                title={tool.name}
              >
                <span className="tool-icon">{tool.icon}</span>
                <span className="tool-name">{tool.name}</span>
              </button>
            ))}
          </div>
        </div>

        <div className="panel-section">
          <h3 className="panel-title">Filters</h3>
          <div className="filter-toggle">
            <label className="toggle-label">
              <span>Character Color</span>
              <input
                type="checkbox"
                checked={characterColor}
                onChange={(e) => {
                  setCharacterColor(e.target.checked);
                  setTarget(e.target.checked ? 'background' : 'person');
                }}
                className="toggle-switch"
              />
            </label>
          </div>
          <div className="filter-list">
            {filters.map((f) => (
              <button
                key={f.id}
                className={`filter-btn ${filter === f.id ? 'active' : ''}`}
                onClick={() => setFilter(f.id as any)}
              >
                {f.name}
              </button>
            ))}
          </div>
          <div style={{ marginTop: 12 }}>
            <button
              className={`filter-btn ${maskEnabled ? 'active' : ''}`}
              onClick={() => setMaskEnabled((v) => !v)}
              title="Toggle Masking"
            >
              {maskEnabled ? 'Mask: ON' : 'Mask: OFF'}
            </button>
          </div>
          <div className="panel-section" style={{ paddingLeft: 0, paddingRight: 0 }}>
            <h3 className="panel-title">Layers</h3>
            <label className="toggle-label" style={{ marginBottom: 8 }}>
              <span>Person</span>
              <input
                type="checkbox"
                checked={applyToPerson}
                onChange={(e) => setApplyToPerson(e.target.checked)}
                className="toggle-switch"
              />
            </label>
            <label className="toggle-label">
              <span>Background</span>
              <input
                type="checkbox"
                checked={applyToBackground}
                onChange={(e) => setApplyToBackground(e.target.checked)}
                className="toggle-switch"
              />
            </label>
          </div>
          <div style={{ marginTop: 12 }}>
            <label className="toggle-label" style={{ marginBottom: 8 }}>
              <span>Motion Blur</span>
              <input
                type="checkbox"
                checked={motionBlur}
                onChange={(e) => setMotionBlur(e.target.checked)}
                className="toggle-switch"
              />
            </label>
            <div className="property-item">
              <label>Blur Strength</label>
              <input
                type="range"
                min={0}
                max={1}
                step={0.05}
                value={motionBlurAmount}
                onChange={(e) => setMotionBlurAmount(Number(e.target.value))}
                className="property-slider"
              />
              <span className="property-value">{Math.round(motionBlurAmount * 100)}%</span>
            </div>
          </div>
        </div>

        <div className="panel-section">
          <h3 className="panel-title">Properties</h3>
          <div className="property-controls">
            <div className="property-item">
              <label>Intensity</label>
              <input
                type="range"
                min={0}
                max={1}
                step={0.01}
                value={intensity}
                onChange={(e) => setIntensity(Number(e.target.value))}
                className="property-slider"
              />
              <span className="property-value">{Math.round(intensity * 100)}%</span>
            </div>
            <div className="property-item">
              <label>Feather</label>
              <input
                type="range"
                min={0}
                max={12}
                step={1}
                value={featherPx}
                onChange={(e) => setFeatherPx(Number(e.target.value))}
                className="property-slider"
              />
              <span className="property-value">{featherPx}px</span>
            </div>
            <div className="property-item">
              <label>Smoothing</label>
              <input
                type="range"
                min={0}
                max={0.95}
                step={0.05}
                value={temporal}
                onChange={(e) => setTemporal(Number(e.target.value))}
                className="property-slider"
              />
              <span className="property-value">{Math.round(temporal * 100)}%</span>
            </div>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="editor-main">
        {/* Top Toolbar */}
        <div className="editor-toolbar">
          <div className="toolbar-left">
            <button className="toolbar-btn" title="Undo" onClick={handleUndo}>↶</button>
            <button className="toolbar-btn" title="Redo" onClick={handleRedo}>↷</button>
            <div className="toolbar-divider"></div>
            <button className="toolbar-btn" title="Zoom Out" onClick={handleZoomOut}>−</button>
            <span className="zoom-level">100%</span>
            <button className="toolbar-btn" title="Zoom In" onClick={handleZoomIn}>+</button>
          </div>
          <div className="toolbar-right">
            <button className="toolbar-btn secondary">⚙ Settings</button>
            <button 
              className={`toolbar-btn primary ${!downloadUrl ? 'disabled' : ''}`}
              onClick={handleExport}
              disabled={!downloadUrl}
            >
              ↓ Export
            </button>
          </div>
        </div>

        {/* Video Preview */}
        <div className="preview-area">
          <div className="video-container-editor">
             {!hasVideo && !useWebcam ? (
                <VideoUpload
                  onVideoSelect={handleVideoUpload}
                  onUrlSelect={handleVideoUrl}
                  isLoading={isProcessing}
                  error={processError}
                />
             ) : (
                <>
                <VideoPlayer
                  ref={videoRef}
                  src={useWebcam ? videoUrl : currentVideoSrc}
                  useWebcam={useWebcam}
                  onLoadedMetadata={() => console.log('Video loaded')}
                />
                {running && (
                  <BackgroundFilterCanvas
                    videoRef={videoRef}
                    filter={filter}
                    filterIntensity={intensity}
                    running={running}
                    featherPx={featherPx}
                    temporalSmoothing={temporal}
                    fps={fps}
                    supersample={supersample}
                    modelType={modelType}
                    target={target}
                    maskEnabled={maskEnabled}
                    layerPerson={applyToPerson}
                    layerBackground={applyToBackground}
                    motionBlur={motionBlur}
                    motionBlurAmount={motionBlurAmount}
                    brightness={brightness}
                    contrast={contrast}
                    saturation={saturation}
                    hue={hue}
                    selectedEffect={selectedEffect}
                    blurAmount={blurAmount}
                    vignetteAmount={vignetteAmount}
                    cropSettings={cropSettings}
                  />
                )}
                </>
            )}
          </div>
          
          {!hasVideo && !useWebcam && (
            <div className="webcam-option">
              <button 
                className="webcam-btn"
                onClick={() => setUseWebcam(true)}
              >
                📹 Use Webcam
              </button>
            </div>
          )}
          
          {(hasVideo || useWebcam) && (
            <div className="video-controls">
              <button 
                className="control-btn"
                onClick={() => {
                  setHasVideo(false);
                  setUseWebcam(false);
                  setCurrentVideoSrc('');
                  setDownloadUrl('');
                  setProcessError('');
                }}
              >
                🔄 Change Video
              </button>
            </div>
          )}
        </div>

        {/* Timeline */}
        <div className="timeline-area">
          <div className="timeline-controls">
            <button 
              className="play-btn"
              onClick={togglePlayPause}
            >
              {isPlaying ? '⏸' : '▶'}
            </button>
            <button className="timeline-btn">⏮</button>
            <button className="timeline-btn">⏭</button>
            <span className="time-display">
              {formatTime(currentTime)} / {formatTime(duration)}
            </span>
            <button 
              className={`timeline-btn ${running ? 'active' : ''}`}
              onClick={() => setRunning((r) => !r)}
              title={running ? 'Pause Filters' : 'Resume Filters'}
            >
              {running ? '🎨' : '⏹'}
            </button>
            <div className="volume-control">
              <span className="volume-icon">🔊</span>
              <input 
                type="range" 
                className="volume-slider" 
                min={0}
                max={100}
                value={volume}
                onChange={(e) => handleVolumeChange(Number(e.target.value))}
              />
            </div>
          </div>

          <div className="timeline-tracks">
            <div className="track video-track">
              <div className="track-label">Video</div>
              <div className="track-content">
                <div className="clip video-clip">Video Track</div>
              </div>
            </div>
            <div className="track audio-track">
              <div className="track-label">Audio</div>
              <div className="track-content">
                <div className="clip audio-clip">Audio Track</div>
              </div>
            </div>
            <div 
              className="playhead" 
              style={{ left: `${(currentTime / duration) * 100}%` }}
            ></div>
          </div>
        </div>
      </div>

      {/* Right Panel - Effects & Settings */}
      <div className="editor-panel editor-right">
        <div className="panel-section">
          <h3 className="panel-title">Effects</h3>
          <div className="effects-grid">
            <button 
              className={`effect-btn ${selectedEffect === 'blur' ? 'active' : ''}`}
              onClick={() => handleEffectClick('blur')}
            >
              <span className="effect-icon">🌀</span>
              <span>Blur</span>
            </button>
            <button 
              className={`effect-btn ${selectedEffect === 'color' ? 'active' : ''}`}
              onClick={() => handleEffectClick('color')}
            >
              <span className="effect-icon">🎨</span>
              <span>Color</span>
            </button>
            <button 
              className={`effect-btn ${selectedEffect === 'crop' ? 'active' : ''}`}
              onClick={() => handleEffectClick('crop')}
            >
              <span className="effect-icon">✂</span>
              <span>Crop</span>
            </button>
            <button 
              className={`effect-btn ${selectedEffect === 'vignette' ? 'active' : ''}`}
              onClick={() => handleEffectClick('vignette')}
            >
              <span className="effect-icon">⭕</span>
              <span>Vignette</span>
            </button>
          </div>
          
          {/* Effect-specific controls */}
          {selectedEffect === 'blur' && (
            <div className="effect-controls">
              <div className="property-item">
                <label>Blur Amount</label>
                <input
                  type="range"
                  min={0}
                  max={20}
                  step={1}
                  value={blurAmount}
                  onChange={(e) => setBlurAmount(Number(e.target.value))}
                  className="property-slider"
                />
                <span className="property-value">{blurAmount}px</span>
              </div>
            </div>
          )}
          
          {selectedEffect === 'vignette' && (
            <div className="effect-controls">
              <div className="property-item">
                <label>Vignette Amount</label>
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.1}
                  value={vignetteAmount}
                  onChange={(e) => setVignetteAmount(Number(e.target.value))}
                  className="property-slider"
                />
                <span className="property-value">{Math.round(vignetteAmount * 100)}%</span>
              </div>
            </div>
          )}
          
          {selectedEffect === 'crop' && (
            <div className="effect-controls">
              <div className="property-item">
                <label>Crop X</label>
                <input
                  type="range"
                  min={0}
                  max={50}
                  step={1}
                  value={cropSettings.x}
                  onChange={(e) => setCropSettings(prev => ({ ...prev, x: Number(e.target.value) }))}
                  className="property-slider"
                />
                <span className="property-value">{cropSettings.x}%</span>
              </div>
              <div className="property-item">
                <label>Crop Y</label>
                <input
                  type="range"
                  min={0}
                  max={50}
                  step={1}
                  value={cropSettings.y}
                  onChange={(e) => setCropSettings(prev => ({ ...prev, y: Number(e.target.value) }))}
                  className="property-slider"
                />
                <span className="property-value">{cropSettings.y}%</span>
              </div>
            </div>
          )}
        </div>

        <div className="panel-section">
          <h3 className="panel-title">Color Correction</h3>
          <div className="color-controls">
            <div className="color-item">
              <label>Brightness</label>
              <input
                type="range"
                min={-100}
                max={100}
                value={brightness}
                onChange={(e) => setBrightness(Number(e.target.value))}
                className="color-slider"
              />
              <span className="color-value">{brightness}</span>
            </div>
            <div className="color-item">
              <label>Contrast</label>
              <input
                type="range"
                min={-100}
                max={100}
                value={contrast}
                onChange={(e) => setContrast(Number(e.target.value))}
                className="color-slider"
              />
              <span className="color-value">{contrast}</span>
            </div>
            <div className="color-item">
              <label>Saturation</label>
              <input
                type="range"
                min={-100}
                max={100}
                value={saturation}
                onChange={(e) => setSaturation(Number(e.target.value))}
                className="color-slider"
              />
              <span className="color-value">{saturation}</span>
            </div>
            <div className="color-item">
              <label>Hue</label>
              <input
                type="range"
                min={-180}
                max={180}
                value={hue}
                onChange={(e) => setHue(Number(e.target.value))}
                className="color-slider"
              />
              <span className="color-value">{hue}°</span>
            </div>
          </div>
        </div>

        <div className="panel-section">
          <h3 className="panel-title">Export Settings</h3>
          <div className="export-controls">
            <div className="export-item">
              <label>Quality</label>
              <select className="export-select">
                <option>1080p (High)</option>
                <option>720p (Medium)</option>
                <option>480p (Low)</option>
              </select>
            </div>
            <div className="export-item">
              <label>Format</label>
              <select className="export-select">
                <option>MP4</option>
                <option>MOV</option>
                <option>AVI</option>
              </select>
            </div>
            <div className="export-item">
              <label>Voice Change 🔊</label>
              <select 
                className="export-select"
                value={voiceChange}
                onChange={(e) => setVoiceChange(e.target.value)}
              >
                <option value="none">None</option>
                <option value="pitch-up">Pitch Up</option>
                <option value="pitch-down">Pitch Down</option>
                <option value="robot">Robot</option>
                <option value="echo">Echo</option>
                <option value="reverb">Reverb</option>
              </select>
            </div>
          </div>
        </div>

        <div className="panel-section">
          <h3 className="panel-title">Advanced</h3>
          <div className="advanced-controls">
            <div className="advanced-item">
              <label>Model Type</label>
              <select 
                value={modelType} 
                onChange={(e) => setModelType(e.target.value as any)}
                className="advanced-select"
              >
                <option value="general">General</option>
                <option value="landscape">Landscape</option>
              </select>
            </div>
            <div className="advanced-item">
              <label>Supersample</label>
              <select 
                value={supersample} 
                onChange={(e) => setSupersample(Number(e.target.value))}
                className="advanced-select"
              >
                <option value={1}>1x</option>
                <option value={2}>2x</option>
              </select>
            </div>
            <div className="advanced-item">
              <label>FPS Limit</label>
              <input
                type="number"
                min={10}
                max={60}
                value={fps}
                onChange={(e) => setFps(Number(e.target.value))}
                className="advanced-input"
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default VideoEditorDashboard;
