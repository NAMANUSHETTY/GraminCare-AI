import React, { useState, useEffect, useRef } from 'react';
import { Language, GeminiAssessment, Patient } from '../types';
import { translations } from '../locales/i18n';
import { api } from '../services/api';
import {
  Mic,
  MicOff,
  Volume2,
  VolumeX,
  Send,
  Sparkles,
  X,
  AlertTriangle,
  CheckCircle2,
  Clock,
  ShieldAlert,
  HelpCircle,
  Building2
} from 'lucide-react';

interface VoiceAssistantModalProps {
  isOpen: boolean;
  onClose: () => void;
  language: Language;
  patient?: Patient | null;
}

export const VoiceAssistantModal: React.FC<VoiceAssistantModalProps> = ({
  isOpen,
  onClose,
  language,
  patient
}) => {
  const t = translations[language];

  const [inputPrompt, setInputPrompt] = useState('');
  const [messages, setMessages] = useState<
    { role: 'user' | 'assistant'; text: string; assessment?: GeminiAssessment }[]
  >([
    {
      role: 'assistant',
      text:
        language === 'kn'
          ? 'ನಮಸ್ಕಾರ! ನಾನು ಗ್ರಾಮೀಣ್‌ಕೇರ್ AI ಆರೋಗ್ಯ ಸಹಾಯಕ. ನಿಮ್ಮ ಆರೋಗ್ಯ ತೊಂದರೆಯನ್ನು ನನಗೆ ತಿಳಿಸಿ.'
          : 'Hello! I am your GraminCare AI Care Navigator. Describe what health discomfort you are experiencing.'
    }
  ]);

  const [isListening, setIsListening] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [pendingConfirmation, setPendingConfirmation] = useState<{
    facilityId: string;
    facilityName: string;
    reason: string;
  } | null>(null);

  const chatContainerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (chatContainerRef.current) {
      chatContainerRef.current.scrollTop = chatContainerRef.current.scrollHeight;
    }
  }, [messages, isLoading]);

  if (!isOpen) return null;

  // Speak text using Web Speech API TTS
  const speakText = (textToSpeak: string) => {
    if (!('speechSynthesis' in window)) return;
    window.speechSynthesis.cancel();

    const utterance = new SpeechSynthesisUtterance(textToSpeak);
    utterance.lang = language === 'kn' ? 'kn-IN' : 'en-US';
    utterance.rate = 0.95;

    utterance.onstart = () => setIsSpeaking(true);
    utterance.onend = () => setIsSpeaking(false);
    utterance.onerror = () => setIsSpeaking(false);

    window.speechSynthesis.speak(utterance);
  };

  const stopSpeaking = () => {
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    setIsSpeaking(false);
  };

  // Listen voice STT
  const toggleListening = () => {
    if (!('webkitSpeechRecognition' in window) && !('SpeechRecognition' in window)) {
      alert('Speech recognition is not supported in this browser window. Please type your message.');
      return;
    }

    if (isListening) {
      setIsListening(false);
      return;
    }

    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    const recognition = new SpeechRecognition();
    recognition.lang = language === 'kn' ? 'kn-IN' : 'en-US';
    recognition.interimResults = false;

    setIsListening(true);
    recognition.start();

    recognition.onresult = (event: any) => {
      const transcript = event.results[0][0].transcript;
      setInputPrompt(transcript);
      setIsListening(false);
      handleSendMessage(transcript);
    };

    recognition.onerror = () => {
      setIsListening(false);
    };

    recognition.onend = () => {
      setIsListening(false);
    };
  };

  const handleSendMessage = async (customPrompt?: string) => {
    const promptToSend = customPrompt || inputPrompt;
    if (!promptToSend.trim()) return;

    // Check if user is saying YES/HOUDU to confirmation
    const cleanLower = promptToSend.toLowerCase();
    if (
      pendingConfirmation &&
      (cleanLower.includes('yes') ||
        cleanLower.includes('confirm') ||
        cleanLower.includes('ಹೌದು') ||
        cleanLower.includes('ಖಾತರಿ'))
    ) {
      await handleConfirmAction();
      setInputPrompt('');
      return;
    }

    setMessages((prev) => [...prev, { role: 'user', text: promptToSend }]);
    setInputPrompt('');
    setIsLoading(true);

    try {
      const patientCtx = patient
        ? {
            id: patient.id,
            name: patient.fullName,
            conditions: patient.conditions,
            vitals: patient.latestVitals
          }
        : null;

      const res = await api.consultAiAssistant(promptToSend, language, patientCtx);

      if (res.success && res.assessment) {
        const asm = res.assessment;
        let responseText = `${asm.rationale}\n\n${asm.disclaimer}`;

        if (asm.followUpQuestions && asm.followUpQuestions.length > 0) {
          responseText += `\n\n${asm.followUpQuestions.join(' ')}`;
        }

        setMessages((prev) => [
          ...prev,
          { role: 'assistant', text: responseText, assessment: asm }
        ]);

        // Speak back response
        speakText(asm.rationale);

        // Check if confirm action required
        if (asm.confirmActionRequired) {
          setPendingConfirmation({
            facilityId: asm.suggestedFacilityId || 'FAC01',
            facilityName: 'District Wenlock Hospital (Govt)',
            reason: asm.symptomSummary
          });
        }
      }
    } catch (err) {
      console.error('AI assistant error:', err);
    } finally {
      setIsLoading(false);
    }
  };

  const handleConfirmAction = async () => {
    if (!pendingConfirmation) return;

    try {
      const res = await api.bookAppointment({
        patientId: patient?.id || 'MNG01',
        patientName: patient?.fullName || 'Ramesh Gowda',
        facilityId: pendingConfirmation.facilityId,
        facilityName: pendingConfirmation.facilityName,
        date: new Date().toISOString().split('T')[0],
        urgency: 'urgent',
        reason: pendingConfirmation.reason
      });

      if (res.success) {
        const confirmMsg =
          language === 'kn'
            ? `ಅಪಾಯಿಂಟ್‌ಮೆಂಟ್ ಯಶಸ್ವಿಯಾಗಿ ಕಾಯ್ದಿರಿಸಲಾಗಿದೆ: ${pendingConfirmation.facilityName}. ಧನ್ಯವಾದಗಳು!`
            : `Appointment confirmed at ${pendingConfirmation.facilityName}. Thank you!`;

        setMessages((prev) => [...prev, { role: 'assistant', text: confirmMsg }]);
        speakText(confirmMsg);
        setPendingConfirmation(null);
      }
    } catch (err) {
      console.error('Failed booking confirmation:', err);
    }
  };

  const getUrgencyBadgeColor = (urgency: string) => {
    switch (urgency) {
      case 'emergency':
        return 'bg-rose-600 text-white animate-pulse';
      case 'urgent':
        return 'bg-amber-600 text-white';
      case 'soon':
        return 'bg-emerald-600 text-white';
      default:
        return 'bg-slate-700 text-white';
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4">
      <div className="bg-white rounded-2xl shadow-xl max-w-xl w-full h-[85vh] flex flex-col overflow-hidden border border-slate-100">
        
        {/* Header */}
        <div className="bg-emerald-900 text-white px-6 py-4 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-emerald-400" />
            <div>
              <h2 className="text-base font-bold">{t.assistantHeading}</h2>
              <p className="text-[10px] text-emerald-200">
                Language: <strong className="uppercase">{language}</strong> • Gemini Live / Smart Assistant
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {isSpeaking && (
              <button onClick={stopSpeaking} className="p-1.5 bg-emerald-800 text-amber-300 rounded-lg text-xs flex items-center gap-1">
                <VolumeX className="w-4 h-4" />
                <span className="text-[10px]">Mute</span>
              </button>
            )}
            <button onClick={onClose} className="p-1 hover:bg-emerald-800 rounded-lg text-emerald-200">
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Chat Messages Body */}
        <div ref={chatContainerRef} className="flex-1 p-4 overflow-y-auto space-y-4 bg-slate-50">
          {messages.map((msg, index) => {
            const isAss = msg.role === 'assistant';
            return (
              <div
                key={index}
                className={`flex flex-col ${isAss ? 'items-start' : 'items-end'}`}
              >
                <div
                  className={`max-w-[85%] p-4 rounded-2xl text-xs space-y-2 leading-relaxed shadow-sm ${
                    isAss
                      ? 'bg-white text-slate-800 border border-slate-200 rounded-tl-none'
                      : 'bg-emerald-700 text-white rounded-tr-none'
                  }`}
                >
                  {/* Urgency Rating Badge */}
                  {msg.assessment && (
                    <div className="flex items-center justify-between gap-2 pb-2 border-b border-slate-100">
                      <span
                        className={`text-[10px] font-extrabold px-2.5 py-0.5 rounded-full uppercase tracking-wider ${getUrgencyBadgeColor(
                          msg.assessment.urgency
                        )}`}
                      >
                        {t[msg.assessment.urgency as keyof typeof t] || msg.assessment.urgency}
                      </span>
                      {msg.assessment.recommendedSpecialty && (
                        <span className="text-[10px] text-slate-500 font-semibold">
                          Specialist: {msg.assessment.recommendedSpecialty}
                        </span>
                      )}
                    </div>
                  )}

                  <p className="whitespace-pre-line">{msg.text}</p>
                </div>
              </div>
            );
          })}

          {isLoading && (
            <div className="flex items-center gap-2 text-xs text-slate-500 p-2 italic">
              <Sparkles className="w-4 h-4 animate-spin text-emerald-600" />
              <span>Analyzing symptoms & urgency level...</span>
            </div>
          )}

          {/* Pending Confirmation Box */}
          {pendingConfirmation && (
            <div className="p-4 bg-amber-50 border-2 border-amber-400 rounded-2xl space-y-3">
              <h4 className="font-bold text-amber-900 text-xs flex items-center gap-1.5">
                <AlertTriangle className="w-4 h-4 text-amber-600" />
                <span>{t.confirmBookingTitle}</span>
              </h4>
              <p className="text-xs text-amber-800">
                {t.confirmBookingText} <strong className="text-amber-950">{pendingConfirmation.facilityName}</strong>?
              </p>
              <div className="flex gap-2">
                <button
                  onClick={handleConfirmAction}
                  className="px-4 py-2 bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-xs rounded-xl shadow"
                >
                  {t.confirmYes}
                </button>
                <button
                  onClick={() => setPendingConfirmation(null)}
                  className="px-4 py-2 bg-slate-200 hover:bg-slate-300 text-slate-800 font-semibold text-xs rounded-xl"
                >
                  {t.confirmNo}
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Input Bar */}
        <div className="p-4 bg-white border-t border-slate-200 shrink-0">
          <div className="flex items-center gap-2">
            <button
              onClick={toggleListening}
              className={`p-3 rounded-xl transition flex items-center justify-center ${
                isListening
                  ? 'bg-rose-600 text-white animate-pulse shadow-md'
                  : 'bg-emerald-100 text-emerald-900 hover:bg-emerald-200'
              }`}
              title="Speak"
            >
              <Mic className="w-5 h-5" />
            </button>

            <input
              type="text"
              value={inputPrompt}
              onChange={(e) => setInputPrompt(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleSendMessage()}
              placeholder={t.typeSymptomPlaceholder}
              className="flex-1 px-4 py-2.5 rounded-xl border border-slate-300 text-xs focus:ring-2 focus:ring-emerald-500 outline-none"
            />

            <button
              onClick={() => handleSendMessage()}
              disabled={isLoading || !inputPrompt.trim()}
              className="p-3 bg-emerald-700 hover:bg-emerald-800 text-white rounded-xl transition disabled:opacity-50"
            >
              <Send className="w-5 h-5" />
            </button>
          </div>
        </div>

      </div>
    </div>
  );
};
