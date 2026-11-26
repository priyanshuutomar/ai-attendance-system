/**
 * CameraCapture Component
 * Real-time camera viewfinder with canvas snapshot, front/rear camera toggle,
 * and local file upload fallback.
 */

'use client';

import React, { useRef, useState, useEffect } from 'react';
import { Camera, RefreshCw, Upload, Check, X, AlertCircle } from 'lucide-react';

interface CameraCaptureProps {
  onCapture: (imageBase64: string) => void;
  className?: string;
}

export default function CameraCapture({ onCapture }: CameraCaptureProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [stream, setStream] = useState<MediaStream | null>(null);
  const [facingMode, setFacingMode] = useState<'environment' | 'user'>('environment');
  const [capturedImage, setCapturedImage] = useState<string | null>(null);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [isCameraActive, setIsCameraActive] = useState(false);

  // Start camera
  const startCamera = async () => {
    setCameraError(null);
    try {
      if (stream) {
        stream.getTracks().forEach((track) => track.stop());
      }

      const mediaStream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: facingMode,
          width: { ideal: 1280 },
          height: { ideal: 720 },
        },
        audio: false,
      });

      setStream(mediaStream);
      if (videoRef.current) {
        videoRef.current.srcObject = mediaStream;
      }
      setIsCameraActive(true);
    } catch (err: unknown) {
      console.warn('Camera access denied or unavailable:', err);
      setCameraError('Camera access unavailable or blocked. You can upload a photo instead.');
      setIsCameraActive(false);
    }
  };

  const stopCamera = () => {
    if (stream) {
      stream.getTracks().forEach((track) => track.stop());
      setStream(null);
    }
    setIsCameraActive(false);
  };

  useEffect(() => {
    return () => {
      stopCamera();
    };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // Flip camera
  const toggleFacingMode = () => {
    const nextMode = facingMode === 'environment' ? 'user' : 'environment';
    setFacingMode(nextMode);
    setTimeout(startCamera, 100);
  };

  // Capture snapshot to canvas
  const captureFrame = () => {
    if (!videoRef.current || !canvasRef.current) return;

    const video = videoRef.current;
    const canvas = canvasRef.current;
    canvas.width = video.videoWidth || 640;
    canvas.height = video.videoHeight || 480;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    const dataUrl = canvas.toDataURL('image/jpeg', 0.85);
    setCapturedImage(dataUrl);
    stopCamera();
  };

  // Handle local file upload fallback
  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const dataUrl = event.target?.result as string;
      setCapturedImage(dataUrl);
      stopCamera();
    };
    reader.readAsDataURL(file);
  };

  const confirmCaptured = () => {
    if (capturedImage) {
      onCapture(capturedImage);
    }
  };

  const retake = () => {
    setCapturedImage(null);
    startCamera();
  };

  return (
    <div className="bg-white rounded-3xl border border-slate-200 overflow-hidden shadow-sm">
      {/* Hidden canvas for snapshot rendering */}
      <canvas ref={canvasRef} className="hidden" />
      <input
        type="file"
        ref={fileInputRef}
        onChange={handleFileUpload}
        accept="image/*"
        className="hidden"
      />

      {/* Main Viewport Container */}
      <div className="relative bg-slate-950 aspect-[4/3] md:aspect-[16/9] flex items-center justify-center overflow-hidden">
        {capturedImage ? (
          // Preview of Captured Photo
          <div className="relative w-full h-full">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={capturedImage}
              alt="Classroom preview"
              className="w-full h-full object-cover"
            />
            <div className="absolute top-4 right-4 bg-slate-900/80 backdrop-blur-md text-white text-xs px-3 py-1.5 rounded-full font-bold flex items-center gap-1.5">
              <Check className="w-3.5 h-3.5 text-emerald-400" />
              Photo Ready
            </div>
          </div>
        ) : isCameraActive ? (
          // Live Video Feed
          <div className="relative w-full h-full">
            <video
              ref={videoRef}
              autoPlay
              playsInline
              muted
              className="w-full h-full object-cover"
            />

            {/* Viewfinder Grid Overlay */}
            <div className="absolute inset-0 pointer-events-none grid grid-cols-3 grid-rows-3 border border-white/20">
              <div className="border-r border-b border-white/10" />
              <div className="border-r border-b border-white/10" />
              <div className="border-b border-white/10" />
              <div className="border-r border-b border-white/10" />
              <div className="border-r border-b border-white/10" />
              <div className="border-b border-white/10" />
              <div className="border-r border-white/10" />
              <div className="border-r border-white/10" />
              <div className="border-white/10" />
            </div>

            {/* Viewfinder Target Frame */}
            <div className="absolute inset-8 md:inset-16 border-2 border-dashed border-blue-400/60 rounded-2xl pointer-events-none flex items-start justify-center pt-3">
              <span className="bg-slate-900/70 text-blue-200 text-xs px-3 py-1 rounded-full font-semibold">
                Align Classroom Students Inside Frame
              </span>
            </div>

            {/* Camera Controls inside viewfinder */}
            <div className="absolute bottom-4 left-4 right-4 flex items-center justify-between">
              <button
                type="button"
                onClick={toggleFacingMode}
                className="p-3 bg-slate-900/80 text-white hover:bg-slate-800 rounded-full backdrop-blur-md transition-colors shadow-lg"
                title="Switch Camera (Front/Rear)"
              >
                <RefreshCw className="w-5 h-5" />
              </button>

              <button
                type="button"
                onClick={captureFrame}
                className="w-16 h-16 rounded-full border-4 border-white bg-blue-600 hover:bg-blue-500 flex items-center justify-center shadow-xl active:scale-95 transition-all"
                title="Capture Photograph"
              >
                <Camera className="w-7 h-7 text-white" />
              </button>

              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="p-3 bg-slate-900/80 text-white hover:bg-slate-800 rounded-full backdrop-blur-md transition-colors shadow-lg"
                title="Upload Photo From File"
              >
                <Upload className="w-5 h-5" />
              </button>
            </div>
          </div>
        ) : (
          // Inactive / Fallback Screen
          <div className="text-center p-8 max-w-sm">
            <div className="w-16 h-16 rounded-2xl bg-slate-900 text-slate-400 flex items-center justify-center mx-auto mb-4 border border-slate-800">
              <Camera className="w-8 h-8 text-blue-400" />
            </div>
            <h4 className="text-base font-bold text-white mb-1">
              Classroom Photograph
            </h4>
            <p className="text-xs text-slate-400 mb-6 leading-relaxed">
              Capture a clear group photo of students seated in class for AI identification.
            </p>

            {cameraError && (
              <div className="mb-4 p-3 bg-amber-500/10 border border-amber-500/30 rounded-xl text-amber-300 text-xs flex items-center gap-2 text-left">
                <AlertCircle className="w-4 h-4 flex-shrink-0" />
                <span>{cameraError}</span>
              </div>
            )}

            <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
              <button
                type="button"
                onClick={startCamera}
                className="w-full sm:w-auto px-5 py-2.5 bg-blue-600 hover:bg-blue-500 text-white rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-2 shadow-lg shadow-blue-600/30"
              >
                <Camera className="w-4 h-4" />
                Open Camera
              </button>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="w-full sm:w-auto px-5 py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-xl text-xs font-bold transition-colors flex items-center justify-center gap-2 border border-slate-700"
              >
                <Upload className="w-4 h-4" />
                Upload Photo
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Captured Image Action Bar */}
      {capturedImage && (
        <div className="p-4 bg-slate-50 border-t border-slate-100 flex items-center justify-between">
          <button
            type="button"
            onClick={retake}
            className="px-4 py-2 text-xs font-bold text-slate-600 hover:text-slate-900 hover:bg-slate-200 rounded-xl transition-colors flex items-center gap-1.5"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            Retake Photo
          </button>
          <button
            type="button"
            onClick={confirmCaptured}
            className="px-5 py-2 text-xs font-bold text-white bg-blue-600 hover:bg-blue-700 rounded-xl transition-all shadow-md shadow-blue-600/20 flex items-center gap-1.5 active:scale-95"
          >
            <Check className="w-4 h-4" />
            Analyze With AI
          </button>
        </div>
      )}
    </div>
  );
}
