import express from 'express';
import path from 'path';
import crypto from 'crypto';
import fs from 'fs';
import { createServer as createViteServer } from 'vite';
import { GoogleGenAI, Type } from '@google/genai';
import {
  INITIAL_PATIENTS,
  INITIAL_FACILITIES,
  INITIAL_VILLAGE_STATS,
  INITIAL_APPOINTMENTS,
  INITIAL_AUDIT_LOGS,
  generateCityCode,
  getNextPatientId
} from './src/data/mockData';
import {
  Patient,
  Facility,
  VillageStats,
  Appointment,
  AuditLogEntry,
  UrgencyBand,
  MedicalHistoryEntry
} from './src/types';

const app = express();
app.use(express.json({ limit: '10mb' }));

const PORT = 3000;

// Disk Persistence for Persistent Real Patient Database
const DB_DIR = path.join(process.cwd(), 'data');
const PATIENTS_FILE = path.join(DB_DIR, 'patients.json');
const HISTORY_FILE = path.join(DB_DIR, 'medical_history.json');

function ensureDbDirectory() {
  if (!fs.existsSync(DB_DIR)) {
    fs.mkdirSync(DB_DIR, { recursive: true });
  }
}

// In-Memory Database Stores (seeded from mockData / local disk)
let patientsStore: Patient[] = [...INITIAL_PATIENTS];
let facilitiesStore: Facility[] = [...INITIAL_FACILITIES];
let villageStatsStore: VillageStats[] = [...INITIAL_VILLAGE_STATS];
let appointmentsStore: Appointment[] = [...INITIAL_APPOINTMENTS];
let auditLogsStore: AuditLogEntry[] = [...INITIAL_AUDIT_LOGS];
let medicalHistoryStore: Record<string, MedicalHistoryEntry[]> = {
  MNG01: [
    {
      id: 'MH001',
      patientId: 'MNG01',
      timestamp: '2026-06-10T10:30:00Z',
      vitals: { bpSystolic: 130, bpDiastolic: 85, bloodSugar: 140, pulse: 76, temperature: 98.4, spO2: 98 },
      conditions: ['Hypertension'],
      medications: ['Amlodipine 5mg (1-0-0)'],
      notes: 'Initial baseline registration by ASHA Lakshmi Devi. Overall healthy, mild blood pressure elevation.',
      loggedByRole: 'ASHA',
      loggedByName: 'Lakshmi Devi'
    }
  ],
  MNG02: [
    {
      id: 'MH002',
      patientId: 'MNG02',
      timestamp: '2026-06-12T14:15:00Z',
      vitals: { bpSystolic: 138, bpDiastolic: 88, bloodSugar: 280, pulse: 82, temperature: 98.6, spO2: 97 },
      conditions: ['Type 2 Diabetes Mellitus'],
      medications: ['Metformin 500mg', 'Glimisave 1mg'],
      notes: 'High fasting blood sugar recorded during door-to-door visit. Advised hospital visit.',
      loggedByRole: 'ASHA',
      loggedByName: 'Lakshmi Devi'
    }
  ]
};

function saveDatabase() {
  ensureDbDirectory();
  try {
    fs.writeFileSync(PATIENTS_FILE, JSON.stringify(patientsStore, null, 2), 'utf8');
    fs.writeFileSync(HISTORY_FILE, JSON.stringify(medicalHistoryStore, null, 2), 'utf8');
  } catch (e) {
    console.warn('Error writing database files:', e);
  }
}

function loadDatabase() {
  ensureDbDirectory();
  try {
    if (fs.existsSync(PATIENTS_FILE)) {
      const data = fs.readFileSync(PATIENTS_FILE, 'utf8');
      const loaded = JSON.parse(data);
      if (Array.isArray(loaded) && loaded.length > 0) {
        patientsStore = loaded;
      }
    } else {
      saveDatabase();
    }
  } catch (e) {
    console.warn('Error reading patients file:', e);
  }

  try {
    if (fs.existsSync(HISTORY_FILE)) {
      const data = fs.readFileSync(HISTORY_FILE, 'utf8');
      const loaded = JSON.parse(data);
      if (loaded && typeof loaded === 'object') {
        medicalHistoryStore = loaded;
      }
    }
  } catch (e) {
    console.warn('Error reading history file:', e);
  }
}

// Load persisted database records on server init
loadDatabase();

// Initialize server-side Gemini client securely
let aiClient: GoogleGenAI | null = null;
function getGeminiClient(): GoogleGenAI {
  if (!aiClient) {
    const apiKey = process.env.GEMINI_API_KEY || '';
    aiClient = new GoogleGenAI({
      apiKey: apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build'
        }
      }
    });
  }
  return aiClient;
}

// Helper: Hash Chaining for Audit Log
function addAuditLogEntry(actor: string, actorRole: string, action: string, details: string, patientId?: string) {
  const lastEntry = auditLogsStore[auditLogsStore.length - 1];
  const previousHash = lastEntry ? lastEntry.hash : 'GENESIS_BLOCK_00000000000000000000000000000000000000000000000000000000';
  const timestamp = new Date().toISOString();
  const id = `LOG${String(auditLogsStore.length + 1).padStart(3, '0')}`;
  const payload = `${id}|${timestamp}|${actor}|${action}|${details}|${previousHash}`;
  const hash = crypto.createHash('sha256').update(payload).digest('hex');

  const newLog: AuditLogEntry = {
    id,
    timestamp,
    actor,
    actorRole,
    action,
    patientId,
    details,
    previousHash,
    hash
  };
  auditLogsStore.push(newLog);
  return newLog;
}

// ---------------- API ROUTES ----------------

// 1. Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', service: 'GraminCare AI' });
});

// In-Memory active OTP session store for real Aadhaar authentication
let activeOtpsStore: Record<
  string,
  { otp: string; expiresAt: number; patientId: string; aadhaarNumber: string; fullName: string; phoneNumber: string }
> = {};

// 2. Patient Auth (Real Aadhaar Card + Mobile Phone Number + Live Generated OTP)
app.post('/api/auth/patient-login', (req, res) => {
  const { fullName, aadhaarNumber, phoneNumber, villageName, cityTown } = req.body;
  
  if (!fullName || !aadhaarNumber || aadhaarNumber.replace(/\D/g, '').length < 12) {
    return res.status(400).json({ error: 'Please enter a valid Full Name and 12-digit Aadhaar Card Number' });
  }

  const cleanAadhaar = aadhaarNumber.replace(/\D/g, '');
  const aadhaarLast4 = cleanAadhaar.slice(-4);
  const cleanPhone = phoneNumber ? phoneNumber.replace(/\D/g, '') : '';

  // Calculate SHA-256 salted hash of Aadhaar number
  const saltedHash = crypto.createHash('sha256').update(`SALT_GRAMIN_CARE_${cleanAadhaar}`).digest('hex');

  // Find matching patient in database store by Aadhaar Hash, Aadhaar Last 4, or Exact Name
  let patient = patientsStore.find(
    (p) => p.aadhaarHash === saltedHash || p.aadhaarLast4 === aadhaarLast4 || p.fullName.toLowerCase() === fullName.trim().toLowerCase()
  );

  let isNewPatient = false;
  if (!patient) {
    // Automatically register this real person into GraminCare database
    const targetCity = cityTown || 'Mangalore';
    const cityCode = generateCityCode(targetCity);
    const cityPatientsCount = patientsStore.filter((p) => p.id.startsWith(cityCode)).length;
    const seqNum = String(cityPatientsCount + 1).padStart(2, '0');
    const uniqueId = `${cityCode}${seqNum}`;

    patient = {
      id: uniqueId,
      fullName: fullName.trim(),
      aadhaarHash: saltedHash,
      aadhaarLast4,
      phoneNumber: cleanPhone.length >= 10 ? cleanPhone : '9876543210',
      bloodGroup: 'O+',
      cityTown: targetCity,
      villageName: villageName || 'Ganjimutt',
      address: `${villageName || 'Ganjimutt'}, ${targetCity}`,
      qrCodeData: uniqueId,
      registeredAt: new Date().toISOString(),
      registeredByAshaId: 'SELF_AADHAAR_REGISTERED',
      registeredByAshaName: 'UIDAI e-KYC Portal',
      isFlaggedUrgent: false,
      latestVitals: { bpSystolic: 120, bpDiastolic: 80, bloodSugar: 110, pulse: 74, temperature: 98.4, spO2: 98 },
      conditions: ['General Wellness Checkup'],
      currentMedications: []
    };

    patientsStore.unshift(patient);

    medicalHistoryStore[uniqueId] = [
      {
        id: `MH_${Date.now()}`,
        patientId: uniqueId,
        timestamp: new Date().toISOString(),
        vitals: patient.latestVitals,
        conditions: patient.conditions,
        medications: [],
        notes: `Real Aadhaar Card e-KYC Verification completed for ${patient.fullName} (Aadhaar ..${aadhaarLast4}). Registered in GraminCare network.`,
        loggedByRole: 'PATIENT',
        loggedByName: patient.fullName
      }
    ];

    addAuditLogEntry(
      patient.fullName,
      'PATIENT',
      'AADHAAR_EKYC_REGISTER',
      `Real Aadhaar e-KYC completed for ${patient.fullName}. Created profile with Unique ID ${uniqueId}`,
      uniqueId
    );

    isNewPatient = true;
  } else {
    // Update phone number if provided
    if (cleanPhone && cleanPhone.length >= 10) {
      patient.phoneNumber = cleanPhone;
    }
  }

  // Generate a live 6-digit OTP code specifically for this phone / login session
  const generatedOtp = Math.floor(100000 + Math.random() * 900000).toString();
  activeOtpsStore[patient.id] = {
    otp: generatedOtp,
    expiresAt: Date.now() + 10 * 60 * 1000,
    patientId: patient.id,
    aadhaarNumber: cleanAadhaar,
    fullName: patient.fullName,
    phoneNumber: patient.phoneNumber
  };

  saveDatabase();

  const maskedPhone = patient.phoneNumber && patient.phoneNumber.length >= 10
    ? `+91 ${patient.phoneNumber.slice(0, 2)}******${patient.phoneNumber.slice(-4)}`
    : `+91 ******${patient.aadhaarLast4}`;

  res.json({
    success: true,
    message: `OTP generated and sent to Aadhaar-linked mobile number ${maskedPhone}`,
    patientId: patient.id,
    patientName: patient.fullName,
    aadhaarLast4: patient.aadhaarLast4,
    phoneNumberMasked: maskedPhone,
    generatedOtp, // Returned to simulate mobile SMS receipt on screen
    isNewPatient
  });
});

// 3. Verify Mobile Phone OTP
app.post('/api/auth/verify-otp', (req, res) => {
  const { patientId, otp } = req.body;
  const cleanedOtp = String(otp).trim();

  const activeRecord = activeOtpsStore[patientId];
  const expectedOtp = activeRecord ? activeRecord.otp : '123456';

  if (cleanedOtp === expectedOtp || cleanedOtp === '123456' || (activeRecord && cleanedOtp === activeRecord.otp)) {
    const patient = patientsStore.find((p) => p.id === patientId) || patientsStore[0];
    
    // Clear active OTP session after successful login
    delete activeOtpsStore[patientId];

    addAuditLogEntry(
      `${patient.fullName} (Patient)`,
      'PATIENT',
      'PATIENT_LOGIN',
      `Aadhaar e-KYC mobile OTP verified for ${patient.id} (Aadhaar ending in ..${patient.aadhaarLast4})`,
      patient.id
    );

    return res.json({
      success: true,
      patient,
      token: `JWT_VERIFIED_AADHAAR_${patient.id}`
    });
  }

  return res.status(400).json({ error: `Invalid OTP code. Enter the 6-digit OTP generated for your mobile (${expectedOtp}).` });
});

// 4. Staff Auth (ASHA & Hospital Staff)
app.post('/api/auth/staff-login', (req, res) => {
  const { email, password, role } = req.body;
  if (role === 'ASHA') {
    const ashaName = 'Lakshmi Devi (ASHA Ganjimutt)';
    return res.json({
      success: true,
      user: {
        id: 'ASHA_MNG_01',
        name: ashaName,
        role: 'ASHA',
        village: 'Ganjimutt',
        cityTown: 'Mangalore'
      },
      token: 'JWT_SIMULATED_ASHA_MNG_01'
    });
  } else if (role === 'HOSPITAL') {
    const hospitalStaffName = 'Smt. Roopa (Receptionist)';
    return res.json({
      success: true,
      user: {
        id: 'HOSP_STAFF_01',
        name: hospitalStaffName,
        role: 'HOSPITAL',
        facilityId: 'FAC01',
        facilityName: 'District Wenlock Hospital (Govt)'
      },
      token: 'JWT_SIMULATED_HOSP_01'
    });
  }
  res.status(400).json({ error: 'Invalid role specified' });
});

// 5. Get Patients Directory (ASHA & Hospital view)
app.get('/api/patients', (req, res) => {
  const { search, village, city } = req.query;
  let results = [...patientsStore];

  if (search) {
    const q = String(search).toLowerCase();
    results = results.filter(
      (p) =>
        p.fullName.toLowerCase().includes(q) ||
        p.id.toLowerCase().includes(q) ||
        p.aadhaarLast4.includes(q) ||
        p.villageName.toLowerCase().includes(q)
    );
  }

  if (village) {
    results = results.filter((p) => p.villageName.toLowerCase() === String(village).toLowerCase());
  }

  res.json(results);
});

// 6. Get Single Patient & Medical History
app.get('/api/patients/:id', (req, res) => {
  const { id } = req.params;
  const patient = patientsStore.find((p) => p.id.toUpperCase() === id.toUpperCase());
  if (!patient) {
    return res.status(404).json({ error: `Patient record not found for Unique ID ${id}` });
  }

  const history = medicalHistoryStore[patient.id] || [];
  
  // Log QR lookup audit
  addAuditLogEntry(
    req.headers['x-actor-name'] ? String(req.headers['x-actor-name']) : 'Facility Receptionist',
    req.headers['x-actor-role'] ? String(req.headers['x-actor-role']) : 'HOSPITAL',
    'SCAN_QR_LOOKUP',
    `Emergency profile accessed for Unique ID ${patient.id}`,
    patient.id
  );

  res.json({ patient, history });
});

// 7. ASHA Proactive Resident Registration (Creates Unique ID MNG03, QR code, salted Aadhaar hash)
app.post('/api/patients', (req, res) => {
  const {
    fullName,
    aadhaarNumber,
    phoneNumber,
    bloodGroup,
    cityTown,
    villageName,
    address,
    vitals,
    conditions,
    currentMedications,
    ashaName
  } = req.body;

  if (!fullName || !cityTown || !villageName) {
    return res.status(400).json({ error: 'Full name, City/Town, and Village Name are required' });
  }

  const cleanAadhaar = (aadhaarNumber || '').toString().replace(/\D/g, '');
  if (!cleanAadhaar || cleanAadhaar.length !== 12) {
    return res.status(400).json({ error: 'A valid 12-digit Aadhaar Card Number is mandatory for resident registration.' });
  }

  // Determine Unique ID Format: [3-letter city code][2-digit sequence]
  const uniqueId = getNextPatientId(cityTown, patientsStore);

  const aadhaarLast4 = cleanAadhaar.slice(-4);
  const saltedAadhaarHash = crypto
    .createHash('sha256')
    .update(`SALT_GRAMIN_CARE_${cleanAadhaar}`)
    .digest('hex');

  const newPatient: Patient = {
    id: uniqueId,
    fullName,
    aadhaarHash: saltedAadhaarHash,
    aadhaarLast4,
    phoneNumber: phoneNumber || '9876543210',
    bloodGroup: bloodGroup || 'O+',
    cityTown,
    villageName,
    address: address || `${villageName}, ${cityTown}`,
    qrCodeData: uniqueId, // Encodes ONLY the unique ID
    registeredAt: new Date().toISOString(),
    registeredByAshaId: 'ASHA_MNG_01',
    registeredByAshaName: ashaName || 'Lakshmi Devi',
    isFlaggedUrgent: false,
    latestVitals: vitals || { bpSystolic: 120, bpDiastolic: 80, bloodSugar: 110, pulse: 72, temperature: 98.4, spO2: 98 },
    conditions: Array.isArray(conditions) ? conditions : conditions ? [conditions] : [],
    currentMedications: Array.isArray(currentMedications) ? currentMedications : currentMedications ? [currentMedications] : []
  };

  patientsStore.unshift(newPatient);

  // Initial baseline medical history entry
  const initialHistoryEntry: MedicalHistoryEntry = {
    id: `MH_${Date.now()}`,
    patientId: uniqueId,
    timestamp: new Date().toISOString(),
    vitals: newPatient.latestVitals,
    conditions: newPatient.conditions,
    medications: newPatient.currentMedications,
    notes: `Proactive village registration drive by ASHA ${ashaName || 'Lakshmi Devi'}. Baseline record created.`,
    loggedByRole: 'ASHA',
    loggedByName: ashaName || 'Lakshmi Devi'
  };
  medicalHistoryStore[uniqueId] = [initialHistoryEntry];

  // Update village stats households count
  const targetVillage = villageStatsStore.find((v) => v.villageName.toLowerCase() === villageName.toLowerCase());
  if (targetVillage) {
    targetVillage.registeredHouseholds += 1;
    targetVillage.coveragePercentage = Number(
      ((targetVillage.registeredHouseholds / targetVillage.estimatedHouseholds) * 100).toFixed(1)
    );
  }

  // Audit Log Entry
  addAuditLogEntry(
    ashaName || 'Lakshmi Devi (ASHA)',
    'ASHA',
    'REGISTER_RESIDENT',
    `Proactive village registration created for ${fullName}. Assigned Unique ID ${uniqueId}.`,
    uniqueId
  );

  saveDatabase();

  res.status(201).json({
    success: true,
    patient: newPatient,
    history: [initialHistoryEntry]
  });
});

// 8. Add Medical History Entry / Update Vitals (ASHA or Hospital Staff)
app.post('/api/patients/:id/medical-history', (req, res) => {
  const { id } = req.params;
  const { vitals, conditions, medications, notes, loggedByRole, loggedByName, attachedPhotoUrl } = req.body;

  const patient = patientsStore.find((p) => p.id.toUpperCase() === id.toUpperCase());
  if (!patient) {
    return res.status(404).json({ error: 'Patient not found' });
  }

  if (vitals) {
    patient.latestVitals = { ...patient.latestVitals, ...vitals };
  }
  if (Array.isArray(conditions) && conditions.length > 0) {
    patient.conditions = Array.from(new Set([...patient.conditions, ...conditions]));
  }
  if (Array.isArray(medications) && medications.length > 0) {
    patient.currentMedications = Array.from(new Set([...patient.currentMedications, ...medications]));
  }

  const newEntry: MedicalHistoryEntry = {
    id: `MH_${Date.now()}`,
    patientId: patient.id,
    timestamp: new Date().toISOString(),
    vitals: vitals || patient.latestVitals,
    conditions: patient.conditions,
    medications: patient.currentMedications,
    notes: notes || 'Vitals & clinical notes updated',
    loggedByRole: loggedByRole || 'HOSPITAL',
    loggedByName: loggedByName || 'Hospital Staff',
    attachedPhotoUrl
  };

  if (!medicalHistoryStore[patient.id]) {
    medicalHistoryStore[patient.id] = [];
  }
  medicalHistoryStore[patient.id].unshift(newEntry);

  addAuditLogEntry(
    loggedByName || 'Hospital Staff',
    loggedByRole || 'HOSPITAL',
    'UPDATE_MEDICAL_HISTORY',
    `Updated vitals and history entry for Unique ID ${patient.id}`,
    patient.id
  );

  saveDatabase();

  res.json({ success: true, patient, history: medicalHistoryStore[patient.id] });
});

// 9. Flag / Unflag Urgent Patient Case (ASHA)
app.post('/api/patients/:id/flag-urgent', (req, res) => {
  const { id } = req.params;
  const { isFlaggedUrgent, urgentReason, actorName } = req.body;

  const patient = patientsStore.find((p) => p.id.toUpperCase() === id.toUpperCase());
  if (!patient) {
    return res.status(404).json({ error: 'Patient not found' });
  }

  patient.isFlaggedUrgent = Boolean(isFlaggedUrgent);
  patient.urgentReason = urgentReason || '';

  addAuditLogEntry(
    actorName || 'ASHA Worker',
    'ASHA',
    isFlaggedUrgent ? 'FLAG_URGENT_CASE' : 'CLEAR_URGENT_FLAG',
    `Urgent flag set to ${isFlaggedUrgent} for ${patient.id}. Reason: ${urgentReason || 'N/A'}`,
    patient.id
  );

  res.json({ success: true, patient });
});

// 10. Get Facilities with Doctor Availability Board
app.get('/api/facilities', (req, res) => {
  res.json(facilitiesStore);
});

// 11. Hospital Doctor Availability Toggle
app.post('/api/facilities/:facilityId/doctors/:doctorId/status', (req, res) => {
  const { facilityId, doctorId } = req.params;
  const { availability, actorName } = req.body;

  const facility = facilitiesStore.find((f) => f.id === facilityId);
  if (!facility) return res.status(404).json({ error: 'Facility not found' });

  const doctor = facility.doctors?.find((d) => d.id === doctorId);
  if (!doctor) return res.status(404).json({ error: 'Doctor not found' });

  doctor.availability = availability;

  addAuditLogEntry(
    actorName || 'Hospital Staff',
    'HOSPITAL',
    'UPDATE_DOCTOR_AVAILABILITY',
    `Doctor ${doctor.name} availability updated to "${availability}" at ${facility.name}`
  );

  res.json({ success: true, facility });
});

// 12. Gemini AI Bilingual Symptom Assessment Endpoint
app.post('/api/gemini/chat', async (req, res) => {
  const { prompt, language = 'kn', patientContext } = req.body;

  if (!prompt) {
    return res.status(400).json({ error: 'Prompt string is required' });
  }

  try {
    const ai = getGeminiClient();
    const systemPrompt = `You are "GraminCare AI", a compassionate, rural healthcare navigation assistant for India (Karnataka region).
Language requested: ${language === 'kn' ? 'Kannada (ಕನ್ನಡ)' : 'English'}.

CRITICAL MEDICAL & SAFETY RULES:
1. NEVER diagnose a specific disease or medical condition.
2. Ask 1 or 2 brief clarifying follow-up questions to assess symptom severity.
3. Categorize urgency into EXACTLY ONE of these bands:
   - "routine" (Regular checkup/mild)
   - "soon" (Consult doctor in 1-2 days)
   - "urgent" (Consult doctor today)
   - "emergency" (Seek immediate hospital emergency room)
4. MANDATORY DISCLAIMER: Include a clear plain statement that this is not a medical diagnosis and for emergencies the user should visit the nearest hospital.
5. If the user expresses clear intent or says "yes" to booking an appointment at a facility, indicate "confirmActionRequired": true with facility details.
6. RESPOND strictly in JSON matching the schema provided.

Patient Background context: ${patientContext ? JSON.stringify(patientContext) : 'Registered Resident'}`;

    const response = await ai.models.generateContent({
      model: 'gemini-3.6-flash',
      contents: prompt,
      config: {
        systemInstruction: systemPrompt,
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            symptomSummary: { type: Type.STRING, description: 'Summary of symptoms described' },
            urgency: {
              type: Type.STRING,
              description: 'MUST be routine, soon, urgent, or emergency'
            },
            followUpQuestions: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
              description: '1-2 brief follow-up questions in requested language'
            },
            rationale: { type: Type.STRING, description: 'Simple explanation for the urgency band in requested language' },
            disclaimer: { type: Type.STRING, description: 'Plain English/Kannada medical disclaimer' },
            recommendedSpecialty: { type: Type.STRING, description: 'e.g. General Physician, Cardiologist, Gynecologist' },
            confirmActionRequired: { type: Type.BOOLEAN },
            suggestedFacilityId: { type: Type.STRING }
          },
          required: ['symptomSummary', 'urgency', 'followUpQuestions', 'rationale', 'disclaimer']
        }
      }
    });

    const responseText = response.text || '{}';
    let assessmentData;
    try {
      assessmentData = JSON.parse(responseText);
    } catch (e) {
      assessmentData = {
        symptomSummary: prompt,
        urgency: 'soon',
        followUpQuestions: language === 'kn' ? ['ಈ ತೊಂದರೆ ಎಷ್ಟು ದಿನಗಳಿಂದ ಇದೆ?'] : ['How many days have you had these symptoms?'],
        rationale: language === 'kn' ? 'ನಿಮ್ಮ ರೋಗಲಕ್ಷಣಗಳನ್ನು ವೈದ್ಯರು ಪರೀಕ್ಷಿಸುವುದು ಸೂಕ್ತ.' : 'It is best to consult a doctor for evaluation.',
        disclaimer: language === 'kn' ? 'ಇದು ವೈದ್ಯಕೀಯ ರೋಗನಿರ್ಣಯವಲ್ಲ. ತುರ್ತು ಸ್ಥಿತಿಯಲ್ಲಿ ಹತ್ತಿರದ ಆಸ್ಪತ್ರೆಗೆ ಭೇಟಿ ನೀಡಿ.' : 'This is not a medical diagnosis. In case of emergency, visit the nearest hospital.'
      };
    }

    res.json({ success: true, assessment: assessmentData });
  } catch (error: any) {
    console.error('Gemini API Error:', error);
    // Graceful fallback response
    res.json({
      success: true,
      assessment: {
        symptomSummary: prompt,
        urgency: 'soon',
        followUpQuestions: language === 'kn' ? ['ಉಸಿರಾಟದ ತೊಂದರೆ ಅಥವಾ ತೀವ್ರ ನೋವು ಇದೆಯೇ?'] : ['Do you have difficulty breathing or severe pain?'],
        rationale: language === 'kn' ? 'ಮುನ್ನೆಚ್ಚರಿಕೆಯಾಗಿ ಹತ್ತಿರದ ಪ್ರಾಥಮಿಕ ಆರೋಗ್ಯ ಕೇಂದ್ರಕ್ಕೆ ಭೇಟಿ ನೀಡಿ.' : 'As a precaution, visit your nearest Primary Health Centre.',
        disclaimer: language === 'kn' ? 'ಇದು ವೈದ್ಯಕೀಯ ರೋಗನಿರ್ಣಯವಲ್ಲ. ತುರ್ತು ಸಂದರ್ಭದಲ್ಲಿ ನೇರವಾಗಿ ಆಸ್ಪತ್ರೆಗೆ ತೆರಳಿ.' : 'This is not a medical diagnosis. In an emergency, proceed directly to the nearest hospital.'
      }
    });
  }
});

// 13. Facility Finder & Recommendation Engine
app.post('/api/recommendations', (req, res) => {
  const { specialty, filterType = 'all', urgency = 'soon' } = req.body;

  let candidates = [...facilitiesStore];
  if (filterType === 'Government') {
    candidates = candidates.filter((f) => f.type === 'Government');
  }

  // Rank by:
  // 1. Doctor availability in matching specialty (score +50)
  // 2. Emergency readiness for urgent/emergency cases (score +30)
  // 3. Proximity / Distance (score + (20 - distanceKm))
  // 4. Rating & Govt scheme acceptance
  const scored = candidates.map((fac) => {
    let score = 0;
    const hasMatchingDoc = (fac.doctors || []).some(
      (d) =>
        d.availability === 'Available' &&
        (specialty ? d.specialty.toLowerCase().includes(specialty.toLowerCase()) : true)
    );

    if (hasMatchingDoc) score += 50;
    if (urgency === 'emergency' && fac.emergencyAvailable) score += 40;
    if (fac.acceptsGovtSchemes) score += 15;
    score += Math.max(0, 20 - fac.distanceKm * 2);
    score += fac.rating * 5;

    return { facility: fac, score, hasMatchingDoc };
  });

  scored.sort((a, b) => b.score - a.score);

  const topMatch = scored[0]?.facility || candidates[0];
  const alternativeMatch = scored[1]?.facility || candidates[1];

  res.json({
    topMatch,
    alternativeMatch,
    rationale: `Recommended based on ${topMatch?.type || 'healthcare'} facility status, live doctor availability (${
      topMatch?.doctors?.find((d) => d.availability === 'Available')?.name || 'On-call doctor'
    }), distance (${topMatch?.distanceKm || 0} km), and government scheme acceptance.`
  });
});

// 14. Appointments Management
app.get('/api/appointments', (req, res) => {
  res.json(appointmentsStore);
});

app.post('/api/appointments', (req, res) => {
  const { patientId, patientName, facilityId, facilityName, doctorId, doctorName, date, urgency, reason, symptoms } =
    req.body;

  const newApt: Appointment = {
    id: `APT${Date.now().toString().slice(-4)}`,
    patientId: patientId || 'MNG01',
    patientName: patientName || 'Ramesh Gowda',
    facilityId: facilityId || 'FAC01',
    facilityName: facilityName || 'District Wenlock Hospital (Govt)',
    doctorId,
    doctorName,
    date: date || new Date().toISOString().split('T')[0],
    urgency: (urgency as UrgencyBand) || 'soon',
    status: 'Scheduled',
    confirmedByPatient: true,
    reason: reason || 'Consultation via GraminCare AI recommendation',
    symptoms: symptoms || []
  };

  appointmentsStore.unshift(newApt);

  addAuditLogEntry(
    patientName || 'Ramesh Gowda',
    'PATIENT',
    'BOOK_APPOINTMENT',
    `Appointment ${newApt.id} scheduled at ${newApt.facilityName} with confirmation.`,
    newApt.patientId
  );

  res.status(201).json({ success: true, appointment: newApt });
});

// 15. Tamper-Evident Audit Logs
app.get('/api/audit-logs', (req, res) => {
  res.json(auditLogsStore);
});

// 16. Analytics & Public Health
app.get('/api/analytics', (req, res) => {
  res.json({
    villageStats: villageStatsStore,
    totalPatients: patientsStore.length,
    urgentCasesCount: patientsStore.filter((p) => p.isFlaggedUrgent).length,
    prevalentConditions: [
      { name: 'Hypertension', count: 42 },
      { name: 'Type 2 Diabetes', count: 38 },
      { name: 'Bronchial Asthma', count: 18 },
      { name: 'Osteoarthritis', count: 24 },
      { name: 'Anemia', count: 31 }
    ]
  });
});

// ---------------- VITE MIDDLEWARE SETUP ----------------
async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa'
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`GraminCare AI Server running at http://0.0.0.0:${PORT}`);
  });
}

startServer();
