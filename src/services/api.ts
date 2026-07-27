import {
  Patient,
  Facility,
  VillageStats,
  Appointment,
  AuditLogEntry,
  GeminiAssessment,
  Language,
  MedicalHistoryEntry
} from '../types';

export const api = {
  // Auth
  async patientLogin(fullName: string, aadhaarNumber: string, phoneNumber?: string, villageName?: string, cityTown?: string) {
    const res = await fetch('/api/auth/patient-login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ fullName, aadhaarNumber, phoneNumber, villageName, cityTown })
    });
    return res.json();
  },

  async verifyOtp(patientId: string, otp: string) {
    const res = await fetch('/api/auth/verify-otp', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ patientId, otp })
    });
    return res.json();
  },

  async staffLogin(email: string, role: 'ASHA' | 'HOSPITAL') {
    const res = await fetch('/api/auth/staff-login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, role })
    });
    return res.json();
  },

  // Patients
  async getPatients(search?: string, village?: string): Promise<Patient[]> {
    const params = new URLSearchParams();
    if (search) params.append('search', search);
    if (village) params.append('village', village);
    const res = await fetch(`/api/patients?${params.toString()}`);
    return res.json();
  },

  async getPatientById(id: string, actorName?: string, actorRole?: string): Promise<{ patient: Patient; history: MedicalHistoryEntry[] }> {
    const headers: Record<string, string> = {};
    if (actorName) headers['x-actor-name'] = actorName;
    if (actorRole) headers['x-actor-role'] = actorRole;

    const res = await fetch(`/api/patients/${id}`, { headers });
    if (!res.ok) {
      throw new Error(`Patient record ${id} not found`);
    }
    return res.json();
  },

  async registerResident(patientData: Partial<Patient> & { ashaName?: string; vitals?: any; aadhaarNumber?: string }): Promise<{ success: boolean; patient?: Patient; error?: string }> {
    const res = await fetch('/api/patients', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(patientData)
    });
    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.error || 'Registration failed');
    }
    return data;
  },

  async addMedicalHistory(patientId: string, entryData: Partial<MedicalHistoryEntry>): Promise<{ success: boolean; patient: Patient; history: MedicalHistoryEntry[] }> {
    const res = await fetch(`/api/patients/${patientId}/medical-history`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(entryData)
    });
    return res.json();
  },

  async toggleFlagUrgent(patientId: string, isFlaggedUrgent: boolean, urgentReason?: string, actorName?: string) {
    const res = await fetch(`/api/patients/${patientId}/flag-urgent`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ isFlaggedUrgent, urgentReason, actorName })
    });
    return res.json();
  },

  // Facilities & Doctor Availability
  async getFacilities(): Promise<Facility[]> {
    const res = await fetch('/api/facilities');
    return res.json();
  },

  async updateDoctorStatus(facilityId: string, doctorId: string, availability: string, actorName?: string) {
    const res = await fetch(`/api/facilities/${facilityId}/doctors/${doctorId}/status`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ availability, actorName })
    });
    return res.json();
  },

  // Gemini AI Assistant
  async consultAiAssistant(prompt: string, language: Language = 'kn', patientContext?: any): Promise<{ success: boolean; assessment: GeminiAssessment }> {
    const res = await fetch('/api/gemini/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ prompt, language, patientContext })
    });
    return res.json();
  },

  // Recommendations
  async getHospitalRecommendation(specialty?: string, filterType: string = 'all', urgency: string = 'soon') {
    const res = await fetch('/api/recommendations', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ specialty, filterType, urgency })
    });
    return res.json();
  },

  // Appointments
  async getAppointments(): Promise<Appointment[]> {
    const res = await fetch('/api/appointments');
    return res.json();
  },

  async bookAppointment(aptData: Partial<Appointment>): Promise<{ success: boolean; appointment: Appointment }> {
    const res = await fetch('/api/appointments', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(aptData)
    });
    return res.json();
  },

  // Audit Logs & Analytics
  async getAuditLogs(): Promise<AuditLogEntry[]> {
    const res = await fetch('/api/audit-logs');
    return res.json();
  },

  async getAnalytics(): Promise<{ villageStats: VillageStats[]; totalPatients: number; urgentCasesCount: number; prevalentConditions: any[] }> {
    const res = await fetch('/api/analytics');
    return res.json();
  }
};
