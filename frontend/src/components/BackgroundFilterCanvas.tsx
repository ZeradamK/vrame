import * as bodySegmentation from '@tensorflow-models/body-segmentation';
import React, { useEffect, useRef } from 'react';
import { safeAsync } from '../utils/errorHandler';

type FilterKind = 'none' | 'grayscale' | 'sepia' | 'blur' | 'saturate';

interface BackgroundFilterCanvasProps {
  videoRef: React.RefObject<HTMLVideoElement>;
  filter: FilterKind;
  filterIntensity?: number; // 0..1 where applicable
  running: boolean;
  featherPx?: number; // edge blur in pixels
  temporalSmoothing?: number; // 0..1 EMA smoothing of masks
  fps?: number; // cap FPS
  supersample?: number; // 1,2
  modelType?: 'general' | 'landscape';
  target?: 'background' | 'person';
  motionBlur?: boolean;
  motionBlurAmount?: number; // 0..1 strength
  maskEnabled?: boolean; // allow disabling segmentation
  layerPerson?: boolean; // apply effect to person layer
  layerBackground?: boolean; // apply effect to background layer
  // Color correction
  brightness?: number; // -100 to 100
  contrast?: number; // -100 to 100
  saturation?: number; // -100 to 100
  hue?: number; // -180 to 180
  // Effects
  selectedEffect?: string;
  blurAmount?: number; // 0 to 20
  vignetteAmount?: number; // 0 to 1
  cropSettings?: { x: number; y: number; width: number; height: number };
}

// Pin to a stable Mediapipe Selfie Segmentation version to avoid WASM runtime regressions
const solutionPath = 'https://cdn.jsdelivr.net/npm/@mediapipe/selfie_segmentation@0.1.1675469240';

const BackgroundFilterCanvas: React.FC<BackgroundFilterCanvasProps> = ({
  videoRef,
  filter,
  filterIntensity = 1,
  running,
  featherPx = 6,
  temporalSmoothing = 0.6,
  fps = 30,
  supersample = 1,
  modelType = 'general',
  target = 'background',
  motionBlur = false,
  motionBlurAmount = 0.4,
  maskEnabled = true,
  layerPerson = true,
  layerBackground = true,
  // Color correction
  brightness = 0,
  contrast = 0,
  saturation = 0,
  hue = 0,
  // Effects
  selectedEffect = 'none',
  blurAmount = 0,
  vignetteAmount = 0,
  cropSettings = { x: 0, y: 0, width: 100, height: 100 }, // eslint-disable-line @typescript-eslint/no-unused-vars
}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const tempCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const segmenterRef = useRef<bodySegmentation.BodySegmenter | null>(null);
  const rafRef = useRef<number | null>(null);
  const lastTimeRef = useRef<number>(0);
  const emaMaskRef = useRef<ImageData | null>(null);
  const lastFrameCanvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    let mounted = true;

    const init = async () => {
      if (!videoRef.current || !canvasRef.current) return;

      // Create canvases sized to the video
      const video = videoRef.current;
      const canvas = canvasRef.current;
      if (!tempCanvasRef.current) tempCanvasRef.current = document.createElement('canvas');
      const tempCanvas = tempCanvasRef.current;
      
      const ctx = canvas.getContext('2d');
      const tempCtx = tempCanvas.getContext('2d');
      if (!ctx || !tempCtx) {
        console.warn('Failed to get canvas contexts');
        return;
      }

      // Wait for metadata to ensure dimensions
      if (video.readyState < 1) {
        await new Promise<void>((resolve) => {
          const onLoaded = () => {
            resolve();
            video.removeEventListener('loadedmetadata', onLoaded);
          };
          video.addEventListener('loadedmetadata', onLoaded);
        });
      }

      canvas.width = video.videoWidth || 1280;
      canvas.height = video.videoHeight || 720;
      tempCanvas.width = canvas.width;
      tempCanvas.height = canvas.height;
      if (!lastFrameCanvasRef.current) lastFrameCanvasRef.current = document.createElement('canvas');
      lastFrameCanvasRef.current.width = canvas.width;
      lastFrameCanvasRef.current.height = canvas.height;

      if (!segmenterRef.current) {
        await safeAsync(async () => {
          const model = bodySegmentation.SupportedModels.MediaPipeSelfieSegmentation;
          const segmenterConfig: bodySegmentation.MediaPipeSelfieSegmentationMediaPipeModelConfig = {
            runtime: 'mediapipe',
            solutionPath,
            modelType,
          };
          
          console.log('Initializing MediaPipe segmenter...');
          const segmenter = await bodySegmentation.createSegmenter(model, segmenterConfig);
          
          if (!mounted) {
            segmenter.dispose();
            return;
          }
          
          segmenterRef.current = segmenter;
          console.log('MediaPipe segmenter initialized successfully');
        }, undefined, 'Failed to initialize segmenter');
      }

      const render = async () => {
        if (!mounted) {
          return;
        }

        if (!running) {
          rafRef.current = requestAnimationFrame(render);
          return;
        }

        // FPS cap
        const now = performance.now();
        const minDelta = 1000 / Math.max(1, fps);
        if (now - lastTimeRef.current < minDelta) {
          rafRef.current = requestAnimationFrame(render);
          return;
        }
        lastTimeRef.current = now;

        // Clear canvas first
        ctx.clearRect(0, 0, canvas.width, canvas.height);

        // Prepare temp canvas with either filtered or unfiltered frame depending on target
        tempCtx.clearRect(0, 0, tempCanvas.width, tempCanvas.height);
        if (target === 'background') {
          // temp holds the person in color (unfiltered)
          tempCtx.filter = 'none';
          tempCtx.drawImage(video, 0, 0, tempCanvas.width, tempCanvas.height);
        } else {
          // temp holds the filtered person
          const personFilter = getCanvasFilter(filter, filterIntensity);
          tempCtx.filter = layerPerson ? personFilter : 'none';
          tempCtx.drawImage(video, 0, 0, tempCanvas.width, tempCanvas.height);
          tempCtx.filter = 'none';
        }

        await safeAsync(async () => {
          // Skip segmentation if segmenter failed to initialize or isn't ready, or mask disabled
          if (!maskEnabled || !segmenterRef.current || typeof segmenterRef.current.segmentPeople !== 'function') {
            // Apply filter to entire frame if no segmentation available
            if (filter !== 'none') {
              const filterStr = getCanvasFilter(filter, filterIntensity);
              ctx.filter = filterStr;
              ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
              ctx.filter = 'none';
            }
            return;
          }
          
          const people = await segmenterRef.current.segmentPeople(video);
          const fg = { r: 0, g: 0, b: 0, a: 0 };
          const bg = { r: 0, g: 0, b: 0, a: 255 };
          let maskImageData = await bodySegmentation.toBinaryMask(people, fg, bg);

          // Feather edges via canvas blur
          if (featherPx > 0) {
            const blurCanvas = document.createElement('canvas');
            blurCanvas.width = tempCanvas.width;
            blurCanvas.height = tempCanvas.height;
            const blurCtx = blurCanvas.getContext('2d');
            if (blurCtx) {
              blurCtx.putImageData(maskImageData, 0, 0);
              blurCtx.filter = `blur(${featherPx}px)`;
              const blurred = document.createElement('canvas');
              blurred.width = blurCanvas.width;
              blurred.height = blurCanvas.height;
              const blurredCtx = blurred.getContext('2d');
              if (blurredCtx) {
                blurredCtx.drawImage(blurCanvas, 0, 0);
                maskImageData = blurredCtx.getImageData(0, 0, blurred.width, blurred.height);
              }
            }
          }

          // Morphological cleanup to improve isolation (close small gaps, reduce leaks)
          maskImageData = morphologicalCleanup(maskImageData, 1, 2);

          // Temporal smoothing (EMA on alpha channel)
          if (emaMaskRef.current && temporalSmoothing > 0) {
            const prev = emaMaskRef.current.data;
            const curr = maskImageData.data;
            const alpha = temporalSmoothing;
            for (let i = 0; i < curr.length; i += 4) {
              const aPrev = prev[i + 3];
              const aCurr = curr[i + 3];
              curr[i + 3] = aPrev * alpha + aCurr * (1 - alpha);
            }
          }
          emaMaskRef.current = maskImageData;

          // Render mask to an offscreen canvas (with optional supersampling)
          const scale = Math.max(1, Math.min(2, supersample));
          const maskCanvas = document.createElement('canvas');
          maskCanvas.width = tempCanvas.width * scale;
          maskCanvas.height = tempCanvas.height * scale;
          const maskCtx = maskCanvas.getContext('2d');
          if (maskCtx) {
            if (scale > 1) {
              const base = document.createElement('canvas');
              base.width = tempCanvas.width;
              base.height = tempCanvas.height;
              const baseCtx = base.getContext('2d');
              baseCtx?.putImageData(maskImageData, 0, 0);
              maskCtx.imageSmoothingEnabled = true;
              maskCtx.imageSmoothingQuality = 'high';
              maskCtx.drawImage(base, 0, 0, base.width, base.height, 0, 0, maskCanvas.width, maskCanvas.height);
            } else {
              maskCtx.putImageData(maskImageData, 0, 0);
            }
          }

          // Apply mask to keep only person on temp canvas
          tempCtx.save();
          tempCtx.globalCompositeOperation = 'destination-in';
          tempCtx.drawImage(maskCanvas, 0, 0, maskCanvas.width, maskCanvas.height, 0, 0, tempCanvas.width, tempCanvas.height);
          tempCtx.restore();

          if (target === 'background') {
            // Draw filtered background first
            const backgroundFilter = getCanvasFilter(filter, filterIntensity);
            ctx.filter = layerBackground ? backgroundFilter : 'none';
            
            // Apply color correction and effects to background
            if (layerBackground) {
              applyColorCorrection(ctx, brightness, contrast, saturation, hue);
              applyEffects(ctx, selectedEffect, blurAmount);
            }
            
            ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
            ctx.filter = 'none';
            
            // Apply vignette if selected
            if (selectedEffect === 'vignette') {
              applyVignette(ctx, canvas.width, canvas.height, vignetteAmount);
            }
            
            // Overlay person (unfiltered) on top
            ctx.globalCompositeOperation = 'source-over';
            ctx.drawImage(tempCanvas, 0, 0);
          } else {
            // Draw unfiltered background first
            ctx.filter = 'none';
            ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
            
            // Apply effects to person layer
            if (layerPerson) {
              applyColorCorrection(ctx, brightness, contrast, saturation, hue);
              applyEffects(ctx, selectedEffect, blurAmount);
            }
            
            // Overlay filtered person on top
            ctx.globalCompositeOperation = 'source-over';
            ctx.drawImage(tempCanvas, 0, 0);
            
            // Apply vignette if selected
            if (selectedEffect === 'vignette') {
              applyVignette(ctx, canvas.width, canvas.height, vignetteAmount);
            }
          }
        }, undefined, 'Segmentation failed for frame');

        // Motion blur accumulation: overlay masked last frame over current
        if (motionBlur && lastFrameCanvasRef.current) {
          const alpha = Math.max(0, Math.min(1, motionBlurAmount));

          // Build masked previous frame according to target
          const mbCanvas = document.createElement('canvas');
          mbCanvas.width = canvas.width;
          mbCanvas.height = canvas.height;
          const mbCtx = mbCanvas.getContext('2d');
          if (mbCtx) {
            // Draw previous frame
            mbCtx.drawImage(lastFrameCanvasRef.current, 0, 0);

            // Prepare mask canvas for the chosen target
            const maskCanvasTarget = document.createElement('canvas');
            maskCanvasTarget.width = canvas.width;
            maskCanvasTarget.height = canvas.height;
            const mctx = maskCanvasTarget.getContext('2d');
            if (mctx && emaMaskRef.current) {
              // Render current person mask image data
              mctx.putImageData(emaMaskRef.current, 0, 0);
              if (target === 'person') {
                // Keep only person from prev frame
                mbCtx.globalCompositeOperation = 'destination-in';
                mbCtx.drawImage(maskCanvasTarget, 0, 0);
                mbCtx.globalCompositeOperation = 'source-over';
              } else {
                // Keep only background: invert mask via destination-out
                const inv = document.createElement('canvas');
                inv.width = canvas.width;
                inv.height = canvas.height;
                const invCtx = inv.getContext('2d');
                if (invCtx) {
                  invCtx.fillStyle = '#ffffff';
                  invCtx.fillRect(0, 0, inv.width, inv.height);
                  invCtx.globalCompositeOperation = 'destination-out';
                  invCtx.drawImage(maskCanvasTarget, 0, 0);
                  invCtx.globalCompositeOperation = 'source-over';

                  mbCtx.globalCompositeOperation = 'destination-in';
                  mbCtx.drawImage(inv, 0, 0);
                  mbCtx.globalCompositeOperation = 'source-over';
                }
              }

              // Overlay with alpha onto current frame
              ctx.save();
              ctx.globalAlpha = alpha;
              ctx.drawImage(mbCanvas, 0, 0);
              ctx.restore();
            }
          }
        }

        // Store current composed frame as last frame
        if (lastFrameCanvasRef.current) {
          const lctx = lastFrameCanvasRef.current.getContext('2d');
          lctx?.drawImage(canvas, 0, 0);
        }

        rafRef.current = requestAnimationFrame(render);
      };

      rafRef.current = requestAnimationFrame(render);
    };

    init();

    return () => {
      mounted = false;
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      // keep segmenter alive across toggles; dispose on unmount only
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [videoRef, running, filter, filterIntensity, featherPx, temporalSmoothing, fps, supersample, modelType, target, motionBlur, motionBlurAmount]);

  // Dispose segmenter on unmount only
  useEffect(() => {
    return () => {
      if (segmenterRef.current) {
        try {
          segmenterRef.current.dispose?.();
        } catch (error) {
          console.warn('Error disposing segmenter:', error);
        }
        segmenterRef.current = null;
      }
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      className="detection-overlay"
      aria-label="background-filter-output"
    />
  );
};

function applyColorCorrection(ctx: CanvasRenderingContext2D, brightness: number, contrast: number, saturation: number, hue: number) {
  if (brightness === 0 && contrast === 0 && saturation === 0 && hue === 0) return;
  
  const filters = [];
  
  if (brightness !== 0) {
    filters.push(`brightness(${(100 + brightness) / 100})`);
  }
  
  if (contrast !== 0) {
    filters.push(`contrast(${(100 + contrast) / 100})`);
  }
  
  if (saturation !== 0) {
    filters.push(`saturate(${(100 + saturation) / 100})`);
  }
  
  if (hue !== 0) {
    filters.push(`hue-rotate(${hue}deg)`);
  }
  
  ctx.filter = filters.join(' ');
}

function applyEffects(ctx: CanvasRenderingContext2D, selectedEffect: string, blurAmount: number) {
  const filters = [];
  
  if (selectedEffect === 'blur' && blurAmount > 0) {
    filters.push(`blur(${blurAmount}px)`);
  }
  
  if (filters.length > 0) {
    ctx.filter = filters.join(' ');
  }
}

function applyVignette(ctx: CanvasRenderingContext2D, width: number, height: number, amount: number) {
  if (amount <= 0) return;
  
  const centerX = width / 2;
  const centerY = height / 2;
  const maxRadius = Math.sqrt(centerX * centerX + centerY * centerY);
  
  const gradient = ctx.createRadialGradient(centerX, centerY, 0, centerX, centerY, maxRadius);
  gradient.addColorStop(0, `rgba(0, 0, 0, 0)`);
  gradient.addColorStop(0.7, `rgba(0, 0, 0, 0)`);
  gradient.addColorStop(1, `rgba(0, 0, 0, ${amount})`);
  
  ctx.save();
  ctx.globalCompositeOperation = 'multiply';
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, width, height);
  ctx.restore();
}

// Available for future crop implementation
// eslint-disable-next-line @typescript-eslint/no-unused-vars
function applyCrop(ctx: CanvasRenderingContext2D, width: number, height: number, cropSettings: { x: number; y: number; width: number; height: number }) {
  if (cropSettings.x === 0 && cropSettings.y === 0 && cropSettings.width === 100 && cropSettings.height === 100) return;
  
  const cropX = (cropSettings.x / 100) * width;
  const cropY = (cropSettings.y / 100) * height;
  const cropWidth = ((100 - cropSettings.x * 2) / 100) * width;
  const cropHeight = ((100 - cropSettings.y * 2) / 100) * height;
  
  ctx.save();
  ctx.beginPath();
  ctx.rect(cropX, cropY, cropWidth, cropHeight);
  ctx.clip();
}

function getCanvasFilter(kind: FilterKind, intensity: number): string {
  const pct = Math.max(0, Math.min(1, intensity));
  switch (kind) {
    case 'grayscale':
      return `grayscale(${Math.round(pct * 100)}%)`;
    case 'sepia':
      return `sepia(${Math.round(pct * 100)}%)`;
    case 'blur':
      // blur takes pixels; scale 0..1 to 0..8px
      return `blur(${(pct * 8).toFixed(1)}px)`;
    case 'saturate':
      // saturate multiplier; 1 is normal, below 1 desaturates
      return `saturate(${(1 - pct * 0.8).toFixed(2)})`;
    case 'none':
    default:
      return 'none';
  }
}

export default BackgroundFilterCanvas;



// Simple morphological closing then opening on alpha channel
function morphologicalCleanup(imageData: ImageData, closeRadius: number, openRadius: number): ImageData {
  const { width, height, data } = imageData;
  const alphaOnly = new Uint8ClampedArray(width * height);
  for (let i = 0, p = 0; i < data.length; i += 4, p += 1) {
    alphaOnly[p] = data[i + 3];
  }

  const dilate = (src: Uint8ClampedArray, r: number) => {
    const dst = new Uint8ClampedArray(src.length);
    const rr = Math.max(1, r);
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        let maxA = 0;
        for (let dy = -rr; dy <= rr; dy++) {
          const yy = y + dy;
          if (yy < 0 || yy >= height) continue;
          for (let dx = -rr; dx <= rr; dx++) {
            const xx = x + dx;
            if (xx < 0 || xx >= width) continue;
            const a = src[yy * width + xx];
            if (a > maxA) maxA = a;
          }
        }
        dst[y * width + x] = maxA;
      }
    }
    return dst;
  };

  const erode = (src: Uint8ClampedArray, r: number) => {
    const dst = new Uint8ClampedArray(src.length);
    const rr = Math.max(1, r);
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        let minA = 255;
        for (let dy = -rr; dy <= rr; dy++) {
          const yy = y + dy;
          if (yy < 0 || yy >= height) continue;
          for (let dx = -rr; dx <= rr; dx++) {
            const xx = x + dx;
            if (xx < 0 || xx >= width) continue;
            const a = src[yy * width + xx];
            if (a < minA) minA = a;
          }
        }
        dst[y * width + x] = minA;
      }
    }
    return dst;
  };

  // closing: dilate then erode
  let work = dilate(alphaOnly, closeRadius);
  work = erode(work, closeRadius);
  // opening: erode then dilate
  work = erode(work, openRadius);
  work = dilate(work, openRadius);

  const out = new ImageData(width, height);
  for (let i = 0, p = 0; p < work.length; i += 4, p += 1) {
    out.data[i] = 0;
    out.data[i + 1] = 0;
    out.data[i + 2] = 0;
    out.data[i + 3] = work[p];
  }
  return out;
}