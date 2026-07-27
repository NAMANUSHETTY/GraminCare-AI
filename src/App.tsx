import React, { useState, useEffect } from 'react';
import { Language, UserRole, Patient } from './types';
import { translations } from './locales/i18n';
import { api } from './services/api';
import { Header } from './components/Header';
import { AshaDashboard } from './components/AshaDashboard';
import { HospitalDashboard } from './components/HospitalDashboard';
import { PatientDashboard } from './components/PatientDashboard';
import { AadhaarLoginModal } from './components/AadhaarLoginModal';
import { StaffLoginModal } from './components/StaffLoginModal';
import { VoiceAssistantModal } from './components/VoiceAssistantModal';
import { ARCameraAssistant } from './components/ARCameraAssistant';
import { AuditLogModal } from './components/AuditLogModal';
import { AnalyticsModal } from './components/AnalyticsModal';
import {
  Users,
  UserCheck,
  Stethoscope,
  Sparkles,
  ArrowLeft,
  Activity,
  HeartPulse,
  QrCode,
  ShieldAlert,
  Clock,
  CheckCircle2
} from 'lucide-react';

export default function App() {
  const [language, setLanguage] = useState<Language>(() => {
    const saved = localStorage.getItem('app_language');
    if (saved === 'kn' || saved === 'en') {
      return saved;
    }
    return 'kn'; // Kannada as default for rural India
  });

  useEffect(() => {
    localStorage.setItem('app_language', language);
  }, [language]);

  const [activeRole, setActiveRole] = useState<UserRole | null>('ASHA'); // Default to ASHA dashboard to showcase core village registration flow
  const [activeUser, setActiveUser] = useState<any>({
    id: 'ASHA_MNG_01',
    name: 'Lakshmi Devi (ASHA Worker)',
    role: 'ASHA',
    village: 'Ganjimutt'
  });

  // Modal Visibility States
  const [isPatientAuthOpen, setIsPatientAuthOpen] = useState(false);
  const [isStaffAuthOpen, setIsStaffAuthOpen] = useState(false);
  const [isVoiceAssistantOpen, setIsVoiceAssistantOpen] = useState(false);
  const [isArCameraOpen, setIsArCameraOpen] = useState(false);
  const [isAuditLogsOpen, setIsAuditLogsOpen] = useState(false);
  const [isAnalyticsOpen, setIsAnalyticsOpen] = useState(false);

  // Selected Resident Detail View
  const [selectedPatient, setSelectedPatient] = useState<Patient | null>(null);
  const [selectedPatientHistory, setSelectedPatientHistory] = useState<any[]>([]);

  const handleSelectPatientDetail = async (patient: Patient) => {
    setSelectedPatient(patient);
    try {
      const res = await api.getPatientById(patient.id);
      setSelectedPatientHistory(res.history || []);
    } catch (err) {
      console.error('Error fetching patient history:', err);
    }
  };

  return (
    <div className="min-h-screen bg-slate-100 text-slate-900 flex flex-col font-sans antialiased">
      
      {/* Top Navigation Bar */}
      <Header
        language={language}
        onLanguageChange={(lang) => setLanguage(lang)}
        activeRole={activeRole}
        activeUser={activeUser}
        onOpenPatientAuth={() => setIsPatientAuthOpen(true)}
        onOpenStaffAuth={() => setIsStaffAuthOpen(true)}
        onLogout={() => {
          setActiveRole(null);
          setActiveUser(null);
          setSelectedPatient(null);
        }}
        onOpenAuditLogs={() => setIsAuditLogsOpen(true)}
        onOpenAnalytics={() => setIsAnalyticsOpen(true)}
      />

      {/* Quick Demo Dashboard Role Switcher Bar */}
      <div className="bg-emerald-950 text-white py-2 px-4 border-b border-emerald-900">
        <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-2 text-xs">
          <span className="text-emerald-300 font-medium">
            💡 <strong>GraminCare AI Demo Network:</strong> Switch dashboards to explore full village-to-hospital journey:
          </span>

          <div className="flex items-center gap-1.5 font-bold">
            <button
              onClick={() => {
                setActiveRole('ASHA');
                setActiveUser({
                  id: 'ASHA_MNG_01',
                  name: 'Lakshmi Devi (ASHA Worker)',
                  role: 'ASHA',
                  village: 'Ganjimutt'
                });
                setSelectedPatient(null);
              }}
              className={`px-3 py-1 rounded-lg transition flex items-center gap-1 ${
                activeRole === 'ASHA' ? 'bg-emerald-500 text-emerald-950 shadow' : 'bg-emerald-900 text-emerald-200 hover:bg-emerald-800'
              }`}
            >
              <UserCheck className="w-3.5 h-3.5" />
              <span>1. ASHA Dashboard</span>
            </button>

            <button
              onClick={() => {
                setActiveRole('HOSPITAL');
                setActiveUser({
                  id: 'HOSP_STAFF_01',
                  name: 'Smt. Roopa (Receptionist)',
                  role: 'HOSPITAL',
                  facilityName: 'District Wenlock Hospital'
                });
                setSelectedPatient(null);
              }}
              className={`px-3 py-1 rounded-lg transition flex items-center gap-1 ${
                activeRole === 'HOSPITAL' ? 'bg-emerald-500 text-emerald-950 shadow' : 'bg-emerald-900 text-emerald-200 hover:bg-emerald-800'
              }`}
            >
              <Stethoscope className="w-3.5 h-3.5" />
              <span>2. Hospital Dashboard</span>
            </button>

            <button
              onClick={async () => {
                setActiveRole('PATIENT');
                const pts = await api.getPatients();
                setActiveUser(pts[0] || {
                  id: 'MNG01',
                  fullName: 'Ramesh Gowda',
                  villageName: 'Ganjimutt',
                  cityTown: 'Mangalore',
                  bloodGroup: 'A+',
                  aadhaarLast4: '4821',
                  conditions: ['Hypertension'],
                  currentMedications: ['Amlodipine 5mg']
                });
                setSelectedPatient(null);
              }}
              className={`px-3 py-1 rounded-lg transition flex items-center gap-1 ${
                activeRole === 'PATIENT' ? 'bg-emerald-500 text-emerald-950 shadow' : 'bg-emerald-900 text-emerald-200 hover:bg-emerald-800'
              }`}
            >
              <Users className="w-3.5 h-3.5" />
              <span>3. Resident Dashboard</span>
            </button>
          </div>
        </div>
      </div>

      {/* Main Content Area */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6">
        
        {/* Selected Resident History Detail View */}
        {selectedPatient ? (
          <div className="space-y-6">
            <button
              onClick={() => setSelectedPatient(null)}
              className="px-4 py-2 bg-slate-200 hover:bg-slate-300 text-slate-800 font-bold text-xs rounded-xl transition flex items-center gap-1.5"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Back to Directory</span>
            </button>

            <div className="bg-white rounded-2xl p-6 shadow-sm border border-slate-200 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-slate-100">
                <div>
                  <div className="flex items-center gap-2">
                    <h2 className="text-xl font-bold text-slate-900">{selectedPatient.fullName}</h2>
                    <span className="bg-emerald-100 text-emerald-900 font-mono font-bold px-2.5 py-0.5 rounded-md text-xs border border-emerald-200">
                      Unique ID: {selectedPatient.id}
                    </span>
                  </div>
                  <p className="text-xs text-slate-500 mt-1">
                    {selectedPatient.address} • Registered by ASHA: <strong>{selectedPatient.registeredByAshaName}</strong>
                  </p>
                </div>

                <div className="text-right">
                  <span className="bg-rose-100 text-rose-800 font-bold text-xs px-3 py-1 rounded-xl border border-rose-200 inline-block">
                    Blood Group: {selectedPatient.bloodGroup}
                  </span>
                  <p className="text-[10px] text-slate-400 mt-1">Aadhaar Last 4: ..{selectedPatient.aadhaarLast4}</p>
                </div>
              </div>

              {/* Vitals */}
              {selectedPatient.latestVitals && (
                <div className="grid grid-cols-3 gap-3 p-3 bg-slate-50 rounded-xl border border-slate-200 text-center text-xs">
                  <div>
                    <span className="text-slate-400 text-[10px] block">BP (mmHg)</span>
                    <strong className="text-slate-800 text-sm">{selectedPatient.latestVitals.bpSystolic}/{selectedPatient.latestVitals.bpDiastolic}</strong>
                  </div>
                  <div>
                    <span className="text-slate-400 text-[10px] block">Blood Sugar</span>
                    <strong className="text-slate-800 text-sm">{selectedPatient.latestVitals.bloodSugar} mg/dL</strong>
                  </div>
                  <div>
                    <span className="text-slate-400 text-[10px] block">Pulse</span>
                    <strong className="text-slate-800 text-sm">{selectedPatient.latestVitals.pulse} bpm</strong>
                  </div>
                </div>
              )}

              {/* Conditions & Meds */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="p-3 bg-amber-50/60 border border-amber-200 rounded-xl">
                  <strong className="text-xs text-amber-900 block mb-1">Known Conditions</strong>
                  <p className="text-xs text-amber-800 font-medium">
                    {selectedPatient.conditions.join(', ') || 'None recorded'}
                  </p>
                </div>
                <div className="p-3 bg-emerald-50/60 border border-emerald-200 rounded-xl">
                  <strong className="text-xs text-emerald-900 block mb-1">Ongoing Medications</strong>
                  <p className="text-xs text-emerald-800 font-medium">
                    {selectedPatient.currentMedications.join(', ') || 'None recorded'}
                  </p>
                </div>
              </div>

              {/* History Timeline */}
              <div className="pt-2">
                <h3 className="text-xs font-bold text-slate-800 mb-3 flex items-center gap-1.5">
                  <HeartPulse className="w-4 h-4 text-emerald-600" />
                  <span>Standing Health Log History</span>
                </h3>

                <div className="space-y-3">
                  {selectedPatientHistory.map((h, i) => (
                    <div key={i} className="p-3.5 bg-slate-50 border border-slate-200 rounded-xl text-xs space-y-1">
                      <div className="flex justify-between items-center text-[10px] text-slate-500 font-medium">
                        <span>
                          Logged by <strong>{h.loggedByName}</strong> ({h.loggedByRole})
                        </span>
                        <span>{new Date(h.timestamp).toLocaleString()}</span>
                      </div>
                      <p className="text-slate-800 font-medium">{h.notes}</p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        ) : (
          <>
            {/* Render Dashboard based on active role */}
            {activeRole === 'ASHA' && (
              <AshaDashboard
                language={language}
                onSelectPatient={(p) => handleSelectPatientDetail(p)}
              />
            )}

            {activeRole === 'HOSPITAL' && (
              <HospitalDashboard language={language} />
            )}

            {activeRole === 'PATIENT' && activeUser && (
              <PatientDashboard
                language={language}
                patient={activeUser}
                onOpenVoiceAssistant={() => setIsVoiceAssistantOpen(true)}
                onOpenArCamera={() => setIsArCameraOpen(true)}
              />
            )}
          </>
        )}
      </main>

      {/* Floating Assistant Button for Resident View */}
      {activeRole === 'PATIENT' && !isVoiceAssistantOpen && (
        <button
          onClick={() => setIsVoiceAssistantOpen(true)}
          className="fixed bottom-6 right-6 z-40 bg-emerald-600 hover:bg-emerald-500 text-white p-4 rounded-full shadow-2xl flex items-center gap-2 border-2 border-emerald-300 font-bold text-xs transition transform hover:scale-105"
        >
          <Sparkles className="w-5 h-5" />
          <span>Talk to AI Assistant</span>
        </button>
      )}

      {/* Modals */}
      <AadhaarLoginModal
        isOpen={isPatientAuthOpen}
        onClose={() => setIsPatientAuthOpen(false)}
        language={language}
        onSuccess={(patient) => {
          setActiveRole('PATIENT');
          setActiveUser(patient);
        }}
      />

      <StaffLoginModal
        isOpen={isStaffAuthOpen}
        onClose={() => setIsStaffAuthOpen(false)}
        language={language}
        onSuccess={(role, user) => {
          setActiveRole(role);
          setActiveUser(user);
        }}
      />

      <VoiceAssistantModal
        isOpen={isVoiceAssistantOpen}
        onClose={() => setIsVoiceAssistantOpen(false)}
        language={language}
        patient={activeRole === 'PATIENT' ? activeUser : null}
      />

      <ARCameraAssistant
        isOpen={isArCameraOpen}
        onClose={() => setIsArCameraOpen(false)}
        language={language}
        onPhotoCaptured={(photo) => {
          alert('Photo attached to standing resident record successfully!');
        }}
      />

      <AuditLogModal
        isOpen={isAuditLogsOpen}
        onClose={() => setIsAuditLogsOpen(false)}
        language={language}
      />

      <AnalyticsModal
        isOpen={isAnalyticsOpen}
        onClose={() => setIsAnalyticsOpen(false)}
        language={language}
      />

      {/* Footer */}
      <footer className="bg-slate-900 text-slate-400 text-[11px] py-4 px-6 border-t border-slate-800 text-center mt-8">
        <p>
          GraminCare AI (v2: ASHA-Led Registration + Unique ID Network) • Hackathon Simulation Mode • Salted Aadhaar Hashes
        </p>
      </footer>
    </div>
  );
}
