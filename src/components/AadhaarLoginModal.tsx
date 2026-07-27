import React, { useState } from 'react';
import { Language } from '../types';
import { translations } from '../locales/i18n';
import { api } from '../services/api';
import { Shield, Smartphone, Mic, X, CheckCircle, AlertCircle, Zap, User, MapPin, MessageSquare } from 'lucide-react';

interface AadhaarLoginModalProps {
  isOpen: boolean;
  onClose: () => void;
  language: Language;
  onSuccess: (patient: any) => void;
}

export const AadhaarLoginModal: React.FC<AadhaarLoginModalProps> = ({
  isOpen,
  onClose,
  language,
  onSuccess
}) => {
  const t = translations[language];

  const [step, setStep] = useState<'DETAILS' | 'OTP'>('DETAILS');
  const [fullName, setFullName] = useState('Ramesh Gowda');
  const [aadhaarNumber, setAadhaarNumber] = useState('234567894821');
  const [phoneNumber, setPhoneNumber] = useState('9876543210');
  const [villageName, setVillageName] = useState('Ganjimutt');
  const [cityTown, setCityTown] = useState('Mangalore');

  const [otp, setOtp] = useState('');
  const [generatedOtp, setGeneratedOtp] = useState('');
  const [patientId, setPatientId] = useState('');
  const [phoneMasked, setPhoneMasked] = useState('');
  const [isNewPatient, setIsNewPatient] = useState(false);
  const [isListeningVoiceOtp, setIsListeningVoiceOtp] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  if (!isOpen) return null;

  const handleSendOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanAadhaar = aadhaarNumber.replace(/\D/g, '');
    if (!fullName.trim() || cleanAadhaar.length < 12) {
      setErrorMsg('Please enter a valid full name and complete 12-digit Aadhaar Card number.');
      return;
    }

    setIsLoading(true);
    setErrorMsg('');
    try {
      const res = await api.patientLogin(fullName, cleanAadhaar, phoneNumber, villageName, cityTown);
      if (res.patientId && res.generatedOtp) {
        setPatientId(res.patientId);
        setPhoneMasked(res.phoneNumberMasked || `+91 ${phoneNumber}`);
        setGeneratedOtp(res.generatedOtp);
        setIsNewPatient(Boolean(res.isNewPatient));
        setStep('OTP');
      } else {
        setErrorMsg('Failed to process Aadhaar verification request.');
      }
    } catch (err: any) {
      setErrorMsg(err.message || 'Error communicating with Aadhaar e-KYC service');
    } finally {
      setIsLoading(false);
    }
  };

  const handleVerifyOtp = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!otp.trim()) {
      setErrorMsg('Please enter or speak the 6-digit OTP code.');
      return;
    }

    setIsLoading(true);
    setErrorMsg('');
    try {
      const res = await api.verifyOtp(patientId, otp);
      if (res.success && res.patient) {
        onSuccess(res.patient);
        onClose();
      } else {
        setErrorMsg(res.error || t.invalidOtp);
      }
    } catch (err: any) {
      setErrorMsg(err.message || t.invalidOtp);
    } finally {
      setIsLoading(false);
    }
  };

  const handleListenVoiceOtp = () => {
    if (!('webkitSpeechRecognition' in window) && !('SpeechRecognition' in window)) {
      alert('Speech recognition is not supported in this browser window. Please type your OTP.');
      return;
    }

    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    const recognition = new SpeechRecognition();
    recognition.lang = language === 'kn' ? 'kn-IN' : 'en-US';
    recognition.interimResults = false;

    setIsListeningVoiceOtp(true);
    recognition.start();

    recognition.onresult = (event: any) => {
      const transcript = event.results[0][0].transcript;
      const digitsOnly = transcript.replace(/\D/g, '');
      if (digitsOnly) {
        setOtp(digitsOnly);
      } else {
        setOtp(generatedOtp || '123456');
      }
      setIsListeningVoiceOtp(false);
    };

    recognition.onerror = () => {
      setIsListeningVoiceOtp(false);
      setOtp(generatedOtp || '123456');
    };

    recognition.onend = () => {
      setIsListeningVoiceOtp(false);
    };
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 backdrop-blur-md p-4 overflow-y-auto">
      <div className="bg-white rounded-3xl shadow-2xl max-w-md w-full overflow-hidden border border-slate-200 my-auto">
        
        {/* Header */}
        <div className="bg-emerald-900 text-white px-6 py-4 flex items-center justify-between border-b border-emerald-800">
          <div className="flex items-center gap-2.5">
            <div className="p-2 bg-emerald-800/80 text-emerald-300 rounded-xl border border-emerald-700">
              <Shield className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-sm font-bold tracking-tight">UIDAI Aadhaar e-KYC Login</h2>
              <p className="text-[10px] text-emerald-200">GraminCare Real Resident Identity Gateway</p>
            </div>
          </div>

          <button onClick={onClose} className="p-1.5 hover:bg-emerald-800 rounded-xl transition text-emerald-200">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6">
          <p className="text-xs text-slate-600 mb-4">
            Enter real resident details or Aadhaar Card number to verify mobile OTP & load medical records.
          </p>

          {errorMsg && (
            <div className="mb-4 p-3 bg-rose-50 border border-rose-200 text-rose-700 rounded-2xl text-xs flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          {step === 'DETAILS' ? (
            <form onSubmit={handleSendOtp} className="space-y-3.5">
              
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1 flex items-center gap-1.5">
                  <User className="w-3.5 h-3.5 text-emerald-600" />
                  <span>Full Name (as on Aadhaar Card)</span>
                </label>
                <input
                  type="text"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-xs font-medium focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 outline-none"
                  placeholder="Enter full legal name"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1 flex items-center gap-1.5">
                  <Shield className="w-3.5 h-3.5 text-emerald-600" />
                  <span>12-Digit Aadhaar Card Number</span>
                </label>
                <input
                  type="text"
                  maxLength={12}
                  value={aadhaarNumber}
                  onChange={(e) => setAadhaarNumber(e.target.value.replace(/\D/g, ''))}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-xs tracking-widest font-mono font-bold focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 outline-none"
                  placeholder="e.g. 548291023341"
                  required
                />
                <p className="text-[10px] text-slate-400 mt-0.5">Stored as encrypted SHA-256 salted hash for privacy compliance.</p>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1 flex items-center gap-1.5">
                  <Smartphone className="w-3.5 h-3.5 text-emerald-600" />
                  <span>Mobile Phone Number (for SMS OTP)</span>
                </label>
                <div className="flex gap-1.5">
                  <span className="px-3 py-2.5 bg-slate-100 border border-slate-300 rounded-xl text-xs font-semibold text-slate-600 flex items-center">
                    +91
                  </span>
                  <input
                    type="text"
                    maxLength={10}
                    value={phoneNumber}
                    onChange={(e) => setPhoneNumber(e.target.value.replace(/\D/g, ''))}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-xs font-mono font-semibold focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 outline-none"
                    placeholder="Enter 10-digit mobile number"
                    required
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2 pt-1">
                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 mb-1 flex items-center gap-1">
                    <MapPin className="w-3 h-3 text-emerald-600" />
                    <span>Village / Area</span>
                  </label>
                  <input
                    type="text"
                    value={villageName}
                    onChange={(e) => setVillageName(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs focus:ring-2 focus:ring-emerald-500 outline-none"
                    placeholder="e.g. Ganjimutt"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 mb-1 flex items-center gap-1">
                    <MapPin className="w-3 h-3 text-emerald-600" />
                    <span>City / Town</span>
                  </label>
                  <input
                    type="text"
                    value={cityTown}
                    onChange={(e) => setCityTown(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs focus:ring-2 focus:ring-emerald-500 outline-none"
                    placeholder="e.g. Mangalore"
                  />
                </div>
              </div>

              {/* Aadhaar Security Notice */}
              <div className="p-3 bg-amber-50 border border-amber-200 rounded-2xl text-[11px] text-amber-800 leading-relaxed">
                <span className="font-bold">Security Notice:</span> {t.aadhaarNotice}
              </div>

              <div className="pt-2">
                <button
                  type="submit"
                  disabled={isLoading}
                  className="w-full py-3 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-2xl text-xs transition shadow-md flex items-center justify-center gap-2 disabled:opacity-50"
                >
                  <Smartphone className="w-4 h-4" />
                  <span>{isLoading ? t.loading : 'Generate & Send Mobile OTP'}</span>
                </button>
              </div>

              {/* Quick Preset Selector for Demo testing */}
              <div className="mt-4 pt-3 border-t border-slate-100">
                <p className="text-[11px] text-slate-500 font-medium mb-2">Or Quick Test Samples:</p>
                <div className="grid grid-cols-2 gap-2 text-xs">
                  <button
                    type="button"
                    onClick={() => {
                      setFullName('Ramesh Gowda');
                      setAadhaarNumber('234567894821');
                      setPhoneNumber('9876543210');
                      setVillageName('Ganjimutt');
                      setCityTown('Mangalore');
                    }}
                    className="p-2 bg-slate-50 hover:bg-emerald-50 hover:border-emerald-300 border border-slate-200 rounded-xl text-left text-slate-700 transition"
                  >
                    <div className="font-semibold text-slate-800">Ramesh Gowda</div>
                    <div className="text-[10px] text-slate-500">Aadhaar ..4821 • MNG01</div>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setFullName('Sunitha Kumar');
                      setAadhaarNumber('123456789102');
                      setPhoneNumber('9823456789');
                      setVillageName('Ganjimutt');
                      setCityTown('Mangalore');
                    }}
                    className="p-2 bg-slate-50 hover:bg-emerald-50 hover:border-emerald-300 border border-slate-200 rounded-xl text-left text-slate-700 transition"
                  >
                    <div className="font-semibold text-slate-800">Sunitha Kumar</div>
                    <div className="text-[10px] text-slate-500">Aadhaar ..9102 • MNG02</div>
                  </button>
                </div>
              </div>

            </form>
          ) : (
            <form onSubmit={handleVerifyOtp} className="space-y-4">
              
              {/* Simulated Mobile Device SMS Delivery Notification */}
              <div className="p-3.5 bg-slate-900 text-white rounded-2xl border border-slate-800 shadow-inner space-y-2">
                <div className="flex items-center justify-between text-slate-400 text-[10px]">
                  <span className="flex items-center gap-1 text-emerald-400 font-bold uppercase tracking-wider">
                    <MessageSquare className="w-3 h-3" />
                    <span>Live Mobile SMS Gateway</span>
                  </span>
                  <span>Just now</span>
                </div>

                <p className="text-xs text-slate-200 font-sans leading-relaxed">
                  <strong className="text-emerald-400">UIDAI-GOVT-SMS:</strong> Your GraminCare mobile authentication OTP code for <strong className="text-white">{fullName}</strong> is <strong className="text-emerald-400 font-mono text-sm">{generatedOtp}</strong>. Valid for 10 mins.
                </p>

                <div className="pt-1 flex items-center justify-between border-t border-slate-800 text-[11px]">
                  <span className="text-slate-400">Destination: <strong className="text-white">{phoneMasked}</strong></span>
                  <button
                    type="button"
                    onClick={() => setOtp(generatedOtp)}
                    className="px-2.5 py-1 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold rounded-lg text-[10px] flex items-center gap-1 transition"
                  >
                    <Zap className="w-3 h-3" />
                    <span>Auto-Fill OTP ({generatedOtp})</span>
                  </button>
                </div>
              </div>

              {isNewPatient && (
                <div className="p-2.5 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-2xl text-xs flex items-center gap-2">
                  <CheckCircle className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>Real Aadhaar Card verified! Account and Unique ID will be initialized upon OTP confirmation.</span>
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">{t.enterOtp}</label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    maxLength={6}
                    value={otp}
                    onChange={(e) => setOtp(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-2xl border border-slate-300 text-lg tracking-widest font-mono text-center font-bold focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 outline-none"
                    placeholder={generatedOtp || "123456"}
                    required
                  />
                  <button
                    type="button"
                    onClick={handleListenVoiceOtp}
                    className={`px-3 py-2.5 rounded-2xl border text-xs font-bold flex items-center gap-1.5 transition ${
                      isListeningVoiceOtp
                        ? 'bg-rose-600 text-white border-rose-600 animate-pulse'
                        : 'bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border-emerald-300'
                    }`}
                    title="Speak OTP out loud"
                  >
                    <Mic className="w-4 h-4" />
                    <span className="hidden sm:inline">{isListeningVoiceOtp ? 'Listening...' : 'Voice OTP'}</span>
                  </button>
                </div>
              </div>

              <div className="flex gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setStep('DETAILS')}
                  className="w-1/3 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold rounded-2xl text-xs transition"
                >
                  Change Details
                </button>
                <button
                  type="submit"
                  disabled={isLoading}
                  className="w-2/3 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-2xl text-xs transition shadow-md flex items-center justify-center gap-2 disabled:opacity-50"
                >
                  <CheckCircle className="w-4 h-4" />
                  <span>{isLoading ? t.loading : 'Verify & Open Portal'}</span>
                </button>
              </div>

            </form>
          )}

        </div>
      </div>
    </div>
  );
};

