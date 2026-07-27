import React, { useState, useRef } from 'react';
import { Language } from '../types';
import { translations } from '../locales/i18n';
import { Camera, X, Check, RefreshCw, Eye, Sparkles, AlertCircle } from 'lucide-react';

interface ARCameraAssistantProps {
  isOpen: boolean;
  onClose: () => void;
  language: Language;
  onPhotoCaptured?: (dataUrl: string) => void;
}

export const ARCameraAssistant: React.FC<ARCameraAssistantProps> = ({
  isOpen,
  onClose,
  language,
  onPhotoCaptured
}) => {
  const t = translations[language];

  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const [isCameraActive, setIsCameraActive] = useState(false);
  const [capturedPhoto, setCapturedPhoto] = useState<string | null>(null);
  const [targetType, setTargetType] = useState<'skin' | 'eye' | 'wound'>('skin');

  if (!isOpen) return null;

  const startCamera = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } });
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        setIsCameraActive(true);
      }
    } catch (err) {
      console.error('Camera access error:', err);
      // Fallback simulated photo
      createSimulatedPhoto();
    }
  };

  const takePhoto = () => {
    if (videoRef.current && canvasRef.current) {
      const video = videoRef.current;
      const canvas = canvasRef.current;
      canvas.width = video.videoWidth || 640;
      canvas.height = video.videoHeight || 480;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
        const dataUrl = canvas.toDataURL('image/jpeg');
        setCapturedPhoto(dataUrl);
        stopCamera();
      }
    } else {
      createSimulatedPhoto();
    }
  };

  const createSimulatedPhoto = () => {
    // Generate canvas placeholder image
    const canvas = document.createElement('canvas');
    canvas.width = 400;
    canvas.height = 300;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.fillStyle = '#065f46';
      ctx.fillRect(0, 0, 400, 300);
      ctx.fillStyle = '#ffffff';
      ctx.font = '16px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(`AR Medical Photo Scan (${targetType.toUpperCase()})`, 200, 140);
      ctx.fillText('GraminCare AI Record Attachment', 200, 170);
      setCapturedPhoto(canvas.toDataURL('image/jpeg'));
    }
  };

  const stopCamera = () => {
    if (videoRef.current && videoRef.current.srcObject) {
      const stream = videoRef.current.srcObject as MediaStream;
      stream.getTracks().forEach((track) => track.stop());
    }
    setIsCameraActive(false);
  };

  const handleSave = () => {
    if (capturedPhoto && onPhotoCaptured) {
      onPhotoCaptured(capturedPhoto);
    }
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/80 backdrop-blur-sm p-4">
      <div className="bg-slate-900 text-white rounded-2xl shadow-2xl max-w-lg w-full overflow-hidden border border-slate-800 flex flex-col">
        
        {/* Header */}
        <div className="bg-emerald-950 px-6 py-4 flex items-center justify-between border-b border-emerald-900">
          <div className="flex items-center gap-2">
            <Camera className="w-5 h-5 text-emerald-400" />
            <h3 className="font-bold text-base">{t.arCameraTitle}</h3>
          </div>
          <button
            onClick={() => {
              stopCamera();
              onClose();
            }}
            className="p-1 hover:bg-emerald-900 rounded-lg text-slate-300"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Camera Viewport & Framing Guide */}
        <div className="relative bg-black h-80 flex items-center justify-center overflow-hidden">
          {capturedPhoto ? (
            <img src={capturedPhoto} alt="Captured scan" className="w-full h-full object-cover" />
          ) : (
            <>
              <video
                ref={videoRef}
                autoPlay
                playsInline
                className="w-full h-full object-cover opacity-90"
              />
              <canvas ref={canvasRef} className="hidden" />

              {/* AR Framing Alignment Box */}
              <div className="absolute inset-8 border-2 border-dashed border-emerald-400 rounded-2xl flex flex-col items-center justify-between p-4 pointer-events-none animate-pulse">
                <span className="bg-emerald-900/90 text-emerald-200 text-[11px] font-bold px-3 py-1 rounded-full border border-emerald-600">
                  Align {targetType.toUpperCase()} in Center
                </span>
                <span className="text-[10px] text-emerald-300 bg-slate-900/80 px-2.5 py-0.5 rounded-md">
                  Keep lighting steady • Hold camera still
                </span>
              </div>
            </>
          )}
        </div>

        {/* Target Type Selector */}
        <div className="p-4 bg-slate-900 space-y-4">
          <p className="text-xs text-slate-300 text-center leading-relaxed">{t.arGuideText}</p>

          <div className="flex justify-center gap-2 text-xs">
            {(['skin', 'eye', 'wound'] as const).map((type) => (
              <button
                key={type}
                type="button"
                onClick={() => setTargetType(type)}
                className={`px-3 py-1.5 rounded-xl capitalize font-bold transition ${
                  targetType === type ? 'bg-emerald-500 text-slate-950' : 'bg-slate-800 text-slate-400'
                }`}
              >
                {type}
              </button>
            ))}
          </div>

          {/* Action Buttons */}
          <div className="flex justify-center gap-3 pt-2">
            {!isCameraActive && !capturedPhoto && (
              <button
                onClick={startCamera}
                className="px-6 py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold rounded-xl shadow flex items-center gap-2"
              >
                <Camera className="w-4 h-4" />
                <span>Start Camera</span>
              </button>
            )}

            {isCameraActive && !capturedPhoto && (
              <button
                onClick={takePhoto}
                className="px-6 py-2.5 bg-emerald-400 hover:bg-emerald-300 text-emerald-950 text-xs font-extrabold rounded-xl shadow flex items-center gap-2"
              >
                <Camera className="w-4 h-4" />
                <span>{t.capturePhoto}</span>
              </button>
            )}

            {capturedPhoto && (
              <>
                <button
                  onClick={() => {
                    setCapturedPhoto(null);
                    startCamera();
                  }}
                  className="px-4 py-2 bg-slate-800 text-slate-300 text-xs font-semibold rounded-xl hover:bg-slate-700 flex items-center gap-1.5"
                >
                  <RefreshCw className="w-4 h-4" />
                  <span>{t.retakePhoto}</span>
                </button>

                <button
                  onClick={handleSave}
                  className="px-5 py-2 bg-emerald-500 text-slate-950 text-xs font-bold rounded-xl hover:bg-emerald-400 flex items-center gap-1.5 shadow"
                >
                  <Check className="w-4 h-4" />
                  <span>{t.attachToHistory}</span>
                </button>
              </>
            )}
          </div>
        </div>

      </div>
    </div>
  );
};
