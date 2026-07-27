import { Patient, Facility, VillageStats, AuditLogEntry, Appointment } from '../types';

export const INITIAL_PATIENTS: Patient[] = [
  {
    id: 'MNG01',
    fullName: 'Ramesh Gowda',
    aadhaarHash: '8f4a1c6e9d2b3a7f4e5c6a1b2c3d4e5f6a7b8c9d0e1f2a3b4c5d6e7f8a9b0c1d',
    aadhaarLast4: '4821',
    phoneNumber: '9845012345',
    bloodGroup: 'A+',
    cityTown: 'Mangalore',
    villageName: 'Ganjimutt',
    address: 'Door 4-12, Main Road, Ganjimutt, Mangalore Taluk',
    qrCodeData: 'MNG01',
    registeredAt: '2026-06-10T10:30:00Z',
    registeredByAshaId: 'ASHA_MNG_01',
    registeredByAshaName: 'Lakshmi Devi',
    isFlaggedUrgent: false,
    latestVitals: {
      bpSystolic: 130,
      bpDiastolic: 85,
      bloodSugar: 140,
      pulse: 76,
      temperature: 98.4,
      spO2: 98
    },
    conditions: ['Hypertension', 'Mild Osteoarthritis'],
    currentMedications: ['Amlodipine 5mg (1-0-0)', 'Calcium Supplement']
  },
  {
    id: 'MNG02',
    fullName: 'Sunitha Kumar',
    aadhaarHash: '1a2b3c4d5e6f7a8b9c0d1e2f3a4b5c6d7e8f9a0b1c2d3e4f5a6b7c8d9e0f1a2b',
    aadhaarLast4: '9102',
    phoneNumber: '9880198765',
    bloodGroup: 'O+',
    cityTown: 'Mangalore',
    villageName: 'Ganjimutt',
    address: 'House No 18, Temple Street, Ganjimutt',
    qrCodeData: 'MNG02',
    registeredAt: '2026-06-12T14:15:00Z',
    registeredByAshaId: 'ASHA_MNG_01',
    registeredByAshaName: 'Lakshmi Devi',
    isFlaggedUrgent: true,
    urgentReason: 'Elevated blood sugar (280 mg/dL) + persistent fatigue',
    latestVitals: {
      bpSystolic: 138,
      bpDiastolic: 88,
      bloodSugar: 280,
      pulse: 82,
      temperature: 98.6,
      spO2: 97
    },
    conditions: ['Type 2 Diabetes Mellitus'],
    currentMedications: ['Metformin 500mg (1-0-1)', 'Glimisave 1mg']
  },
  {
    id: 'HSN01',
    fullName: 'Basavaraju N',
    aadhaarHash: '3c4d5e6f7a8b9c0d1e2f3a4b5c6d7e8f9a0b1c2d3e4f5a6b7c8d9e0f1a2b3c4d',
    aadhaarLast4: '3341',
    phoneNumber: '9900234567',
    bloodGroup: 'B+',
    cityTown: 'Hassan',
    villageName: 'Gorur',
    address: 'Near Dam Circle, Gorur Village, Hassan',
    qrCodeData: 'HSN01',
    registeredAt: '2026-06-15T09:00:00Z',
    registeredByAshaId: 'ASHA_HSN_01',
    registeredByAshaName: 'Shanthamma',
    isFlaggedUrgent: false,
    latestVitals: {
      bpSystolic: 122,
      bpDiastolic: 78,
      bloodSugar: 110,
      pulse: 72,
      temperature: 98.2,
      spO2: 99
    },
    conditions: ['Bronchial Asthma'],
    currentMedications: ['Salbutamol Inhaler (as needed)']
  },
  {
    id: 'HSN02',
    fullName: 'Parvathiamma',
    aadhaarHash: '9a0b1c2d3e4f5a6b7c8d9e0f1a2b3c4d5e6f7a8b9c0d1e2f3a4b5c6d7e8f9a0b',
    aadhaarLast4: '7782',
    phoneNumber: '9448123890',
    bloodGroup: 'AB+',
    cityTown: 'Hassan',
    villageName: 'Gorur',
    address: 'Cross Road 2, Gorur, Hassan District',
    qrCodeData: 'HSN02',
    registeredAt: '2026-06-18T11:45:00Z',
    registeredByAshaId: 'ASHA_HSN_01',
    registeredByAshaName: 'Shanthamma',
    isFlaggedUrgent: false,
    latestVitals: {
      bpSystolic: 128,
      bpDiastolic: 82,
      bloodSugar: 125,
      pulse: 74,
      temperature: 98.1,
      spO2: 98
    },
    conditions: ['Chronic Knee Pain'],
    currentMedications: ['Paracetamol 650mg (PRN)', 'Calcium + Vit D3']
  }
];

export const INITIAL_FACILITIES: Facility[] = [
  {
    id: 'FAC01',
    name: 'District Wenlock Hospital (Govt)',
    type: 'Government',
    cityTown: 'Mangalore',
    address: 'Hampankatta, Mangalore, Karnataka 575001',
    distanceKm: 3.8,
    rating: 4.5,
    acceptsGovtSchemes: true,
    emergencyAvailable: true,
    contactPhone: '0824-2423300',
    doctors: [
      {
        id: 'DOC01',
        facilityId: 'FAC01',
        name: 'Dr. K. Ramachandra Rao',
        specialty: 'General Physician / Internal Medicine',
        availability: 'Available'
      },
      {
        id: 'DOC02',
        facilityId: 'FAC01',
        name: 'Dr. Suma Shetty',
        specialty: 'Gynecologist / Obstetrics',
        availability: 'In Procedure'
      },
      {
        id: 'DOC03',
        facilityId: 'FAC01',
        name: 'Dr. Vivek M. Shenoy',
        specialty: 'Orthopedic Surgeon',
        availability: 'Available'
      }
    ]
  },
  {
    id: 'FAC02',
    name: 'Father Muller Medical College Hospital',
    type: 'Private',
    cityTown: 'Mangalore',
    address: 'Kankanady, Mangalore, Karnataka 575002',
    distanceKm: 6.2,
    rating: 4.8,
    acceptsGovtSchemes: true,
    emergencyAvailable: true,
    contactPhone: '0824-2238000',
    doctors: [
      {
        id: 'DOC04',
        facilityId: 'FAC02',
        name: 'Dr. Ananya Bhat',
        specialty: 'Cardiologist',
        availability: 'Available'
      },
      {
        id: 'DOC05',
        facilityId: 'FAC02',
        name: 'Dr. Prashanth Naik',
        specialty: 'General Physician',
        availability: 'On Leave'
      }
    ]
  },
  {
    id: 'FAC03',
    name: 'Hassan District General Hospital (Govt)',
    type: 'Government',
    cityTown: 'Hassan',
    address: 'BM Road, Hassan, Karnataka 573201',
    distanceKm: 2.1,
    rating: 4.3,
    acceptsGovtSchemes: true,
    emergencyAvailable: true,
    contactPhone: '08172-268241',
    doctors: [
      {
        id: 'DOC06',
        facilityId: 'FAC03',
        name: 'Dr. Suresh Gowda',
        specialty: 'General Physician',
        availability: 'Available'
      },
      {
        id: 'DOC07',
        facilityId: 'FAC03',
        name: 'Dr. Lakshmi H.',
        specialty: 'Obstetrician & Gynecologist',
        availability: 'Available'
      }
    ]
  }
];

export const INITIAL_VILLAGE_STATS: VillageStats[] = [
  {
    villageName: 'Ganjimutt',
    cityTown: 'Mangalore',
    estimatedHouseholds: 180,
    registeredHouseholds: 142,
    coveragePercentage: 78.8,
    ashaName: 'Lakshmi Devi (ASHA-MNG-01)'
  },
  {
    villageName: 'Gorur',
    cityTown: 'Hassan',
    estimatedHouseholds: 150,
    registeredHouseholds: 118,
    coveragePercentage: 78.7,
    ashaName: 'Shanthamma (ASHA-HSN-01)'
  }
];

export const INITIAL_APPOINTMENTS: Appointment[] = [
  {
    id: 'APT101',
    patientId: 'MNG01',
    patientName: 'Ramesh Gowda',
    facilityId: 'FAC01',
    facilityName: 'District Wenlock Hospital (Govt)',
    doctorId: 'DOC01',
    doctorName: 'Dr. K. Ramachandra Rao',
    date: '2026-07-28',
    urgency: 'routine',
    status: 'Scheduled',
    confirmedByPatient: true,
    reason: 'Monthly BP checkup & medication renewal',
    symptoms: ['Mild dizziness', 'Headache']
  }
];

export const INITIAL_AUDIT_LOGS: AuditLogEntry[] = [
  {
    id: 'LOG001',
    timestamp: '2026-06-10T10:30:00Z',
    actor: 'Lakshmi Devi (ASHA Worker)',
    actorRole: 'ASHA',
    action: 'REGISTER_PATIENT',
    patientId: 'MNG01',
    details: 'Proactive registration of Ramesh Gowda. Unique ID MNG01 assigned. Baseline vitals recorded.',
    previousHash: 'GENESIS_BLOCK_00000000000000000000000000000000000000000000000000000000',
    hash: 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855'
  },
  {
    id: 'LOG002',
    timestamp: '2026-06-12T14:15:00Z',
    actor: 'Lakshmi Devi (ASHA Worker)',
    actorRole: 'ASHA',
    action: 'REGISTER_PATIENT',
    patientId: 'MNG02',
    details: 'Proactive registration of Sunitha Kumar. Unique ID MNG02 assigned. Flagged for high blood sugar.',
    previousHash: 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855',
    hash: 'a591a6d40bf420404a011733cfb7b190d62c65bf0bcda32b57b277d9ad9f146e'
  },
  {
    id: 'LOG003',
    timestamp: '2026-07-27T11:00:00Z',
    actor: 'Receptionist - District Wenlock Hospital',
    actorRole: 'HOSPITAL',
    action: 'SCAN_QR_LOOKUP',
    patientId: 'MNG01',
    details: 'QR MNG01 scanned. Emergency profile loaded for doctor consultation.',
    previousHash: 'a591a6d40bf420404a011733cfb7b190d62c65bf0bcda32b57b277d9ad9f146e',
    hash: 'f7c3bc1d808e04732adf679965ccc34ca7ae3441daf4286121f008880e61d8a2'
  }
];

export const CITY_CODE_MAP: Record<string, string> = {
  'Mangalore': 'MNG',
  'Hassan': 'HSN',
  'Mysore': 'MYS',
  'Shimoga': 'SMG',
  'Udupi': 'UDP',
  'Belgaum': 'BGM',
  'Dharwad': 'DWD',
  'Tumkur': 'TMK',
  'Mandya': 'MDY',
  'Chikkamagaluru': 'CKM'
};

export function generateCityCode(cityName?: string | null): string {
  if (!cityName) return 'RUR';
  const trimmed = cityName.trim();
  if (!trimmed) return 'RUR';

  if (CITY_CODE_MAP[trimmed]) return CITY_CODE_MAP[trimmed];

  const lowerTrimmed = trimmed.toLowerCase();
  const matchedKey = Object.keys(CITY_CODE_MAP).find((k) => k.toLowerCase() === lowerTrimmed);
  if (matchedKey) return CITY_CODE_MAP[matchedKey];

  return 'RUR';
}

export function getNextPatientId(cityName: string | undefined | null, existingPatients: { id: string }[]): string {
  const cityCode = generateCityCode(cityName);
  const matching = (existingPatients || [])
    .map((p) => p.id)
    .filter((id) => id && id.startsWith(cityCode));

  let maxNum = 0;
  for (const id of matching) {
    const numPart = id.slice(cityCode.length);
    const num = parseInt(numPart, 10);
    if (!isNaN(num) && num > maxNum) {
      maxNum = num;
    }
  }

  const seqNum = String(maxNum + 1).padStart(2, '0');
  return `${cityCode}${seqNum}`;
}
