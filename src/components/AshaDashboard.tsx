import React, { useState, useEffect } from 'react';
import { Language, Patient, VillageStats, MedicalHistoryEntry } from '../types';
import { translations } from '../locales/i18n';
import { api } from '../services/api';
import { generateCityCode, getNextPatientId } from '../data/mockData';
import { QRCodeScanner } from './QRCodeScanner';
import {
  UserPlus,
  QrCode,
  AlertTriangle,
  Search,
  CheckCircle2,
  HeartPulse,
  Home,
  ChevronRight,
  X,
  FileSpreadsheet,
  Building2,
  ShieldAlert,
  Download,
  Printer,
  Camera,
  ClipboardList,
  FilePlus,
  PlusCircle,
  Activity,
  Clock,
  ShieldCheck
} from 'lucide-react';
import QRCode from 'qrcode';

interface AshaDashboardProps {
  language: Language;
  onSelectPatient: (patient: Patient) => void;
}

export const AshaDashboard: React.FC<AshaDashboardProps> = ({
  language,
  onSelectPatient
}) => {
  const t = translations[language];

  const [patients, setPatients] = useState<Patient[]>([]);
  const [villageStats, setVillageStats] = useState<VillageStats[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedVillageFilter, setSelectedVillageFilter] = useState('All');
  const [isRegisterModalOpen, setIsRegisterModalOpen] = useState(false);
  const [isQrScannerOpen, setIsQrScannerOpen] = useState(false);
  const [selectedQrPatient, setSelectedQrPatient] = useState<Patient | null>(null);
  const [qrCodeDataUrl, setQrCodeDataUrl] = useState<string>('');
  const [flagModalPatient, setFlagModalPatient] = useState<Patient | null>(null);
  const [urgentReasonInput, setUrgentReasonInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [formError, setFormError] = useState('');

  // Medical History Entry Append Modal State
  const [historyModalPatient, setHistoryModalPatient] = useState<Patient | null>(null);
  const [patientHistoryList, setPatientHistoryList] = useState<MedicalHistoryEntry[]>([]);
  const [isSubmittingHistory, setIsSubmittingHistory] = useState(false);
  const [historySuccessMsg, setHistorySuccessMsg] = useState('');
  const [historyFormData, setHistoryFormData] = useState({
    bpSystolic: 120,
    bpDiastolic: 80,
    bloodSugar: 110,
    pulse: 72,
    temperature: 98.6,
    spO2: 98,
    medications: '',
    conditions: '',
    notes: '',
    loggedByName: 'Lakshmi Devi (ASHA Worker)'
  });

  // New Resident Registration Form State
  const [formData, setFormData] = useState({
    fullName: '',
    aadhaarNumber: '',
    phoneNumber: '',
    bloodGroup: 'O+',
    cityTown: 'Mangalore',
    villageName: 'Ganjimutt',
    address: '',
    bpSystolic: 120,
    bpDiastolic: 80,
    bloodSugar: 110,
    knownConditions: '',
    ongoingMedications: ''
  });

  const loadData = async () => {
    setIsLoading(true);
    try {
      const pts = await api.getPatients();
      setPatients(pts);
      const analytics = await api.getAnalytics();
      setVillageStats(analytics.villageStats || []);
    } catch (err) {
      console.error('Failed to load ASHA data:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  // Filter patients by search & village
  const filteredPatients = patients.filter((p) => {
    const matchesSearch =
      p.fullName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      p.id.toLowerCase().includes(searchQuery.toLowerCase()) ||
      p.aadhaarLast4.includes(searchQuery);

    const matchesVillage =
      selectedVillageFilter === 'All' || p.villageName.toLowerCase() === selectedVillageFilter.toLowerCase();

    return matchesSearch && matchesVillage;
  });

  // Generate QR image when patient selected
  const handleOpenQrModal = async (patient: Patient) => {
    setSelectedQrPatient(patient);
    try {
      // Encodes ONLY Unique ID e.g. MNG01 for security
      const url = await QRCode.toDataURL(patient.id, { margin: 2, width: 220 });
      setQrCodeDataUrl(url);
    } catch (err) {
      console.error('Failed to generate QR:', err);
    }
  };

  const handleOpenHistoryModal = async (patient: Patient) => {
    setHistoryModalPatient(patient);
    setHistorySuccessMsg('');
    setHistoryFormData({
      bpSystolic: patient.latestVitals?.bpSystolic || 120,
      bpDiastolic: patient.latestVitals?.bpDiastolic || 80,
      bloodSugar: patient.latestVitals?.bloodSugar || 110,
      pulse: patient.latestVitals?.pulse || 72,
      temperature: patient.latestVitals?.temperature || 98.6,
      spO2: patient.latestVitals?.spO2 || 98,
      medications: patient.currentMedications ? patient.currentMedications.join(', ') : '',
      conditions: patient.conditions ? patient.conditions.join(', ') : '',
      notes: '',
      loggedByName: 'Lakshmi Devi (ASHA Worker)'
    });
    try {
      const res = await api.getPatientById(patient.id, 'Lakshmi Devi (ASHA Worker)', 'ASHA');
      setPatientHistoryList(res.history || []);
    } catch (err) {
      console.error('Error fetching patient history:', err);
      setPatientHistoryList([]);
    }
  };

  const handleAddMedicalHistorySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!historyModalPatient) return;

    setIsSubmittingHistory(true);
    setHistorySuccessMsg('');
    try {
      const res = await api.addMedicalHistory(historyModalPatient.id, {
        vitals: {
          bpSystolic: Number(historyFormData.bpSystolic) || undefined,
          bpDiastolic: Number(historyFormData.bpDiastolic) || undefined,
          bloodSugar: Number(historyFormData.bloodSugar) || undefined,
          pulse: Number(historyFormData.pulse) || undefined,
          temperature: Number(historyFormData.temperature) || undefined,
          spO2: Number(historyFormData.spO2) || undefined
        },
        medications: historyFormData.medications ? historyFormData.medications.split(',').map((s) => s.trim()).filter(Boolean) : [],
        conditions: historyFormData.conditions ? historyFormData.conditions.split(',').map((s) => s.trim()).filter(Boolean) : [],
        notes: historyFormData.notes || 'Vitals & clinical observations recorded during field visit',
        loggedByRole: 'ASHA',
        loggedByName: historyFormData.loggedByName || 'Lakshmi Devi (ASHA Worker)'
      });

      if (res.success) {
        setHistorySuccessMsg('Medical history entry appended to audit trail successfully!');
        setPatientHistoryList(res.history || []);
        setHistoryFormData((prev) => ({ ...prev, notes: '' }));
        await loadData();
      }
    } catch (err) {
      console.error('Failed to append medical history:', err);
    } finally {
      setIsSubmittingHistory(false);
    }
  };

  const handleRegisterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');

    const cleanAadhaar = formData.aadhaarNumber.replace(/\D/g, '');
    if (!formData.fullName.trim()) {
      setFormError('Full Name is required.');
      return;
    }
    if (!cleanAadhaar || cleanAadhaar.length !== 12) {
      setFormError('A valid 12-digit Aadhaar Card Number is mandatory for registration.');
      return;
    }
    if (!formData.cityTown.trim()) {
      setFormError('City / Town is required.');
      return;
    }
    if (!formData.villageName.trim()) {
      setFormError('Village Name is required.');
      return;
    }

    setIsLoading(true);
    try {
      const res = await api.registerResident({
        fullName: formData.fullName.trim(),
        aadhaarNumber: cleanAadhaar,
        phoneNumber: formData.phoneNumber ? formData.phoneNumber.replace(/\D/g, '') : '9876543210',
        bloodGroup: formData.bloodGroup,
        cityTown: formData.cityTown.trim(),
        villageName: formData.villageName.trim(),
        address: formData.address || `${formData.villageName.trim()}, ${formData.cityTown.trim()}`,
        vitals: {
          bpSystolic: Number(formData.bpSystolic) || 120,
          bpDiastolic: Number(formData.bpDiastolic) || 80,
          bloodSugar: Number(formData.bloodSugar) || 110,
          pulse: 76,
          temperature: 98.4,
          spO2: 98
        },
        conditions: formData.knownConditions ? formData.knownConditions.split(',').map((s) => s.trim()) : [],
        currentMedications: formData.ongoingMedications ? formData.ongoingMedications.split(',').map((s) => s.trim()) : [],
        ashaName: 'Lakshmi Devi'
      });

      if (res.success && res.patient) {
        setIsRegisterModalOpen(false);
        setFormData({
          fullName: '',
          aadhaarNumber: '',
          phoneNumber: '',
          bloodGroup: 'O+',
          cityTown: 'Mangalore',
          villageName: 'Ganjimutt',
          address: '',
          bpSystolic: 120,
          bpDiastolic: 80,
          bloodSugar: 110,
          knownConditions: '',
          ongoingMedications: ''
        });
        setFormError('');
        await loadData();
        handleOpenQrModal(res.patient);
      } else {
        setFormError(res.error || 'Registration failed');
      }
    } catch (err: any) {
      console.error('Registration failed:', err);
      setFormError(err.message || 'Registration failed. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleToggleUrgentFlag = async () => {
    if (!flagModalPatient) return;
    try {
      const newStatus = !flagModalPatient.isFlaggedUrgent;
      await api.toggleFlagUrgent(flagModalPatient.id, newStatus, urgentReasonInput, 'Lakshmi Devi (ASHA)');
      setFlagModalPatient(null);
      setUrgentReasonInput('');
      await loadData();
    } catch (err) {
      console.error('Failed to toggle urgent flag:', err);
    }
  };

  const totalRegisteredHouseholds = villageStats.reduce((acc, curr) => acc + (curr.registeredHouseholds || 0), 0);
  const totalEstimatedHouseholds = villageStats.reduce((acc, curr) => acc + (curr.estimatedHouseholds || 0), 0);
  const overallCoveragePercentage = totalEstimatedHouseholds > 0
    ? Number(((totalRegisteredHouseholds / totalEstimatedHouseholds) * 100).toFixed(1))
    : 0;

  return (
    <div className="space-y-6">
      
      {/* Top Banner & Village Registration Coverage Drive */}
      <div className="bg-gradient-to-r from-emerald-900 via-emerald-800 to-teal-900 text-white rounded-2xl p-6 shadow-lg border border-emerald-800 space-y-5">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <Home className="w-5 h-5 text-emerald-400" />
              <h2 className="text-xl font-bold">{t.ashaDashboardTitle}</h2>
            </div>
            <p className="text-xs text-emerald-200">
              Proactive village-wide health drive • Smt. Lakshmi Devi (ASHA Worker - Mangalore/Ganjimutt Cluster)
            </p>
          </div>
          <button
            onClick={() => setIsRegisterModalOpen(true)}
            className="bg-emerald-500 hover:bg-emerald-400 text-emerald-950 font-bold px-4 py-2.5 rounded-xl text-sm transition shadow flex items-center justify-center gap-2 shrink-0"
          >
            <UserPlus className="w-4 h-4 stroke-[2.5]" />
            <span>{t.registerNewResident}</span>
          </button>
        </div>

        {/* Overall Cluster Registration Coverage Bar */}
        <div className="bg-emerald-950/80 rounded-xl p-4 border border-emerald-700/60 space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <span className="text-xs font-bold uppercase tracking-wider text-emerald-300 flex items-center gap-1.5">
                <Activity className="w-4 h-4 text-emerald-400" />
                <span>ASHA Cluster Registration Coverage Metric</span>
              </span>
              <p className="text-[11px] text-emerald-200 mt-0.5">
                Door-to-door e-KYC registration progress across assigned villages
              </p>
            </div>
            <div className="flex items-center gap-2">
              <span className="bg-emerald-800/80 border border-emerald-600 text-emerald-100 font-bold px-3 py-1 rounded-lg text-xs font-mono">
                {totalRegisteredHouseholds} / {totalEstimatedHouseholds} Households
              </span>
              <span className="bg-emerald-400 text-emerald-950 font-extrabold px-3 py-1 rounded-lg text-xs font-mono">
                {overallCoveragePercentage}% Complete
              </span>
            </div>
          </div>

          {/* Master Progress Bar with Ticks */}
          <div className="space-y-1">
            <div className="relative w-full bg-emerald-900/90 rounded-full h-4 overflow-hidden p-0.5 border border-emerald-700 shadow-inner">
              <div
                className="bg-gradient-to-r from-emerald-400 via-teal-300 to-emerald-200 h-full rounded-full transition-all duration-700 shadow"
                style={{ width: `${Math.min(100, overallCoveragePercentage)}%` }}
              ></div>
            </div>
            <div className="flex justify-between text-[10px] text-emerald-300/80 px-1 font-mono">
              <span>0%</span>
              <span>25%</span>
              <span>50%</span>
              <span>75%</span>
              <span>100% Target</span>
            </div>
          </div>
        </div>

        {/* Per-Village Registration Coverage Progress Metric */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {villageStats.map((stat, idx) => {
            const villagePatients = patients.filter(
              (p) => p.villageName?.toLowerCase() === stat.villageName?.toLowerCase()
            );
            const urgentCount = villagePatients.filter((p) => p.isFlaggedUrgent).length;
            const remainingHH = Math.max(0, stat.estimatedHouseholds - stat.registeredHouseholds);
            const coveragePct = stat.estimatedHouseholds > 0
              ? Number(((stat.registeredHouseholds / stat.estimatedHouseholds) * 100).toFixed(1))
              : stat.coveragePercentage || 0;

            return (
              <div key={idx} className="bg-emerald-950/60 rounded-xl p-4 border border-emerald-700/50 space-y-2.5">
                <div className="flex justify-between items-center text-xs">
                  <span className="font-bold text-emerald-200 flex items-center gap-1.5">
                    <Building2 className="w-4 h-4 text-emerald-400" />
                    {stat.villageName} ({stat.cityTown})
                  </span>
                  <span className="bg-emerald-800 text-emerald-100 font-bold px-2.5 py-0.5 rounded-full text-[11px] font-mono">
                    {coveragePct}% Covered
                  </span>
                </div>
                
                {/* Per-Village Progress Bar */}
                <div className="w-full bg-emerald-900/80 rounded-full h-3 overflow-hidden p-0.5 border border-emerald-700/60">
                  <div
                    className="bg-gradient-to-r from-emerald-400 to-teal-300 h-full rounded-full transition-all duration-500"
                    style={{ width: `${Math.min(100, coveragePct)}%` }}
                  ></div>
                </div>

                <div className="flex justify-between items-center text-[11px] text-emerald-300">
                  <span>
                    <strong>{stat.registeredHouseholds}</strong> / {stat.estimatedHouseholds} {t.householdsRegistered}
                  </span>
                  <span className="text-emerald-200/90 font-medium">
                    {remainingHH > 0 ? `${remainingHH} HH Remaining` : '100% Registered'}
                  </span>
                </div>

                <div className="flex items-center justify-between text-[10px] text-emerald-200/80 pt-1 border-t border-emerald-800/60">
                  <span>Registered Residents: <strong className="text-emerald-100">{villagePatients.length}</strong></span>
                  {urgentCount > 0 && (
                    <span className="text-amber-300 font-bold flex items-center gap-1">
                      <AlertTriangle className="w-3 h-3 text-amber-400" />
                      {urgentCount} Urgent
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Directory & Controls Header */}
      <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-5">
        <div className="flex flex-col sm:flex-row items-center justify-between gap-3 mb-4">
          <div className="flex items-center gap-2 w-full sm:w-auto">
            <div className="relative w-full sm:w-80">
              <Search className="w-4 h-4 absolute left-3 top-3 text-slate-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={t.search}
                className="w-full pl-9 pr-3.5 py-2 text-xs rounded-xl border border-slate-200 outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </div>
            
            <button
              onClick={() => setIsQrScannerOpen(true)}
              className="px-3.5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold transition shadow flex items-center gap-1.5 whitespace-nowrap"
              title="Scan Resident Pass with Camera"
            >
              <Camera className="w-4 h-4" />
              <span>Scan QR Pass</span>
            </button>

            <button
              onClick={() => {
                if (patients.length > 0) {
                  handleOpenHistoryModal(patients[0]);
                }
              }}
              className="px-3.5 py-2 bg-emerald-900 hover:bg-emerald-950 text-white rounded-xl text-xs font-bold transition shadow flex items-center gap-1.5 whitespace-nowrap"
              title="Append new medical history record for a resident"
            >
              <FilePlus className="w-4 h-4 text-emerald-400" />
              <span>+ Append Medical Log</span>
            </button>
          </div>

          <div className="flex items-center gap-2 w-full sm:w-auto">
            <span className="text-xs font-semibold text-slate-600">Village:</span>
            <select
              value={selectedVillageFilter}
              onChange={(e) => setSelectedVillageFilter(e.target.value)}
              className="px-3 py-1.5 rounded-xl border border-slate-200 text-xs font-medium outline-none focus:ring-2 focus:ring-emerald-500 bg-slate-50"
            >
              <option value="All">All Villages</option>
              <option value="Ganjimutt">Ganjimutt</option>
              <option value="Gorur">Gorur</option>
            </select>
          </div>
        </div>

        {/* Directory Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-2 gap-4">
          {filteredPatients.map((patient) => (
            <div
              key={patient.id}
              className={`p-4 rounded-2xl border transition-all hover:shadow-md ${
                patient.isFlaggedUrgent
                  ? 'bg-rose-50/70 border-rose-300'
                  : 'bg-white border-slate-200 hover:border-emerald-300'
              }`}
            >
              <div className="flex items-start justify-between gap-3 mb-3">
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="font-bold text-slate-900 text-sm">{patient.fullName}</h3>
                    <span className="bg-emerald-100 text-emerald-800 text-[10px] font-mono font-bold px-2 py-0.5 rounded-md border border-emerald-200">
                      ID: {patient.id}
                    </span>
                    {patient.isFlaggedUrgent && (
                      <span className="bg-rose-600 text-white text-[10px] font-bold px-2 py-0.5 rounded-full flex items-center gap-1 animate-pulse">
                        <AlertTriangle className="w-3 h-3" />
                        Urgent Flag
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-slate-500 mt-0.5">
                    {patient.villageName}, {patient.cityTown} • Blood: <strong className="text-slate-800">{patient.bloodGroup}</strong>
                  </p>
                </div>

                <button
                  onClick={() => handleOpenQrModal(patient)}
                  className="p-2 bg-slate-100 hover:bg-emerald-100 text-slate-700 hover:text-emerald-900 rounded-xl transition border border-slate-200"
                  title={t.myQrCode}
                >
                  <QrCode className="w-5 h-5" />
                </button>
              </div>

              {/* Vitals Summary */}
              {patient.latestVitals && (
                <div className="grid grid-cols-3 gap-2 bg-slate-50 p-2.5 rounded-xl border border-slate-100 text-center text-[11px] mb-3">
                  <div>
                    <span className="text-slate-400 block text-[10px]">BP</span>
                    <span className="font-bold text-slate-800">{patient.latestVitals.bpSystolic}/{patient.latestVitals.bpDiastolic}</span>
                  </div>
                  <div>
                    <span className="text-slate-400 block text-[10px]">Sugar</span>
                    <span className={`font-bold ${(patient.latestVitals.bloodSugar || 0) > 200 ? 'text-rose-600' : 'text-slate-800'}`}>
                      {patient.latestVitals.bloodSugar} mg/dL
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-400 block text-[10px]">Aadhaar</span>
                    <span className="font-mono text-slate-700">..{patient.aadhaarLast4}</span>
                  </div>
                </div>
              )}

              {/* Medications & Conditions */}
              {patient.currentMedications.length > 0 && (
                <p className="text-xs text-slate-600 mb-3 truncate">
                  <strong className="text-slate-700">Meds:</strong> {patient.currentMedications.join(', ')}
                </p>
              )}

              {patient.isFlaggedUrgent && patient.urgentReason && (
                <div className="p-2 bg-rose-100/80 border border-rose-200 text-rose-800 rounded-lg text-xs mb-3 font-medium">
                  <strong>Urgent Reason:</strong> {patient.urgentReason}
                </div>
              )}

              {/* Actions Footer */}
              <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-100">
                <div className="flex items-center gap-1.5">
                  <button
                    onClick={() => {
                      setFlagModalPatient(patient);
                      setUrgentReasonInput(patient.urgentReason || '');
                    }}
                    className={`text-xs font-semibold px-2.5 py-1 rounded-lg transition ${
                      patient.isFlaggedUrgent
                        ? 'bg-rose-100 hover:bg-rose-200 text-rose-800'
                        : 'bg-slate-100 hover:bg-amber-100 text-slate-700 hover:text-amber-900'
                    }`}
                  >
                    {patient.isFlaggedUrgent ? t.unflagUrgent : t.flagUrgent}
                  </button>

                  <button
                    onClick={() => handleOpenHistoryModal(patient)}
                    className="text-xs font-bold px-2.5 py-1 bg-emerald-100 hover:bg-emerald-200 text-emerald-900 rounded-lg transition flex items-center gap-1"
                    title="Append new vitals or medical history entry"
                  >
                    <FilePlus className="w-3.5 h-3.5 text-emerald-700" />
                    <span>+ Log Entry</span>
                  </button>
                </div>

                <button
                  onClick={() => onSelectPatient(patient)}
                  className="text-xs font-bold text-slate-700 hover:text-emerald-800 flex items-center gap-1 hover:underline"
                >
                  <span>{t.baselineHistory}</span>
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* MODAL: Proactive Resident Registration */}
      {isRegisterModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl shadow-xl max-w-lg w-full overflow-hidden border border-slate-100 my-8">
            <div className="bg-emerald-900 text-white px-6 py-4 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <UserPlus className="w-5 h-5 text-emerald-400" />
                <h3 className="font-bold text-base">{t.registerNewResident}</h3>
              </div>
              <button onClick={() => setIsRegisterModalOpen(false)} className="p-1 hover:bg-emerald-800 rounded-lg text-emerald-200">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleRegisterSubmit} className="p-6 space-y-4 max-h-[80vh] overflow-y-auto">
              {formError && (
                <div className="p-3 bg-rose-50 border border-rose-200 text-rose-700 text-xs rounded-xl font-medium flex items-center gap-2">
                  <ShieldAlert className="w-4 h-4 shrink-0 text-rose-600" />
                  <span>{formError}</span>
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">{t.fullName} *</label>
                <input
                  type="text"
                  required
                  value={formData.fullName}
                  onChange={(e) => setFormData({ ...formData, fullName: e.target.value })}
                  placeholder="e.g. Parvathi H."
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs focus:ring-2 focus:ring-emerald-500 outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    {t.aadhaarNumber} <span className="text-rose-600 font-bold">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    minLength={12}
                    maxLength={12}
                    value={formData.aadhaarNumber}
                    onChange={(e) => setFormData({ ...formData, aadhaarNumber: e.target.value.replace(/\D/g, '') })}
                    placeholder="12 digit number (Mandatory)"
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs font-mono focus:ring-2 focus:ring-emerald-500 outline-none"
                  />
                  <span className="text-[10px] text-slate-500 mt-0.5 block">Required for SHA-256 e-KYC hash</span>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">{t.phone}</label>
                  <input
                    type="text"
                    value={formData.phoneNumber}
                    onChange={(e) => setFormData({ ...formData, phoneNumber: e.target.value })}
                    placeholder="10 digit phone"
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs focus:ring-2 focus:ring-emerald-500 outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">{t.bloodGroup}</label>
                  <select
                    value={formData.bloodGroup}
                    onChange={(e) => setFormData({ ...formData, bloodGroup: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs focus:ring-2 focus:ring-emerald-500 outline-none bg-white"
                  >
                    {['O+', 'O-', 'A+', 'A-', 'B+', 'B-', 'AB+', 'AB-'].map((bg) => (
                      <option key={bg} value={bg}>{bg}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <div className="flex justify-between items-center mb-1">
                    <label className="text-xs font-semibold text-slate-700">{t.cityTown} *</label>
                    <span className="text-[10px] bg-emerald-100 text-emerald-800 font-mono px-1.5 py-0.5 rounded font-bold">
                      Assigned ID: {getNextPatientId(formData.cityTown, patients)}
                    </span>
                  </div>
                  <input
                    type="text"
                    required
                    value={formData.cityTown}
                    onChange={(e) => setFormData({ ...formData, cityTown: e.target.value })}
                    placeholder="Mangalore"
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs focus:ring-2 focus:ring-emerald-500 outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">{t.village} *</label>
                  <input
                    type="text"
                    required
                    value={formData.villageName}
                    onChange={(e) => setFormData({ ...formData, villageName: e.target.value })}
                    placeholder="Ganjimutt"
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs focus:ring-2 focus:ring-emerald-500 outline-none"
                  />
                </div>
              </div>

              {/* Baseline Vitals Section */}
              <div className="p-3.5 bg-emerald-50/80 border border-emerald-200 rounded-xl space-y-3">
                <h4 className="text-xs font-bold text-emerald-900 flex items-center gap-1.5">
                  <HeartPulse className="w-4 h-4 text-emerald-700" />
                  {t.baselineHistory} (Recorded at Registration)
                </h4>
                <div className="grid grid-cols-3 gap-2 text-xs">
                  <div>
                    <label className="block text-[11px] text-slate-600 mb-0.5">BP Systolic</label>
                    <input
                      type="number"
                      value={formData.bpSystolic}
                      onChange={(e) => setFormData({ ...formData, bpSystolic: Number(e.target.value) })}
                      className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] text-slate-600 mb-0.5">BP Diastolic</label>
                    <input
                      type="number"
                      value={formData.bpDiastolic}
                      onChange={(e) => setFormData({ ...formData, bpDiastolic: Number(e.target.value) })}
                      className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] text-slate-600 mb-0.5">Blood Sugar</label>
                    <input
                      type="number"
                      value={formData.bloodSugar}
                      onChange={(e) => setFormData({ ...formData, bloodSugar: Number(e.target.value) })}
                      className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white"
                    />
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">{t.knownConditions}</label>
                <input
                  type="text"
                  value={formData.knownConditions}
                  onChange={(e) => setFormData({ ...formData, knownConditions: e.target.value })}
                  placeholder="e.g. Diabetes, Hypertension (comma separated)"
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs focus:ring-2 focus:ring-emerald-500 outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">{t.ongoingMedications}</label>
                <input
                  type="text"
                  value={formData.ongoingMedications}
                  onChange={(e) => setFormData({ ...formData, ongoingMedications: e.target.value })}
                  placeholder="e.g. Metformin 500mg, Amlodipine 5mg"
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs focus:ring-2 focus:ring-emerald-500 outline-none"
                />
              </div>

              <div className="pt-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsRegisterModalOpen(false)}
                  className="px-4 py-2 bg-slate-100 text-slate-700 rounded-xl text-xs font-semibold hover:bg-slate-200"
                >
                  {t.cancel}
                </button>
                <button
                  type="submit"
                  disabled={isLoading}
                  className="px-5 py-2 bg-emerald-600 text-white rounded-xl text-xs font-bold hover:bg-emerald-700 shadow"
                >
                  {isLoading ? t.loading : t.save}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: QR Health Pass Card View */}
      {selectedQrPatient && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4">
          <div className="bg-white rounded-2xl shadow-xl max-w-sm w-full overflow-hidden border border-slate-100 text-center">
            <div className="bg-emerald-900 text-white px-5 py-3.5 flex items-center justify-between">
              <h3 className="font-bold text-sm">{t.myQrCode}</h3>
              <button onClick={() => setSelectedQrPatient(null)} className="p-1 hover:bg-emerald-800 rounded text-emerald-200">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-6 space-y-4">
              <div className="p-4 bg-emerald-50 rounded-2xl border border-emerald-200 inline-block shadow-inner">
                {qrCodeDataUrl ? (
                  <img src={qrCodeDataUrl} alt="QR Health Pass" className="w-48 h-48 mx-auto" />
                ) : (
                  <div className="w-48 h-48 flex items-center justify-center text-xs text-slate-400">Generating QR...</div>
                )}
              </div>

              <div>
                <span className="bg-emerald-100 text-emerald-900 font-mono font-extrabold px-3 py-1 rounded-full text-base border border-emerald-300">
                  {selectedQrPatient.id}
                </span>
                <h4 className="text-base font-bold text-slate-900 mt-2">{selectedQrPatient.fullName}</h4>
                <p className="text-xs text-slate-500">
                  {selectedQrPatient.villageName}, {selectedQrPatient.cityTown} • Blood: <strong>{selectedQrPatient.bloodGroup}</strong>
                </p>
              </div>

              <div className="p-3 bg-amber-50 border border-amber-200 rounded-xl text-[11px] text-amber-800 text-left">
                {t.showAtHospital}
              </div>

              <div className="pt-2 flex justify-center gap-2">
                <button
                  onClick={() => window.print()}
                  className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-xl flex items-center gap-1.5 shadow"
                >
                  <Printer className="w-4 h-4" />
                  <span>{t.printOrSaveQr}</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: Flag Urgent Case */}
      {flagModalPatient && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4">
          <div className="bg-white rounded-2xl shadow-xl max-w-md w-full p-6 border border-slate-100">
            <h3 className="font-bold text-base text-slate-900 mb-2 flex items-center gap-2">
              <ShieldAlert className="w-5 h-5 text-rose-600" />
              <span>{t.flagUrgent} — {flagModalPatient.fullName} ({flagModalPatient.id})</span>
            </h3>

            <p className="text-xs text-slate-600 mb-4">
              Flagging an urgent case highlights this resident in ASHA and Hospital staff dashboards so immediate care can be routed.
            </p>

            <textarea
              rows={3}
              value={urgentReasonInput}
              onChange={(e) => setUrgentReasonInput(e.target.value)}
              placeholder="e.g. Blood sugar 280 mg/dL, severe chest tightness reported during home visit"
              className="w-full p-3 rounded-xl border border-slate-300 text-xs focus:ring-2 focus:ring-rose-500 outline-none mb-4"
            />

            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setFlagModalPatient(null)}
                className="px-4 py-2 bg-slate-100 text-slate-700 rounded-xl text-xs font-semibold hover:bg-slate-200"
              >
                {t.cancel}
              </button>
              <button
                type="button"
                onClick={handleToggleUrgentFlag}
                className="px-4 py-2 bg-rose-600 text-white rounded-xl text-xs font-bold hover:bg-rose-700 shadow"
              >
                {flagModalPatient.isFlaggedUrgent ? t.unflagUrgent : t.flagUrgent}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: Append Medical History Entry (Audit-Trailed) */}
      {historyModalPatient && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl shadow-xl max-w-2xl w-full border border-slate-100 overflow-hidden my-8">
            <div className="bg-emerald-900 text-white px-6 py-4 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <FilePlus className="w-5 h-5 text-emerald-400" />
                <h3 className="font-bold text-base">Append Medical History Entry (Audit-Trailed)</h3>
              </div>
              <button
                onClick={() => setHistoryModalPatient(null)}
                className="p-1 hover:bg-emerald-800 rounded text-emerald-200 transition"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-5 max-h-[82vh] overflow-y-auto">
              {/* Resident Overview Banner */}
              <div className="p-4 bg-emerald-50/80 border border-emerald-200 rounded-xl flex flex-wrap items-center justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <h4 className="font-bold text-slate-900 text-base">{historyModalPatient.fullName}</h4>
                    <span className="bg-emerald-200 text-emerald-950 font-mono font-bold px-2 py-0.5 rounded text-xs">
                      ID: {historyModalPatient.id}
                    </span>
                  </div>
                  <p className="text-xs text-slate-600 mt-0.5">
                    {historyModalPatient.villageName}, {historyModalPatient.cityTown} • Blood Group: <strong className="text-slate-800">{historyModalPatient.bloodGroup}</strong>
                  </p>
                </div>

                {/* Patient Selector Dropdown in Modal */}
                <div className="flex items-center gap-1.5 text-xs">
                  <span className="text-slate-500 font-semibold">Switch Resident:</span>
                  <select
                    value={historyModalPatient.id}
                    onChange={(e) => {
                      const found = patients.find((p) => p.id === e.target.value);
                      if (found) handleOpenHistoryModal(found);
                    }}
                    className="px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white font-medium text-slate-800 text-xs outline-none focus:ring-2 focus:ring-emerald-500"
                  >
                    {patients.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.fullName} ({p.id})
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {historySuccessMsg && (
                <div className="p-3 bg-emerald-100 border border-emerald-300 text-emerald-900 text-xs rounded-xl font-medium flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4 text-emerald-700 shrink-0" />
                  <span>{historySuccessMsg}</span>
                </div>
              )}

              {/* Form to Append New Entry */}
              <form onSubmit={handleAddMedicalHistorySubmit} className="space-y-4 pt-1">
                <div className="border-b border-slate-100 pb-2">
                  <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wider flex items-center gap-1.5">
                    <HeartPulse className="w-4 h-4 text-emerald-600" />
                    <span>New Visit Vitals & Clinical Record</span>
                  </h4>
                  <p className="text-[11px] text-slate-500">Record updated vitals, observations, and prescriptions for this resident.</p>
                </div>

                {/* Vitals Grid */}
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 p-3.5 bg-slate-50 border border-slate-200 rounded-xl">
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-700 mb-1">BP Systolic (mmHg)</label>
                    <input
                      type="number"
                      value={historyFormData.bpSystolic}
                      onChange={(e) => setHistoryFormData({ ...historyFormData, bpSystolic: e.target.value })}
                      className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs font-mono outline-none focus:ring-2 focus:ring-emerald-500"
                      placeholder="120"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-700 mb-1">BP Diastolic (mmHg)</label>
                    <input
                      type="number"
                      value={historyFormData.bpDiastolic}
                      onChange={(e) => setHistoryFormData({ ...historyFormData, bpDiastolic: e.target.value })}
                      className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs font-mono outline-none focus:ring-2 focus:ring-emerald-500"
                      placeholder="80"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-700 mb-1">Blood Sugar (mg/dL)</label>
                    <input
                      type="number"
                      value={historyFormData.bloodSugar}
                      onChange={(e) => setHistoryFormData({ ...historyFormData, bloodSugar: e.target.value })}
                      className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs font-mono outline-none focus:ring-2 focus:ring-emerald-500"
                      placeholder="110"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-700 mb-1">Pulse Rate (bpm)</label>
                    <input
                      type="number"
                      value={historyFormData.pulse}
                      onChange={(e) => setHistoryFormData({ ...historyFormData, pulse: e.target.value })}
                      className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs font-mono outline-none focus:ring-2 focus:ring-emerald-500"
                      placeholder="72"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-700 mb-1">Temperature (°F)</label>
                    <input
                      type="number"
                      step="0.1"
                      value={historyFormData.temperature}
                      onChange={(e) => setHistoryFormData({ ...historyFormData, temperature: e.target.value })}
                      className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs font-mono outline-none focus:ring-2 focus:ring-emerald-500"
                      placeholder="98.6"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-700 mb-1">SpO2 (%)</label>
                    <input
                      type="number"
                      value={historyFormData.spO2}
                      onChange={(e) => setHistoryFormData({ ...historyFormData, spO2: e.target.value })}
                      className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs font-mono outline-none focus:ring-2 focus:ring-emerald-500"
                      placeholder="98"
                    />
                  </div>
                </div>

                {/* Prescriptions & Conditions */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Prescriptions / Active Medications</label>
                    <input
                      type="text"
                      value={historyFormData.medications}
                      onChange={(e) => setHistoryFormData({ ...historyFormData, medications: e.target.value })}
                      placeholder="e.g. Paracetamol 650mg BD, Amlodipine 5mg"
                      className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs outline-none focus:ring-2 focus:ring-emerald-500"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Diagnosed / Known Conditions</label>
                    <input
                      type="text"
                      value={historyFormData.conditions}
                      onChange={(e) => setHistoryFormData({ ...historyFormData, conditions: e.target.value })}
                      placeholder="e.g. Diabetes, Hypertension"
                      className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs outline-none focus:ring-2 focus:ring-emerald-500"
                    />
                  </div>
                </div>

                {/* Notes & Staff info */}
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Clinical / Home Visit Notes *</label>
                  <textarea
                    rows={2}
                    required
                    value={historyFormData.notes}
                    onChange={(e) => setHistoryFormData({ ...historyFormData, notes: e.target.value })}
                    placeholder="Describe resident status, symptoms observed, or advice provided during home visit..."
                    className="w-full p-2.5 rounded-xl border border-slate-300 text-xs outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>

                <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-2 border-t border-slate-100">
                  <div className="w-full sm:w-auto text-xs text-slate-500">
                    <span>Authorized Staff: </span>
                    <strong className="text-slate-800">{historyFormData.loggedByName}</strong>
                  </div>

                  <div className="flex items-center gap-2 w-full sm:w-auto justify-end">
                    <button
                      type="button"
                      onClick={() => setHistoryModalPatient(null)}
                      className="px-4 py-2 bg-slate-100 text-slate-700 rounded-xl text-xs font-semibold hover:bg-slate-200 transition"
                    >
                      Close
                    </button>
                    <button
                      type="submit"
                      disabled={isSubmittingHistory}
                      className="px-5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold shadow transition flex items-center gap-1.5"
                    >
                      <PlusCircle className="w-4 h-4" />
                      <span>{isSubmittingHistory ? 'Appending Entry...' : 'Append Entry to Audit Trail'}</span>
                    </button>
                  </div>
                </div>
              </form>

              {/* Standing History Log Timeline */}
              <div className="pt-4 border-t border-slate-200">
                <h4 className="text-xs font-bold text-slate-800 mb-3 flex items-center gap-1.5">
                  <Clock className="w-4 h-4 text-emerald-600" />
                  <span>Audit-Trailed History Log ({patientHistoryList.length} entries)</span>
                </h4>

                <div className="space-y-2.5 max-h-56 overflow-y-auto pr-1">
                  {patientHistoryList.map((entry, idx) => (
                    <div key={idx} className="p-3 bg-slate-50 border border-slate-200 rounded-xl text-xs space-y-1.5">
                      <div className="flex justify-between items-center text-[10px] text-slate-500 font-medium">
                        <span className="flex items-center gap-1">
                          <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                          Logged by <strong>{entry.loggedByName}</strong> ({entry.loggedByRole})
                        </span>
                        <span>{new Date(entry.timestamp).toLocaleString()}</span>
                      </div>

                      {entry.vitals && (
                        <div className="flex flex-wrap gap-3 font-semibold text-slate-800 text-[11px] bg-white p-2 rounded-lg border border-slate-100">
                          {entry.vitals.bpSystolic && <span>BP: {entry.vitals.bpSystolic}/{entry.vitals.bpDiastolic} mmHg</span>}
                          {entry.vitals.bloodSugar && <span>Sugar: {entry.vitals.bloodSugar} mg/dL</span>}
                          {entry.vitals.pulse && <span>Pulse: {entry.vitals.pulse} bpm</span>}
                          {entry.vitals.temperature && <span>Temp: {entry.vitals.temperature}°F</span>}
                          {entry.vitals.spO2 && <span>SpO2: {entry.vitals.spO2}%</span>}
                        </div>
                      )}

                      {entry.medications && entry.medications.length > 0 && (
                        <p className="text-[11px] text-emerald-800 font-medium">
                          <strong>Prescriptions:</strong> {entry.medications.join(', ')}
                        </p>
                      )}

                      <p className="text-slate-700 text-xs font-medium">{entry.notes}</p>
                    </div>
                  ))}
                  {patientHistoryList.length === 0 && (
                    <p className="text-xs text-slate-400 italic text-center py-4">No medical history entries logged yet.</p>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* QR Code Scanner Camera Modal */}
      <QRCodeScanner
        isOpen={isQrScannerOpen}
        onClose={() => setIsQrScannerOpen(false)}
        roleTitle="ASHA Field Worker"
        onScanSuccess={(_scannedId, patient) => {
          if (patient) {
            onSelectPatient(patient);
          }
        }}
        onSelectPatientDetail={(patient) => {
          onSelectPatient(patient);
        }}
      />

    </div>
  );
};
