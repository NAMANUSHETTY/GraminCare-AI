import React, { useState, useEffect } from 'react';
import { Language, Patient, Facility, Appointment } from '../types';
import { translations } from '../locales/i18n';
import { api } from '../services/api';
import {
  QrCode,
  Mic,
  Building2,
  Calendar,
  HeartPulse,
  Printer,
  Sparkles,
  CheckCircle2,
  Clock,
  ChevronRight,
  ShieldCheck,
  Camera,
  MapPin,
  Filter
} from 'lucide-react';
import QRCode from 'qrcode';

interface PatientDashboardProps {
  language: Language;
  patient: Patient;
  onOpenVoiceAssistant: () => void;
  onOpenArCamera: () => void;
}

export const PatientDashboard: React.FC<PatientDashboardProps> = ({
  language,
  patient,
  onOpenVoiceAssistant,
  onOpenArCamera
}) => {
  const t = translations[language];

  const [qrCodeDataUrl, setQrCodeDataUrl] = useState('');
  const [facilities, setFacilities] = useState<Facility[]>([]);
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [filterType, setFilterType] = useState<string>('all');
  const [recommendedResult, setRecommendedResult] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(false);

  const loadDashboardData = async () => {
    setIsLoading(true);
    try {
      // QR Code generation encoding ONLY Unique ID
      const qrUrl = await QRCode.toDataURL(patient.id, { margin: 2, width: 200 });
      setQrCodeDataUrl(qrUrl);

      const facs = await api.getFacilities();
      setFacilities(facs);

      const apts = await api.getAppointments();
      setAppointments(apts.filter((a) => a.patientId === patient.id || a.patientName === patient.fullName));

      // Get AI Recommendation
      const rec = await api.getHospitalRecommendation(patient.conditions[0] || 'General Physician', filterType, 'soon');
      setRecommendedResult(rec);
    } catch (err) {
      console.error('Failed loading patient dashboard:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadDashboardData();
  }, [patient.id, filterType]);

  const handleBookAppointment = async (facility: Facility) => {
    const availableDoc = facility?.doctors?.find((d) => d.availability === 'Available') || facility?.doctors?.[0];
    try {
      const res = await api.bookAppointment({
        patientId: patient.id,
        patientName: patient.fullName,
        facilityId: facility.id,
        facilityName: facility.name,
        doctorId: availableDoc?.id,
        doctorName: availableDoc?.name,
        date: new Date().toISOString().split('T')[0],
        urgency: 'soon',
        reason: 'Consultation via GraminCare AI'
      });

      if (res.success) {
        alert(`Appointment booked successfully at ${facility.name}!`);
        await loadDashboardData();
      }
    } catch (err) {
      console.error('Failed to book appointment:', err);
    }
  };

  return (
    <div className="space-y-6">
      
      {/* Top Banner with AI Voice Assistant Call to Action */}
      <div className="bg-gradient-to-r from-emerald-900 via-teal-900 to-emerald-900 text-white rounded-2xl p-6 shadow-lg border border-emerald-800">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className="bg-emerald-500 text-emerald-950 text-xs font-bold font-mono px-2.5 py-0.5 rounded-full">
                ID: {patient.id}
              </span>
              <h2 className="text-xl font-bold">{t.patientDashboardTitle}</h2>
            </div>
            <p className="text-xs text-emerald-200">
              Welcome, <strong className="text-white">{patient.fullName}</strong> • {patient.villageName}, {patient.cityTown}
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              onClick={onOpenVoiceAssistant}
              className="bg-emerald-400 hover:bg-emerald-300 text-emerald-950 font-extrabold px-4 py-2.5 rounded-xl text-xs transition shadow-md flex items-center gap-2 animate-bounce hover:animate-none"
            >
              <Mic className="w-4 h-4 stroke-[2.5]" />
              <span>{t.startVoiceConsult}</span>
            </button>

            <button
              onClick={onOpenArCamera}
              className="bg-emerald-800 hover:bg-emerald-700 text-emerald-100 font-semibold px-3 py-2.5 rounded-xl text-xs transition border border-emerald-700 flex items-center gap-1.5"
            >
              <Camera className="w-4 h-4 text-emerald-300" />
              <span>{t.arCameraTitle}</span>
            </button>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        {/* LEFT 5 COLS: Standing Digital Health Pass & QR Card */}
        <div className="lg:col-span-5 space-y-6">
          <div className="bg-white rounded-2xl p-5 shadow-sm border border-slate-200 text-center">
            <div className="flex items-center justify-between mb-3 text-xs font-bold text-slate-700">
              <span className="flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-emerald-600" />
                {t.myUniqueId}
              </span>
              <span className="font-mono bg-emerald-100 text-emerald-900 px-2 py-0.5 rounded-md border border-emerald-200">
                {patient.id}
              </span>
            </div>

            {/* QR Card Frame */}
            <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200 inline-block shadow-inner mb-3">
              {qrCodeDataUrl ? (
                <img src={qrCodeDataUrl} alt="Patient QR Identity" className="w-44 h-44 mx-auto" />
              ) : (
                <div className="w-44 h-44 flex items-center justify-center text-xs text-slate-400">Loading QR...</div>
              )}
            </div>

            <h3 className="font-bold text-slate-900 text-base">{patient.fullName}</h3>
            <p className="text-xs text-slate-500 mb-3">
              Blood Group: <strong className="text-slate-800">{patient.bloodGroup}</strong> • Aadhaar Ending: <strong className="font-mono">..{patient.aadhaarLast4}</strong>
            </p>

            <div className="p-3 bg-emerald-50/80 border border-emerald-200 rounded-xl text-[11px] text-emerald-900 text-left mb-4">
              {t.showAtHospital}
            </div>

            <button
              onClick={() => window.print()}
              className="w-full py-2 bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold rounded-xl flex items-center justify-center gap-1.5 transition"
            >
              <Printer className="w-4 h-4" />
              <span>{t.printOrSaveQr}</span>
            </button>
          </div>

          {/* Current Conditions & Medications Summary */}
          <div className="bg-white rounded-2xl p-5 shadow-sm border border-slate-200 space-y-3">
            <h4 className="font-bold text-slate-900 text-xs flex items-center gap-1.5">
              <HeartPulse className="w-4 h-4 text-emerald-600" />
              <span>Standing Health Summary</span>
            </h4>

            {patient.latestVitals && (
              <div className="grid grid-cols-3 gap-2 p-2.5 bg-slate-50 rounded-xl text-center text-xs border border-slate-100">
                <div>
                  <span className="text-[10px] text-slate-400 block">Blood Pressure</span>
                  <strong className="text-slate-800">{patient.latestVitals.bpSystolic}/{patient.latestVitals.bpDiastolic}</strong>
                </div>
                <div>
                  <span className="text-[10px] text-slate-400 block">Blood Sugar</span>
                  <strong className="text-slate-800">{patient.latestVitals.bloodSugar} mg/dL</strong>
                </div>
                <div>
                  <span className="text-[10px] text-slate-400 block">Pulse</span>
                  <strong className="text-slate-800">{patient.latestVitals.pulse} bpm</strong>
                </div>
              </div>
            )}

            <div>
              <span className="text-[11px] font-bold text-slate-500 block mb-1">{t.ongoingMedications}</span>
              <div className="space-y-1">
                {patient.currentMedications.map((m, idx) => (
                  <div key={idx} className="p-2 bg-emerald-50/50 border border-emerald-100 rounded-lg text-xs font-medium text-emerald-950 flex items-center gap-1.5">
                    <span className="w-1.5 h-1.5 bg-emerald-500 rounded-full"></span>
                    <span>{m}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* RIGHT 7 COLS: Facility Finder & Recommendation Engine */}
        <div className="lg:col-span-7 space-y-6">
          
          {/* Facility Finder Header & Filter */}
          <div className="bg-white rounded-2xl p-5 shadow-sm border border-slate-200">
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 mb-4">
              <div>
                <h3 className="font-bold text-slate-900 text-sm flex items-center gap-2">
                  <Building2 className="w-4 h-4 text-emerald-600" />
                  <span>{t.hospitalRecommendations}</span>
                </h3>
                <p className="text-xs text-slate-500">
                  Ranked by specialist availability, government schemes, and distance
                </p>
              </div>

              {/* Filter Tabs */}
              <div className="flex bg-slate-100 p-1 rounded-xl text-xs font-semibold">
                <button
                  onClick={() => setFilterType('all')}
                  className={`px-3 py-1 rounded-lg transition ${
                    filterType === 'all' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
                  }`}
                >
                  {t.allFacilities}
                </button>
                <button
                  onClick={() => setFilterType('Government')}
                  className={`px-3 py-1 rounded-lg transition ${
                    filterType === 'Government' ? 'bg-emerald-700 text-white shadow-sm' : 'text-slate-600'
                  }`}
                >
                  {t.govtOnly}
                </button>
              </div>
            </div>

            {/* AI Top Recommendation Card */}
            {recommendedResult?.topMatch && (
              <div className="p-4 bg-emerald-50/90 border-2 border-emerald-400 rounded-2xl space-y-3 relative">
                <div className="flex items-center justify-between">
                  <span className="bg-emerald-600 text-white text-[11px] font-bold px-3 py-1 rounded-full flex items-center gap-1 shadow-sm">
                    <Sparkles className="w-3.5 h-3.5" />
                    {t.recommendedTag}
                  </span>
                  <span className="text-xs text-emerald-800 font-bold flex items-center gap-1">
                    <MapPin className="w-3.5 h-3.5" />
                    {recommendedResult.topMatch.distanceKm} km away
                  </span>
                </div>

                <div>
                  <h4 className="font-bold text-slate-900 text-base">{recommendedResult.topMatch.name}</h4>
                  <p className="text-xs text-slate-600">{recommendedResult.topMatch.address}</p>
                </div>

                <div className="p-2.5 bg-white/80 rounded-xl text-xs text-slate-700 leading-relaxed border border-emerald-200">
                  <strong className="text-emerald-900">{t.whyRecommended}</strong> {recommendedResult.rationale}
                </div>

                {/* Available Doctors List */}
                <div className="space-y-1.5">
                  <span className="text-[11px] font-bold text-slate-600 block">Doctors Available Today:</span>
                  {recommendedResult?.topMatch?.doctors?.map((doc: any) => (
                    <div key={doc.id} className="flex justify-between items-center text-xs bg-white p-2 rounded-lg border border-slate-200">
                      <div>
                        <span className="font-bold text-slate-800">{doc.name}</span>
                        <span className="text-slate-500 text-[11px] block">{doc.specialty}</span>
                      </div>
                      <span
                        className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                          doc.availability === 'Available'
                            ? 'bg-emerald-100 text-emerald-800'
                            : 'bg-amber-100 text-amber-800'
                        }`}
                      >
                        {doc.availability}
                      </span>
                    </div>
                  ))}
                </div>

                <button
                  onClick={() => handleBookAppointment(recommendedResult.topMatch)}
                  className="w-full py-2.5 bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-xs rounded-xl shadow transition"
                >
                  {t.bookAppointment}
                </button>
              </div>
            )}
          </div>

          {/* Appointments Section */}
          <div className="bg-white rounded-2xl p-5 shadow-sm border border-slate-200">
            <h3 className="font-bold text-slate-900 text-sm mb-3 flex items-center gap-2">
              <Calendar className="w-4 h-4 text-emerald-600" />
              <span>{t.myAppointments}</span>
            </h3>

            {appointments.length > 0 ? (
              <div className="space-y-3">
                {appointments.map((apt) => (
                  <div key={apt.id} className="p-3.5 bg-slate-50 border border-slate-200 rounded-xl text-xs flex justify-between items-center">
                    <div>
                      <h4 className="font-bold text-slate-900">{apt.facilityName}</h4>
                      <p className="text-slate-500 text-[11px]">{apt.doctorName} • {apt.reason}</p>
                      <span className="text-[10px] text-emerald-700 font-semibold mt-1 inline-block">Date: {apt.date}</span>
                    </div>
                    <span className="bg-emerald-100 text-emerald-800 font-bold px-2.5 py-1 rounded-full text-[11px]">
                      {apt.status}
                    </span>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-xs text-slate-400 italic">No appointments booked yet.</p>
            )}
          </div>

        </div>

      </div>

    </div>
  );
};
