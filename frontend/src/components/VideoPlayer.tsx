import React, { forwardRef, useEffect } from 'react';

interface VideoPlayerProps {
  src: string;
  onLoadedMetadata?: () => void;
  useWebcam?: boolean;
}

const VideoPlayer = forwardRef<HTMLVideoElement, VideoPlayerProps>(
  ({ src, onLoadedMetadata, useWebcam = false }, ref) => {
    useEffect(() => {
      const video = (ref as React.MutableRefObject<HTMLVideoElement | null>).current;
      let stream: MediaStream | null = null;
      let mounted = true;
      const setup = async () => {
        if (!video) return;
        if (!useWebcam) return;
        try {
          stream = await navigator.mediaDevices.getUserMedia({ video: { width: 1280, height: 720 }, audio: false });
          if (!mounted) return;
          video.srcObject = stream;
          video.muted = true;
          await video.play().catch((err) => {
            console.warn('Video autoplay/play failed:', err);
          });
        } catch (_) {
          // ignore
        }
      };
      setup();
      return () => {
        mounted = false;
        if (stream) {
          stream.getTracks().forEach((t) => t.stop());
          stream = null;
        }
        if (video && video.srcObject) {
          video.srcObject = null;
        }
      };
    }, [ref, useWebcam]);

    return (
      <video
        ref={ref}
        src={useWebcam ? undefined : src}
        className="video-player"
        controls={!useWebcam}
        playsInline
        muted={useWebcam}
        onLoadedMetadata={onLoadedMetadata}
        crossOrigin="anonymous"
      />
    );
  }
);

VideoPlayer.displayName = 'VideoPlayer';

export default VideoPlayer; 