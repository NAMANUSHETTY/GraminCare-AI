import React, { useState, useEffect } from 'react';
import { Language, Facility, Patient, MedicalHistoryEntry } from '../types';
import { translations } from '../locales/i18n';
import { api } from '../services/api';
import { QRCodeScanner } from './QRCodeScanner';
import {
  Stethoscope,
  QrCode,
  Search,
  CheckCircle2,
  Clock,
  UserX,
  Activity,
  HeartPulse,
  PlusCircle,
  FileText,
  Building2,
  AlertCircle,
  Camera,
  X,
  FileSpreadsheet
} from 'lucide-react';

interface HospitalDashboardProps {
  language: Language;
}

export const HospitalDashboard: React.FC<HospitalDashboardProps> = ({ language }) => {
  const t = translations[language];

  const [facilities, setFacilities] = useState<Facility[]>([]);
  const [selectedFacilityId, setSelectedFacilityId] = useState<string>('FAC01');
  const [lookupIdInput, setLookupIdInput] = useState<string>('MNG01');
  const [scannedPatient, setScannedPatient] = useState<Patient | null>(null);
  const [patientHistory, setPatientHistory] = useState<MedicalHistoryEntry[]>([]);
  const [isQrScannerOpen, setIsQrScannerOpen] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  // New Visit Note Form
  const [visitNoteText, setVisitNoteText] = useState('');
  const [newBpSystolic, setNewBpSystolic] = useState<number | string>(125);
  const [newBpDiastolic, setNewBpDiastolic] = useState<number | string>(80);
  const [newBloodSugar, setNewBloodSugar] = useState<number | string>(130);
  const [newPulse, setNewPulse] = useState<number | string>(76);
  const [newTemperature, setNewTemperature] = useState<number | string>(98.6);
  const [newSpO2, setNewSpO2] = useState<number | string>(98);
  const [newMeds, setNewMeds] = useState('');
  const [newConditions, setNewConditions] = useState('');
  const [loggedByNameInput, setLoggedByNameInput] = useState('Dr. Suresh Kumar (District Hospital OPD)');

  const loadData = async () => {
    try {
      const facs = await api.getFacilities();
      setFacilities(facs);
    } catch (err) {
      console.error('Failed to load facilities:', err);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const currentFacility = facilities.find((f) => f.id === selectedFacilityId) || facilities[0];

  const handleLookupPatient = async (idToSearch?: string) => {
    const searchId = (idToSearch || lookupIdInput).trim().toUpperCase();
    if (!searchId) return;

    setIsLoading(true);
    setErrorMsg('');
    try {
      const res = await api.getPatientById(searchId, 'Roopa (Receptionist)', 'HOSPITAL');
      if (res.patient) {
        setScannedPatient(res.patient);
        setPatientHistory(res.history || []);
        if (res.patient.latestVitals) {
          setNewBpSystolic(res.patient.latestVitals.bpSystolic || 120);
          setNewBpDiastolic(res.patient.latestVitals.bpDiastolic || 80);
          setNewBloodSugar(res.patient.latestVitals.bloodSugar || 110);
          setNewPulse(res.patient.latestVitals.pulse || 76);
          setNewTemperature(res.patient.latestVitals.temperature || 98.6);
          setNewSpO2(res.patient.latestVitals.spO2 || 98);
        }
        if (res.patient.currentMedications) {
          setNewMeds(res.patient.currentMedications.join(', '));
        }
        if (res.patient.conditions) {
          setNewConditions(res.patient.conditions.join(', '));
        }
      }
    } catch (err: any) {
      setErrorMsg(`No record found for Unique ID "${searchId}". Make sure resident is registered.`);
      setScannedPatient(null);
    } finally {
      setIsLoading(false);
    }
  };

  const handleToggleDoctorStatus = async (doctorId: string, currentStatus: string) => {
    const statuses = ['Available', 'In Procedure', 'On Leave', 'Not Available'];
    const nextIndex = (statuses.indexOf(currentStatus) + 1) % statuses.length;
    const newStatus = statuses[nextIndex];

    try {
      await api.updateDoctorStatus(selectedFacilityId, doctorId, newStatus, 'Roopa (Receptionist)');
      await loadData();
    } catch (err) {
      console.error('Failed to update doctor status:', err);
    }
  };

  const handleAddVisitRecord = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!scannedPatient) return;

    setIsLoading(true);
    try {
      const res = await api.addMedicalHistory(scannedPatient.id, {
        vitals: {
          bpSystolic: Number(newBpSystolic) || undefined,
          bpDiastolic: Number(newBpDiastolic) || undefined,
          bloodSugar: Number(newBloodSugar) || undefined,
          pulse: Number(newPulse) || undefined,
          temperature: Number(newTemperature) || undefined,
          spO2: Number(newSpO2) || undefined
        },
        medications: newMeds ? newMeds.split(',').map((s) => s.trim()).filter(Boolean) : [],
        conditions: newConditions ? newConditions.split(',').map((s) => s.trim()).filter(Boolean) : [],
        notes: visitNoteText || 'OPD Consultation at ' + currentFacility.name,
        loggedByRole: 'HOSPITAL',
        loggedByName: loggedByNameInput || 'District Hospital OPD'
      });

      if (res.success) {
        setScannedPatient(res.patient);
        setPatientHistory(res.history);
        setVisitNoteText('');
        alert('Hospital visit record logged to patient audit trail successfully!');
      }
    } catch (err) {
      console.error('Failed to log visit record:', err);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      
      {/* Top Banner */}
      <div className="bg-gradient-to-r from-slate-900 via-emerald-950 to-slate-900 text-white rounded-2xl p-6 shadow-lg border border-slate-800">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <Building2 className="w-5 h-5 text-emerald-400" />
              <h2 className="text-xl font-bold">{t.hospitalDashboardTitle}</h2>
            </div>
            <p className="text-xs text-slate-300">
              Reception & OPD Facility Control • Immediate Medical Profile Lookup via Standing Unique ID
            </p>
          </div>

          <div className="flex items-center gap-2 bg-slate-800/80 p-2 rounded-xl border border-slate-700">
            <span className="text-xs text-slate-300 font-semibold">Active Facility:</span>
            <select
              value={selectedFacilityId}
              onChange={(e) => setSelectedFacilityId(e.target.value)}
              className="bg-slate-900 text-white px-3 py-1.5 rounded-lg text-xs font-bold border border-slate-600 outline-none"
            >
              {facilities.map((f) => (
                <option key={f.id} value={f.id}>
                  {f.name} ({f.type})
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        {/* LEFT 7 COLS: Instant QR Scanner & Resident Emergency Profile */}
        <div className="lg:col-span-7 space-y-6">
          
          {/* QR Scanner / Unique ID Lookup Card */}
          <div className="bg-white rounded-2xl p-5 shadow-sm border border-slate-200">
            <div className="flex items-center justify-between gap-2 mb-1">
              <h3 className="font-bold text-slate-900 text-sm flex items-center gap-2">
                <QrCode className="w-4 h-4 text-emerald-600" />
                <span>{t.scanPatientQr}</span>
              </h3>

              <button
                onClick={() => setIsQrScannerOpen(true)}
                className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-xl transition shadow flex items-center gap-1.5 animate-pulse"
              >
                <Camera className="w-4 h-4" />
                <span>Open Camera Scanner</span>
              </button>
            </div>
            <p className="text-xs text-slate-500 mb-4">{t.scanQrHelp}</p>

            <div className="flex flex-col sm:flex-row items-center gap-2">
              <div className="relative w-full">
                <Search className="w-4 h-4 absolute left-3 top-3 text-slate-400" />
                <input
                  type="text"
                  value={lookupIdInput}
                  onChange={(e) => setLookupIdInput(e.target.value)}
                  placeholder={t.enterUniqueIdManual}
                  className="w-full pl-9 pr-3.5 py-2.5 rounded-xl border border-slate-300 text-xs font-mono font-bold tracking-wider outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>

              <button
                onClick={() => handleLookupPatient()}
                disabled={isLoading}
                className="w-full sm:w-auto px-5 py-2.5 bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-xs rounded-xl transition shadow flex items-center justify-center gap-1.5 whitespace-nowrap"
              >
                <span>{isLoading ? t.loading : t.lookupRecord}</span>
              </button>
            </div>

            {/* Quick Demo Pre-scanned Buttons */}
            <div className="mt-3 pt-3 border-t border-slate-100 flex flex-wrap items-center gap-2 text-xs">
              <span className="text-[11px] text-slate-500 font-medium">Quick Scan Samples:</span>
              {['MNG01', 'MNG02', 'HSN01', 'HSN02'].map((id) => (
                <button
                  key={id}
                  onClick={() => {
                    setLookupIdInput(id);
                    handleLookupPatient(id);
                  }}
                  className="px-2.5 py-1 bg-emerald-50 hover:bg-emerald-100 text-emerald-900 border border-emerald-200 font-mono font-bold rounded-lg transition"
                >
                  Scan {id}
                </button>
              ))}
            </div>

            {errorMsg && (
              <div className="mt-3 p-3 bg-rose-50 border border-rose-200 text-rose-700 rounded-xl text-xs flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{errorMsg}</span>
              </div>
            )}
          </div>

          {/* INSTANT RESIDENT EMERGENCY PROFILE */}
          {scannedPatient && (
            <div className="bg-white rounded-2xl shadow-sm border border-emerald-300 overflow-hidden">
              <div className="bg-emerald-900 text-white px-5 py-3.5 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Activity className="w-5 h-5 text-emerald-400" />
                  <h3 className="font-bold text-sm">{t.patientInstantProfile}</h3>
                </div>
                <span className="bg-emerald-500 text-emerald-950 font-mono font-extrabold px-2.5 py-0.5 rounded-full text-xs">
                  ID: {scannedPatient.id}
                </span>
              </div>

              <div className="p-5 space-y-5">
                
                {/* Patient Header */}
                <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-100">
                  <div>
                    <h4 className="text-lg font-bold text-slate-900">{scannedPatient.fullName}</h4>
                    <p className="text-xs text-slate-500">
                      {scannedPatient.address} • Phone: <strong className="text-slate-800">{scannedPatient.phoneNumber}</strong>
                    </p>
                  </div>
                  <div className="text-right">
                    <span className="bg-rose-100 text-rose-800 font-extrabold text-sm px-3 py-1 rounded-xl border border-rose-200 inline-block">
                      Blood Group: {scannedPatient.bloodGroup}
                    </span>
                    <p className="text-[10px] text-slate-400 mt-1">Aadhaar Last 4: ..{scannedPatient.aadhaarLast4}</p>
                  </div>
                </div>

                {/* Standing Medical Context Grid */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl">
                    <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block mb-1">
                      {t.knownConditions}
                    </span>
                    {scannedPatient.conditions.length > 0 ? (
                      <div className="flex flex-wrap gap-1">
                        {scannedPatient.conditions.map((c, i) => (
                          <span key={i} className="bg-amber-100 text-amber-900 text-xs font-semibold px-2 py-0.5 rounded-md">
                            {c}
                          </span>
                        ))}
                      </div>
                    ) : (
                      <span className="text-xs text-slate-400">None reported</span>
                    )}
                  </div>

                  <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl">
                    <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block mb-1">
                      {t.ongoingMedications}
                    </span>
                    {scannedPatient.currentMedications.length > 0 ? (
                      <div className="space-y-1">
                        {scannedPatient.currentMedications.map((m, i) => (
                          <div key={i} className="text-xs font-medium text-slate-800 flex items-center gap-1.5">
                            <span className="w-1.5 h-1.5 bg-emerald-500 rounded-full"></span>
                            <span>{m}</span>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <span className="text-xs text-slate-400">No active medications</span>
                    )}
                  </div>
                </div>

                {/* Baseline & Recorded Vitals Timeline */}
                <div>
                  <h5 className="text-xs font-bold text-slate-800 mb-2 flex items-center gap-1.5">
                    <HeartPulse className="w-4 h-4 text-emerald-600" />
                    <span>{t.vitalsHistory} ({patientHistory.length} Entries)</span>
                  </h5>

                  <div className="space-y-2 max-h-52 overflow-y-auto pr-1">
                    {patientHistory.map((h, idx) => (
                      <div key={idx} className="p-3 bg-slate-50 border border-slate-200 rounded-xl text-xs space-y-1.5">
                        <div className="flex justify-between items-center text-[10px] text-slate-500 font-medium">
                          <span>
                            Logged by <strong>{h.loggedByName}</strong> ({h.loggedByRole})
                          </span>
                          <span>{new Date(h.timestamp).toLocaleString()}</span>
                        </div>
                        {h.vitals && (
                          <div className="flex flex-wrap gap-2.5 font-semibold text-slate-800 text-[11px] bg-white p-2 rounded-lg border border-slate-100">
                            {h.vitals.bpSystolic && <span>BP: {h.vitals.bpSystolic}/{h.vitals.bpDiastolic} mmHg</span>}
                            {h.vitals.bloodSugar && <span>Sugar: {h.vitals.bloodSugar} mg/dL</span>}
                            {h.vitals.pulse && <span>Pulse: {h.vitals.pulse} bpm</span>}
                            {h.vitals.temperature && <span>Temp: {h.vitals.temperature}°F</span>}
                            {h.vitals.spO2 && <span>SpO2: {h.vitals.spO2}%</span>}
                          </div>
                        )}
                        {h.medications && h.medications.length > 0 && (
                          <p className="text-[11px] text-emerald-800 font-medium">
                            <strong>Prescribed:</strong> {h.medications.join(', ')}
                          </p>
                        )}
                        <p className="text-slate-700 text-xs">{h.notes}</p>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Form to Log New OPD Visit Note */}
                <div className="pt-3 border-t border-slate-200">
                  <h5 className="text-xs font-bold text-slate-900 mb-2 uppercase tracking-wide flex items-center gap-1.5">
                    <FileSpreadsheet className="w-4 h-4 text-emerald-700" />
                    <span>{t.addVisitRecord} (Audit-Trailed Entry)</span>
                  </h5>
                  <form onSubmit={handleAddVisitRecord} className="space-y-3">
                    <div className="grid grid-cols-3 gap-2 text-xs">
                      <div>
                        <label className="block text-[10px] font-semibold text-slate-600 mb-0.5">BP Systolic</label>
                        <input
                          type="number"
                          value={newBpSystolic}
                          onChange={(e) => setNewBpSystolic(e.target.value)}
                          className="w-full p-2 rounded-lg border border-slate-300 text-xs font-mono"
                          placeholder="120"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] font-semibold text-slate-600 mb-0.5">BP Diastolic</label>
                        <input
                          type="number"
                          value={newBpDiastolic}
                          onChange={(e) => setNewBpDiastolic(e.target.value)}
                          className="w-full p-2 rounded-lg border border-slate-300 text-xs font-mono"
                          placeholder="80"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] font-semibold text-slate-600 mb-0.5">Sugar (mg/dL)</label>
                        <input
                          type="number"
                          value={newBloodSugar}
                          onChange={(e) => setNewBloodSugar(e.target.value)}
                          className="w-full p-2 rounded-lg border border-slate-300 text-xs font-mono"
                          placeholder="120"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] font-semibold text-slate-600 mb-0.5">Pulse (bpm)</label>
                        <input
                          type="number"
                          value={newPulse}
                          onChange={(e) => setNewPulse(e.target.value)}
                          className="w-full p-2 rounded-lg border border-slate-300 text-xs font-mono"
                          placeholder="76"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] font-semibold text-slate-600 mb-0.5">Temp (°F)</label>
                        <input
                          type="number"
                          step="0.1"
                          value={newTemperature}
                          onChange={(e) => setNewTemperature(e.target.value)}
                          className="w-full p-2 rounded-lg border border-slate-300 text-xs font-mono"
                          placeholder="98.6"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] font-semibold text-slate-600 mb-0.5">SpO2 (%)</label>
                        <input
                          type="number"
                          value={newSpO2}
                          onChange={(e) => setNewSpO2(e.target.value)}
                          className="w-full p-2 rounded-lg border border-slate-300 text-xs font-mono"
                          placeholder="98"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-[10px] font-semibold text-slate-600 mb-0.5">Prescriptions / Medications</label>
                      <input
                        type="text"
                        value={newMeds}
                        onChange={(e) => setNewMeds(e.target.value)}
                        placeholder="e.g. Paracetamol 650mg BD, Metformin 500mg"
                        className="w-full p-2 rounded-lg border border-slate-300 text-xs outline-none focus:ring-2 focus:ring-emerald-500"
                      />
                    </div>

                    <div>
                      <label className="block text-[10px] font-semibold text-slate-600 mb-0.5">Diagnosed Conditions</label>
                      <input
                        type="text"
                        value={newConditions}
                        onChange={(e) => setNewConditions(e.target.value)}
                        placeholder="e.g. Type 2 Diabetes, Hypertension"
                        className="w-full p-2 rounded-lg border border-slate-300 text-xs outline-none focus:ring-2 focus:ring-emerald-500"
                      />
                    </div>

                    <div>
                      <label className="block text-[10px] font-semibold text-slate-600 mb-0.5">Consultation & Visit Notes *</label>
                      <textarea
                        rows={2}
                        required
                        value={visitNoteText}
                        onChange={(e) => setVisitNoteText(e.target.value)}
                        placeholder={t.visitNotes}
                        className="w-full p-2 rounded-lg border border-slate-300 text-xs outline-none focus:ring-2 focus:ring-emerald-500"
                      />
                    </div>

                    <div>
                      <label className="block text-[10px] font-semibold text-slate-600 mb-0.5">Attending Staff / Clinician</label>
                      <input
                        type="text"
                        value={loggedByNameInput}
                        onChange={(e) => setLoggedByNameInput(e.target.value)}
                        className="w-full p-2 rounded-lg border border-slate-300 text-xs outline-none font-medium text-slate-800"
                      />
                    </div>

                    <button
                      type="submit"
                      disabled={isLoading}
                      className="w-full py-2.5 bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-xs rounded-xl shadow transition"
                    >
                      {isLoading ? t.loading : 'Append Visit Record to Audit Trail'}
                    </button>
                  </form>
                </div>

              </div>
            </div>
          )}

        </div>

        {/* RIGHT 5 COLS: Doctor Availability Board */}
        <div className="lg:col-span-5 space-y-4">
          <div className="bg-white rounded-2xl p-5 shadow-sm border border-slate-200">
            <div className="flex items-center justify-between mb-3">
              <h3 className="font-bold text-slate-900 text-sm flex items-center gap-2">
                <Stethoscope className="w-4 h-4 text-emerald-600" />
                <span>{t.doctorAvailabilityBoard}</span>
              </h3>
              <span className="text-[10px] text-slate-400">Click to toggle status</span>
            </div>

            <p className="text-xs text-slate-500 mb-4">
              Real-time daily board used by reception and synced with patient recommendations.
            </p>

            <div className="space-y-3">
              {currentFacility?.doctors?.map((doctor) => {
                const isAvailable = doctor.availability === 'Available';
                const isInProcedure = doctor.availability === 'In Procedure';
                const isOnLeave = doctor.availability === 'On Leave';

                return (
                  <div
                    key={doctor.id}
                    onClick={() => handleToggleDoctorStatus(doctor.id, doctor.availability)}
                    className="p-3.5 rounded-xl border border-slate-200 hover:border-emerald-400 bg-slate-50 hover:bg-emerald-50/50 cursor-pointer transition flex items-center justify-between"
                  >
                    <div>
                      <h4 className="font-bold text-slate-900 text-xs">{doctor.name}</h4>
                      <p className="text-[11px] text-slate-500 font-medium">{doctor.specialty}</p>
                    </div>

                    <div className="text-right">
                      <span
                        className={`inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-1 rounded-full border ${
                          isAvailable
                            ? 'bg-emerald-100 text-emerald-900 border-emerald-300'
                            : isInProcedure
                            ? 'bg-amber-100 text-amber-900 border-amber-300'
                            : 'bg-rose-100 text-rose-900 border-rose-300'
                        }`}
                      >
                        {isAvailable && <CheckCircle2 className="w-3 h-3 text-emerald-600" />}
                        {isInProcedure && <Clock className="w-3 h-3 text-amber-600" />}
                        {(isOnLeave || !isAvailable) && <UserX className="w-3 h-3 text-rose-600" />}
                        <span>{doctor.availability}</span>
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

      </div>

      {/* QR Code Scanner Camera Modal */}
      <QRCodeScanner
        isOpen={isQrScannerOpen}
        onClose={() => setIsQrScannerOpen(false)}
        roleTitle="Hospital OPD Reception"
        onScanSuccess={(scannedId, patient) => {
          setLookupIdInput(scannedId);
          if (patient) {
            setScannedPatient(patient);
          }
          handleLookupPatient(scannedId);
        }}
      />

    </div>
  );
};
