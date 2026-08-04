# 🌿 GramCare AI – Smart Rural Healthcare Management System

GramCare AI is an AI-powered rural healthcare management platform designed to bridge the gap between patients, ASHA workers, and hospitals. The platform digitizes patient records, provides AI-assisted symptom assessment, enables appointment booking, and improves healthcare accessibility in rural communities.

---

## 📌 Project Overview

GramCare AI aims to improve healthcare delivery by connecting three major stakeholders:

- 👤 Patients
- 👩‍⚕️ ASHA Workers
- 🏥 Hospitals

The system allows patients to access healthcare services digitally while enabling ASHA workers and hospitals to maintain centralized medical records and provide better healthcare support.

---

## ✨ Features

### 👤 Patient Portal
- Secure Patient Login
- AI Symptom Assessment
- View Medical History
- Book Hospital Appointments
- QR-Based Digital Health Card
- Hospital Recommendations

### 👩‍⚕️ ASHA Worker Portal
- ASHA Worker Login
- Register New Patients
- Update Medical Records
- Monitor Village Health
- QR Code Scanning
- Flag Urgent Cases

### 🏥 Hospital Portal
- Hospital Staff Login
- View Patient Records
- Manage Doctor Availability
- Appointment Management
- Emergency Case Tracking
- Health Analytics Dashboard

---

## 🤖 AI Features

- AI-powered Symptom Assessment
- Healthcare Guidance
- Urgency Classification
- Hospital Recommendation Engine
- Multilingual Support (English & Kannada)

> **Note:** AI is used only for preliminary health guidance and does not replace professional medical diagnosis.

---

## 🛠 Tech Stack

### Frontend
- React
- TypeScript
- Vite
- Tailwind CSS

### Backend
- Node.js
- Express.js

### AI Integration
- Google Gemini API

### Database
- Local JSON Storage (Current)
- MongoDB Atlas (Planned)

### Deployment
- Frontend: Vercel
- Backend: Render

---

## 📂 Project Structure

```
GramCare-AI
│
├── client
│   ├── src
│   ├── public
│   └── package.json
│
├── server
│   ├── routes
│   ├── services
│   ├── controllers
│   └── server.ts
│
├── package.json
├── README.md
└── .env.example
```

---

## 🚀 Getting Started

### Clone the Repository

```bash
git clone https://github.com/YOUR_USERNAME/GramCare-AI.git
cd GramCare-AI
```

### Install Dependencies

```bash
npm install
```

### Configure Environment Variables

Create a `.env` file and add:

```env
GEMINI_API_KEY=YOUR_API_KEY
EMAIL_USER=YOUR_EMAIL
EMAIL_PASS=YOUR_APP_PASSWORD
JWT_SECRET=YOUR_SECRET
```

### Run the Development Server

```bash
npm run dev
```

---

## 🌍 User Workflow

```
Patient
     │
     ▼
Login/Register
     │
     ▼
AI Symptom Assessment
     │
     ▼
Hospital Recommendation
     │
     ▼
Appointment Booking
     │
     ▼
Hospital Consultation
```

---

## 🔐 Authentication

The platform supports role-based authentication for:

- Patient
- ASHA Worker
- Hospital Staff

Future enhancements include:

- Email OTP Authentication
- JWT Authentication
- Role-Based Access Control

---

## 📊 Future Enhancements

- MongoDB Integration
- Email OTP Authentication
- SMS OTP Authentication
- ABHA Health ID Integration
- Telemedicine Support
- Voice Assistant
- Offline Synchronization
- Wearable Device Integration

---

## 🎯 Objectives

- Digitize rural healthcare records.
- Improve communication between patients and healthcare providers.
- Provide AI-assisted healthcare support.
- Enable faster medical assistance.
- Improve healthcare accessibility in remote villages.

---

## 👨‍💻 Team

Developed as a Smart Rural Healthcare Solution to improve accessibility and efficiency through AI-powered digital healthcare services.

---

## 📄 License

This project is intended for educational and research purposes.
