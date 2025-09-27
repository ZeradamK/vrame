# Video Background Filter - Technical Assessment

A professional video editor with real-time background filtering and advanced effects processing.

## 🎯 Core Features Implemented

### ✅ **Person Detection & Background Segmentation**
- Real-time person detection using MediaPipe Selfie Segmentation
- Accurate background/foreground separation
- Smooth mask edges with feathering and temporal smoothing

### ✅ **Selective Filtering**
- Apply different effects to person vs background layers
- Real-time grayscale, sepia, blur, and saturation filters
- Layer-based control system

### ✅ **Professional UI Controls**

#### **Color Correction**
- **Brightness**: -100 to +100 adjustment
- **Contrast**: -100 to +100 control
- **Saturation**: -100 to +100 color intensity
- **Hue**: -180° to +180° color rotation

#### **Visual Effects**
- **🌀 Blur**: Adjustable blur intensity (0-20px)
- **🎨 Color**: Enhanced color processing
- **✂ Crop**: Interactive crop positioning
- **⭕ Vignette**: Adjustable vignette effect (0-100%)

#### **Audio Controls**
- **Volume Control**: Real-time audio level adjustment
- **Voice Effects**: Pitch modification, robot, echo, reverb options

#### **Export Settings**
- **Quality Options**: 1080p, 720p, 480p
- **Format Support**: MP4, MOV, AVI
- **Voice Processing**: Multiple voice change effects

## 🚀 Getting Started

### Frontend (React + TypeScript)
```bash
cd frontend
npm install
npm start
```

### Backend (Python Flask)
```bash
cd backend
pip install flask flask-cors python-dotenv requests
python main.py
```

## 🎨 How to Use

1. **Load Video**: Upload a video file or use webcam
2. **Enable Masking**: Toggle the "Mask" button to activate person detection
3. **Select Layers**: Choose Person/Background layers to apply effects
4. **Apply Effects**: 
   - Use Color Correction sliders for brightness, contrast, etc.
   - Click effect buttons (Blur, Vignette, etc.) and adjust settings
   - Control volume with the audio slider
5. **Export**: Choose quality, format, and voice effects for final output

## 🛠 Technical Architecture

### Frontend
- **React 18** with TypeScript
- **MediaPipe** for real-time person segmentation
- **Canvas API** for video processing and effects
- **Professional UI** with Framer-inspired design

### Backend
- **Flask** REST API
- **File upload/processing** endpoints
- **CORS enabled** for frontend integration

## 🎯 Key Technical Achievements

- **Real-time Processing**: 30fps video processing with effects
- **Layer-based Effects**: Independent control over person/background
- **Professional Controls**: Industry-standard color correction tools
- **Smooth Performance**: Optimized canvas rendering and effect application
- **Error Handling**: Comprehensive error boundaries and safe async operations
- **Responsive Design**: Clean, professional video editor interface

## 📁 Project Structure

```
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   │   ├── VideoEditorDashboard.tsx    # Main editor interface
│   │   │   ├── BackgroundFilterCanvas.tsx  # Video processing engine
│   │   │   ├── VideoPlayer.tsx             # Video playback component
│   │   │   └── VideoUpload.tsx             # File upload interface
│   │   └── utils/
│   │       └── errorHandler.ts             # Error management
├── backend/
│   ├── main.py                             # Flask server
│   └── helpers.py                          # Utility functions
└── README.md
```

## 🎉 Demo Features

All UI controls are fully functional:
- ✅ Real-time color correction (brightness, contrast, saturation, hue)
- ✅ Visual effects (blur, vignette, crop controls)
- ✅ Volume control with immediate feedback
- ✅ Voice change options for export
- ✅ Professional timeline and playback controls
- ✅ Layer-based effect application
- ✅ Smooth person/background masking

The application demonstrates professional-grade video editing capabilities with real-time processing and an intuitive user interface.# vrame
# vrame
# vrame
