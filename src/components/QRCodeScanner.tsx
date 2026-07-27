import React, { useState, useEffect, useRef } from 'react';
import jsQR from 'jsqr';
import { Camera, RefreshCw, X, CheckCircle2, AlertCircle, Upload, ShieldCheck } from 'lucide-react';
import { api } from '../services/api';
import { Patient } from '../types';

export interface QRCodeScannerProps {
  isOpen?: boolean;
  onClose?: () => void;
  onScanSuccess?: (patientId: string, patient?: Patient) => void;
  onPatientScanned?: (patientId: string, patient?: Patient) => void;
  onSelectPatientDetail?: (patient: Patient) => void;
  roleTitle?: string;
  className?: string;
}

export const QRCodeScanner: React.FC<QRCodeScannerProps> = ({
  isOpen = true,
  onClose,
  onScanSuccess,
  onPatientScanned,
  onSelectPatientDetail,
  roleTitle = 'Healthcare Worker',
  className = ''
}) => {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const animationFrameRef = useRef<number | null>(null);

  const [facingMode, setFacingMode] = useState<'environment' | 'user'>('environment');
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [isCameraActive, setIsCameraActive] = useState(false);
  const [scannedResult, setScannedResult] = useState<string | null>(null);
  const [isValidating, setIsValidating] = useState(false);
  const [validatedPatient, setValidatedPatient] = useState<Patient | null>(null);
  const [validationError, setValidationError] = useState<string | null>(null);

  // Quick audio confirmation feedback on scan detection
  const playScanBeep = () => {
    try {
      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = new AudioCtx();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(880, ctx.currentTime);
      gain.gain.setValueAtTime(0.15, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.15);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.15);
    } catch (e) {
      // Audio autoplay policy catch
    }
  };

  useEffect(() => {
    if (!isOpen) {
      stopCamera();
      return;
    }

    startCamera();

    return () => {
      stopCamera();
    };
  }, [isOpen, facingMode]);

  const startCamera = async () => {
    setCameraError(null);
    setScannedResult(null);
    setValidatedPatient(null);
    setValidationError(null);

    try {
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        throw new Error('Camera access is not supported on this browser/device.');
      }

      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: facingMode,
          width: { ideal: 1280 },
          height: { ideal: 720 }
        }
      });

      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        videoRef.current.setAttribute('playsinline', 'true');
        await videoRef.current.play();
        setIsCameraActive(true);
        requestAnimationFrame(tickScanFrame);
      }
    } catch (err: any) {
      console.warn('Camera stream error:', err);
      setIsCameraActive(false);
      if (err.name === 'NotAllowedError' || err.name === 'PermissionDeniedError') {
        setCameraError('Camera permission was denied. Please allow camera access in your browser or select a test preset.');
      } else if (err.name === 'NotFoundError' || err.name === 'DevicesNotFoundError') {
        setCameraError('No active camera device found. You can test scanning using sample resident IDs below or upload a QR image.');
      } else {
        setCameraError(err.message || 'Unable to start camera video feed.');
      }
    }
  };

  const stopCamera = () => {
    if (animationFrameRef.current) {
      cancelAnimationFrame(animationFrameRef.current);
      animationFrameRef.current = null;
    }

    if (videoRef.current && videoRef.current.srcObject) {
      const stream = videoRef.current.srcObject as MediaStream;
      stream.getTracks().forEach((track) => track.stop());
      videoRef.current.srcObject = null;
    }
    setIsCameraActive(false);
  };

  const tickScanFrame = () => {
    if (!videoRef.current || videoRef.current.readyState !== videoRef.current.HAVE_ENOUGH_DATA) {
      animationFrameRef.current = requestAnimationFrame(tickScanFrame);
      return;
    }

    const video = videoRef.current;
    let canvas = canvasRef.current;

    if (!canvas) {
      canvas = document.createElement('canvas');
      canvasRef.current = canvas;
    }

    const ctx = canvas.getContext('2d');
    if (ctx) {
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;
      ctx.drawImage(video, 0, 0, canvas.width, canvas.height);

      const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
      const code = jsQR(imageData.data, imageData.width, imageData.height, {
        inversionAttempts: 'dontInvert'
      });

      if (code && code.data) {
        handleCodeDetected(code.data);
        return;
      }
    }

    animationFrameRef.current = requestAnimationFrame(tickScanFrame);
  };

  const handleCodeDetected = async (scannedRaw: string) => {
    const cleanId = scannedRaw.trim().toUpperCase();
    if (!cleanId || cleanId === scannedResult) return;

    playScanBeep();
    setScannedResult(cleanId);
    setIsValidating(true);
    setValidationError(null);

    try {
      const res = await api.getPatientById(cleanId, roleTitle, 'QR_SCANNER');
      if (res && res.patient) {
        setValidatedPatient(res.patient);
        setIsValidating(false);

        // Notify parent components immediately or on button confirm
        if (onScanSuccess) onScanSuccess(cleanId, res.patient);
        if (onPatientScanned) onPatientScanned(cleanId, res.patient);
        if (onSelectPatientDetail) onSelectPatientDetail(res.patient);
      } else {
        setValidationError(`ID "${cleanId}" is not registered in GraminCare.`);
        setIsValidating(false);
      }
    } catch (err: any) {
      setValidationError(`Failed to validate ID "${cleanId}". Resident record not found.`);
      setIsValidating(false);
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        canvas.width = img.width;
        canvas.height = img.height;
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.drawImage(img, 0, 0);
          const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
          const code = jsQR(imageData.data, imageData.width, imageData.height);
          if (code && code.data) {
            handleCodeDetected(code.data);
          } else {
            setValidationError('No valid QR code detected in the uploaded image.');
          }
        }
      };
      img.src = event.target?.result as string;
    };
    reader.readAsDataURL(file);
  };

  const handleConfirmPatient = () => {
    if (scannedResult && validatedPatient) {
      if (onScanSuccess) onScanSuccess(scannedResult, validatedPatient);
      if (onPatientScanned) onPatientScanned(scannedResult, validatedPatient);
      if (onSelectPatientDetail) onSelectPatientDetail(validatedPatient);
      if (onClose) onClose();
    }
  };

  const handleResetScan = () => {
    setScannedResult(null);
    setValidatedPatient(null);
    setValidationError(null);
    if (isCameraActive) {
      requestAnimationFrame(tickScanFrame);
    } else {
      startCamera();
    }
  };

  if (!isOpen) return null;

  return (
    <div className={`fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 backdrop-blur-md p-4 overflow-y-auto ${className}`}>
      <div className="bg-slate-900 border border-slate-700 text-white rounded-3xl shadow-2xl max-w-lg w-full overflow-hidden flex flex-col my-auto">
        
        {/* Modal Header */}
        <div className="px-6 py-4 bg-slate-800/80 border-b border-slate-700/80 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="p-2 bg-emerald-500/20 text-emerald-400 rounded-xl border border-emerald-500/30">
              <Camera className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-base text-white">QR Patient Health Pass Scanner</h3>
              <p className="text-[11px] text-slate-400">{roleTitle} Camera Interface</p>
            </div>
          </div>

          {onClose && (
            <button
              onClick={onClose}
              className="p-1.5 hover:bg-slate-700/80 rounded-xl text-slate-400 hover:text-white transition"
            >
              <X className="w-5 h-5" />
            </button>
          )}
        </div>

        {/* Viewfinder Body */}
        <div className="p-6 space-y-4">
          <div className="relative aspect-square max-h-72 w-full mx-auto bg-slate-950 rounded-2xl overflow-hidden border-2 border-slate-800 flex items-center justify-center shadow-inner">
            
            <video
              ref={videoRef}
              className={`w-full h-full object-cover ${isCameraActive ? 'block' : 'hidden'}`}
            />

            {/* Target Reticle */}
            {isCameraActive && !scannedResult && (
              <div className="absolute inset-0 pointer-events-none flex items-center justify-center">
                <div className="w-48 h-48 border-2 border-emerald-400 rounded-2xl relative shadow-[0_0_0_9999px_rgba(15,23,42,0.65)] animate-pulse">
                  <div className="absolute -top-1 -left-1 w-5 h-5 border-t-4 border-l-4 border-emerald-400 rounded-tl-lg"></div>
                  <div className="absolute -top-1 -right-1 w-5 h-5 border-t-4 border-r-4 border-emerald-400 rounded-tr-lg"></div>
                  <div className="absolute -bottom-1 -left-1 w-5 h-5 border-b-4 border-l-4 border-emerald-400 rounded-bl-lg"></div>
                  <div className="absolute -bottom-1 -right-1 w-5 h-5 border-b-4 border-r-4 border-emerald-400 rounded-br-lg"></div>
                  <div className="w-full h-0.5 bg-gradient-to-r from-transparent via-emerald-400 to-transparent absolute top-0 animate-[ping_2s_cubic-bezier(0,0,0.2,1)_infinite]"></div>
                </div>
              </div>
            )}

            {!isCameraActive && !cameraError && (
              <div className="text-center p-6 space-y-2">
                <RefreshCw className="w-8 h-8 text-emerald-400 animate-spin mx-auto" />
                <p className="text-xs text-slate-300">Initializing live video stream...</p>
              </div>
            )}

            {cameraError && (
              <div className="text-center p-6 space-y-3">
                <AlertCircle className="w-10 h-10 text-rose-400 mx-auto" />
                <p className="text-xs text-rose-200 px-2 leading-relaxed">{cameraError}</p>
                <div className="flex justify-center gap-2 pt-2">
                  <button
                    onClick={startCamera}
                    className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-semibold transition"
                  >
                    Retry Camera
                  </button>
                </div>
              </div>
            )}

            {/* Scanned & Validated Patient Result */}
            {scannedResult && (
              <div className="absolute inset-0 bg-slate-950/90 backdrop-blur-sm flex flex-col items-center justify-center p-6 text-center space-y-3">
                {isValidating ? (
                  <>
                    <RefreshCw className="w-8 h-8 text-emerald-400 animate-spin" />
                    <p className="text-xs font-semibold text-emerald-300">
                      Validating Unique ID: <strong className="font-mono text-white">{scannedResult}</strong>
                    </p>
                  </>
                ) : validatedPatient ? (
                  <>
                    <div className="w-12 h-12 bg-emerald-500/20 text-emerald-400 rounded-full flex items-center justify-center border border-emerald-500/40 animate-bounce">
                      <CheckCircle2 className="w-7 h-7" />
                    </div>
                    <div>
                      <span className="text-[10px] uppercase font-bold tracking-widest text-emerald-400 block mb-0.5">
                        Resident Pass Verified
                      </span>
                      <h4 className="text-lg font-bold text-white">{validatedPatient.fullName}</h4>
                      <p className="text-xs text-slate-300">
                        {validatedPatient.villageName}, {validatedPatient.cityTown} • Blood: <strong>{validatedPatient.bloodGroup}</strong>
                      </p>
                      <span className="mt-2 inline-block bg-emerald-900/80 text-emerald-200 font-mono text-xs font-bold px-3 py-1 rounded-full border border-emerald-700">
                        Unique ID: {validatedPatient.id}
                      </span>
                    </div>
                  </>
                ) : (
                  <>
                    <AlertCircle className="w-10 h-10 text-rose-400" />
                    <p className="text-xs text-rose-300">{validationError}</p>
                  </>
                )}
              </div>
            )}
          </div>

          {/* Controls Bar */}
          <div className="flex items-center justify-between text-xs text-slate-400 pt-1">
            <button
              onClick={() => setFacingMode((prev) => (prev === 'environment' ? 'user' : 'environment'))}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-medium transition"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Flip Camera ({facingMode === 'environment' ? 'Rear' : 'Front'})</span>
            </button>

            <label className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-medium cursor-pointer transition">
              <Upload className="w-3.5 h-3.5 text-emerald-400" />
              <span>Upload QR Image</span>
              <input type="file" accept="image/*" onChange={handleFileUpload} className="hidden" />
            </label>
          </div>

          {/* Test Presets for Instant QR Simulation */}
          <div className="pt-3 border-t border-slate-800">
            <span className="text-[11px] text-slate-400 font-medium block mb-2">
              ⚡ Test Preset QR Codes (Simulate Scanner):
            </span>
            <div className="grid grid-cols-4 gap-2">
              {['MNG01', 'MNG02', 'HSN01', 'HSN02'].map((sampleId) => (
                <button
                  key={sampleId}
                  onClick={() => handleCodeDetected(sampleId)}
                  className="py-1.5 bg-slate-800 hover:bg-emerald-950/80 text-emerald-400 hover:text-emerald-300 font-mono font-bold rounded-xl border border-slate-700 hover:border-emerald-500 transition text-xs"
                >
                  {sampleId}
                </button>
              ))}
            </div>
          </div>

          {/* Action Footer */}
          <div className="pt-2 flex justify-end gap-2">
            {scannedResult && (
              <button
                onClick={handleResetScan}
                className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-xl text-xs font-semibold transition"
              >
                Scan Another Code
              </button>
            )}

            {validatedPatient ? (
              <button
                onClick={handleConfirmPatient}
                className="px-5 py-2.5 bg-emerald-500 hover:bg-emerald-400 text-emerald-950 font-bold rounded-xl text-xs shadow-lg transition flex items-center gap-2"
              >
                <ShieldCheck className="w-4 h-4" />
                <span>Open Patient Record</span>
              </button>
            ) : (
              onClose && (
                <button
                  onClick={onClose}
                  className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl text-xs font-medium transition"
                >
                  Cancel
                </button>
              )
            )}
          </div>

        </div>
      </div>
    </div>
  );
};
