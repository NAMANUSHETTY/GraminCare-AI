export type Language = 'kn' | 'en';

export type UserRole = 'PATIENT' | 'ASHA' | 'HOSPITAL';

export type UrgencyBand = 'routine' | 'soon' | 'urgent' | 'emergency';

export interface Vitals {
  bpSystolic?: number;
  bpDiastolic?: number;
  bloodSugar?: number; // mg/dL
  pulse?: number; // bpm
  temperature?: number; // °F
  spO2?: number; // %
}

export interface MedicalHistoryEntry {
  id: string;
  patientId: string;
  timestamp: string;
  vitals?: Vitals;
  conditions: string[];
  medications: string[];
  notes: string;
  loggedByRole: 'ASHA' | 'HOSPITAL' | 'PATIENT';
  loggedByName: string;
  attachedPhotoUrl?: string;
}

export interface Patient {
  id: string; // e.g., MNG01, MNG02, HSN01
  fullName: string;
  aadhaarHash: string; // Salted hash for privacy compliance
  aadhaarLast4: string; // e.g. "4821"
  phoneNumber: string;
  bloodGroup: string;
  cityTown: string; // e.g. "Mangalore", "Hassan"
  villageName: string; // e.g. "Ganjimutt", "Gorur"
  address: string;
  qrCodeData: string; // Encodes only ID (e.g. MNG01)
  registeredAt: string;
  registeredByAshaId: string;
  registeredByAshaName: string;
  isFlaggedUrgent?: boolean;
  urgentReason?: string;
  latestVitals?: Vitals;
  conditions: string[];
  currentMedications: string[];
}

export interface Doctor {
  id: string;
  facilityId: string;
  name: string;
  specialty: string;
  availability: 'Available' | 'Not Available' | 'On Leave' | 'In Procedure';
  phone?: string;
}

export interface Facility {
  id: string;
  name: string;
  type: 'Government' | 'Private';
  cityTown: string;
  address: string;
  distanceKm: number;
  rating: number;
  acceptsGovtSchemes: boolean;
  emergencyAvailable: boolean;
  doctors: Doctor[];
  contactPhone: string;
}

export interface Appointment {
  id: string;
  patientId: string;
  patientName: string;
  facilityId: string;
  facilityName: string;
  doctorId?: string;
  doctorName?: string;
  date: string;
  urgency: UrgencyBand;
  status: 'Scheduled' | 'Completed' | 'Cancelled';
  confirmedByPatient: boolean;
  reason: string;
  symptoms: string[];
}

export interface AuditLogEntry {
  id: string;
  timestamp: string;
  actor: string;
  actorRole: string;
  action: string;
  patientId?: string;
  details: string;
  previousHash: string;
  hash: string;
}

export interface VillageStats {
  villageName: string;
  cityTown: string;
  estimatedHouseholds: number;
  registeredHouseholds: number;
  coveragePercentage: number;
  ashaName: string;
}

export interface GeminiAssessment {
  symptomSummary: string;
  urgency: UrgencyBand;
  followUpQuestions: string[];
  rationale: string;
  disclaimer: string;
  recommendedSpecialty?: string;
  confirmActionRequired?: boolean;
  suggestedFacilityId?: string;
}
