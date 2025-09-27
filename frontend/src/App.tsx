import React from 'react';
import VideoEditorDashboard from './components/VideoEditorDashboard';
import './editor.css';

export interface FaceDetection {
  id: string;
  x: number;
  y: number;
  width: number;
  height: number;
  confidence: number;
  label?: string;
}

const App: React.FC = () => {
  return <VideoEditorDashboard />;
};

export default App;