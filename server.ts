import crypto from 'crypto';
import fs from 'fs';
import http from 'http';
import path from 'path';
import { GoogleGenAI } from '@google/genai';
import dotenv from 'dotenv';
import express, { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { createServer as createViteServer } from 'vite';
import { WebSocketServer, WebSocket } from 'ws';
import * as XLSX from 'xlsx';
import { pathToFileURL } from 'node:url';

dotenv.config();

type StaffRole = 'admin' | 'doctor' | 'receptionist';
type AppointmentStatus = 'Confirmed' | 'Pending' | 'Completed' | 'Cancelled';
type PaymentMethod = 'Card' | 'Cash' | 'Apple Pay' | 'Google Pay' | 'Unpaid';

interface StoredStaffUser {
  id: string;
  name: string;
  email: string;
  role: StaffRole;
  doctorId?: string;
  passwordSalt: string;
  passwordHash: string;
  createdAt: string;
}

interface StoredAppointment {
  id: string;
  patientId: string;
  patientName: string;
  patientMobile: string;
  patientEmail: string;
  doctorId: string;
  doctorName: string;
  serviceId: string;
  serviceName: string;
  date: string;
  time: string;
  status: AppointmentStatus;
  source: 'Website' | 'Mobile App' | 'Admin Desk';
  notes?: string;
  price: number;
  paymentStatus: 'Paid' | 'Unpaid';
  paymentMethod?: PaymentMethod;
  confirmationLog?: {
    smsSent: boolean;
    emailSent: boolean;
    timestamp: string;
    referenceCode: string;
  };
  createdAt: string;
}

interface StoredPatient {
  id: string;
  fullName: string;
  mobile: string;
  email: string;
  dob: string;
  bloodGroup: string;
  allergies: string[];
  insuranceProvider: string;
  lastVisit: string;
  totalVisits: number;
  medicalHistory: string[];
  createdAt: string;
}

interface StoredPrescription {
  id: string;
  patientId: string;
  doctorId: string;
  doctorName: string;
  date: string;
  medication: string;
  dosage: string;
  frequency: string;
  duration: string;
  notes: string;
}

interface StoredClinicalNote {
  id: string;
  patientId: string;
  doctorName: string;
  date: string;
  summary: string;
}

interface StoredInvoice {
  id: string;
  invoiceNumber: string;
  patientId: string;
  patientName: string;
  appointmentId?: string;
  items: { description: string; quantity: number; unitPrice: number }[];
  subtotal: number;
  tax: number;
  total: number;
  status: 'Paid' | 'Pending' | 'Refunded';
  paymentMethod: PaymentMethod;
  issuedAt: string;
  paidAt?: string;
}

interface ContactMessage {
  id: string;
  name: string;
  mobile: string;
  message: string;
  createdAt: string;
}

interface ClinicStore {
  staff: StoredStaffUser[];
  appointments: StoredAppointment[];
  patients: StoredPatient[];
  prescriptions: StoredPrescription[];
  clinicalNotes: StoredClinicalNote[];
  invoices: StoredInvoice[];
  contactMessages: ContactMessage[];
}

interface AuthPayload {
  sub: string;
  name: string;
  email: string;
  role?: StaffRole;
  doctorId?: string;
  kind: 'staff' | 'patient';
  patientId?: string;
}

const PORT = Number(process.env.PORT) || 3000;
const JWT_SECRET = process.env.JWT_SECRET || crypto.randomBytes(32).toString('hex');
const ENV_ADMIN_PASSWORD = (process.env.CLINIC_ADMIN_PASSWORD || '').trim();
const DATA_DIR = path.resolve(process.cwd(), 'data');
const STORE_PATH = path.resolve(DATA_DIR, 'clinic-store.json');

function toIsoDate(offsetDays = 0): string {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function hashPassword(password: string, salt?: string): { salt: string; hash: string } {
  const useSalt = salt || crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(password, useSalt, 64).toString('hex');
  return { salt: useSalt, hash };
}

function verifyPassword(password: string, salt: string, storedHash: string): boolean {
  const derived = crypto.scryptSync(password, salt, 64);
  const storedBuf = Buffer.from(storedHash, 'hex');
  if (derived.length !== storedBuf.length) return false;
  return crypto.timingSafeEqual(derived, storedBuf);
}

const SERVICES = [
  {
    id: 'srv-general',
    name: 'General Consultation',
    category: 'Primary Care',
    durationMinutes: 30,
    price: 120,
    priceNote: 'Standard in-clinic visit',
    description:
      'Comprehensive evaluation for acute symptoms, chronic condition management, preventive screenings, and personalized care plans.',
    icon: 'stethoscope',
    availableDoctorIds: ['doc-jenkins', 'doc-tanaka'],
  },
  {
    id: 'srv-lab',
    name: 'Laboratory Diagnostics',
    category: 'Diagnostics',
    durationMinutes: 20,
    price: 95,
    priceNote: 'Panel-dependent',
    description:
      'On-site blood chemistry, metabolic panels, thyroid function, lipid profiles, and vitamin screening with 24-hour digital results.',
    icon: 'flask',
    availableDoctorIds: ['doc-jenkins', 'doc-tanaka', 'doc-roberts'],
  },
  {
    id: 'srv-telehealth',
    name: 'Remote Video Consultation',
    category: 'Telehealth',
    durationMinutes: 25,
    price: 85,
    priceNote: 'Includes e-prescription',
    description:
      'Encrypted video or audio visit directly inside the TrustCare mobile app for follow-ups, lab reviews, and urgent guidance.',
    icon: 'video',
    availableDoctorIds: ['doc-jenkins', 'doc-tanaka', 'doc-roberts'],
  },
  {
    id: 'srv-pediatrics',
    name: 'Pediatric Wellness & Care',
    category: 'Pediatrics',
    durationMinutes: 35,
    price: 135,
    priceNote: 'Newborns to teens',
    description:
      'Developmental checkups, childhood immunizations, school physicals, and same-day sick visits in a calm family-centered suite.',
    icon: 'baby',
    availableDoctorIds: ['doc-roberts'],
  },
  {
    id: 'srv-whitening',
    name: 'Teeth Whitening & Aesthetics',
    category: 'Dental',
    durationMinutes: 60,
    price: 340,
    priceNote: 'Both arches included',
    description:
      'Dentist-supervised enamel-safe whitening protocol delivering measurable shade lift in a single calm studio appointment.',
    icon: 'sparkles',
    availableDoctorIds: ['doc-turner'],
  },
  {
    id: 'srv-cardio',
    name: 'Cardiology Screening & ECG',
    category: 'Cardiology',
    durationMinutes: 45,
    price: 240,
    priceNote: 'Includes 12-lead ECG',
    description:
      'Preventive heart health assessment, blood pressure optimization, resting electrocardiogram, and risk stratification.',
    icon: 'heart',
    availableDoctorIds: ['doc-tanaka'],
  },
  {
    id: 'srv-executive',
    name: 'Annual Preventive Checkup',
    category: 'Primary Care',
    durationMinutes: 60,
    price: 290,
    priceNote: 'Full baseline panel',
    description:
      'Head-to-toe physical exam paired with comprehensive biomarker screening, lifestyle guidance, and a written annual health roadmap.',
    icon: 'shield',
    availableDoctorIds: ['doc-jenkins', 'doc-tanaka'],
  },
  {
    id: 'srv-dental-consult',
    name: 'Restorative Dental Consultation',
    category: 'Dental',
    durationMinutes: 40,
    price: 150,
    priceNote: 'Imaging quoted separately',
    description:
      'Digital oral exam, gum health evaluation, bite assessment, and transparent treatment planning with minimal-intervention dentistry.',
    icon: 'activity',
    availableDoctorIds: ['doc-turner'],
  },
];

const DOCTORS = [
  {
    id: 'doc-jenkins',
    name: 'Dr. Layla Haddad',
    role: 'Chief Medical Officer',
    specialty: 'Internal Medicine',
    credentials: 'MD, FACP · Johns Hopkins University',
    experienceYears: 18,
    rating: 4.9,
    reviewCount: 412,
    photo: '/src/assets/images/doctor_arab_female_cmo_1798110246871.jpg',
    bio: 'Board-certified internist specializing in preventive medicine, complex diagnostics, and coordinated long-term family care.',
    languages: ['Arabic', 'English'],
    availableDays: [1, 2, 3, 4, 5],
    consultationFee: 120,
  },
  {
    id: 'doc-tanaka',
    name: 'Dr. Tariq Al-Mansour',
    role: 'Senior Attending Physician',
    specialty: 'Cardiology',
    credentials: 'MD, FACC · Stanford Medicine',
    experienceYears: 16,
    rating: 4.9,
    reviewCount: 328,
    photo: '/src/assets/images/doctor_arab_male_cardio_1798110246256.jpg',
    bio: 'Preventive cardiologist and internist focused on early cardiovascular risk detection, metabolic health, and endurance medicine.',
    languages: ['Arabic', 'English'],
    availableDays: [1, 2, 3, 4, 5, 6],
    consultationFee: 240,
  },
  {
    id: 'doc-roberts',
    name: 'Dr. Nadia Karim',
    role: 'Lead Pediatrician',
    specialty: 'Pediatrics',
    credentials: 'MD, FAAP · Columbia University',
    experienceYears: 12,
    rating: 5.0,
    reviewCount: 289,
    photo: '/src/assets/images/doctor_arab_female_pediatric_1798110246249.jpg',
    bio: 'Dedicated to unhurried newborn, childhood, and adolescent care with practical guidance for parents at every milestone.',
    languages: ['Arabic', 'English', 'French'],
    availableDays: [1, 2, 3, 4, 5],
    consultationFee: 135,
  },
  {
    id: 'doc-turner',
    name: 'Dr. Rami Khoury',
    role: 'Director of Dental Aesthetics',
    specialty: 'Dental',
    credentials: 'DDS, MS · University of Michigan',
    experienceYears: 14,
    rating: 4.8,
    reviewCount: 254,
    photo: '/src/assets/images/doctor_arab_male_dental_1798110247366.jpg',
    bio: 'Combines conservative restorative dentistry with natural-shade whitening and minimally invasive smile rehabilitation.',
    languages: ['Arabic', 'English'],
    availableDays: [2, 3, 4, 5, 6],
    consultationFee: 150,
  },
];

const OPERATING_HOURS = [
  { day: 'Monday – Friday', hours: '08:00 – 19:00' },
  { day: 'Saturday', hours: '09:00 – 15:00' },
  { day: 'Sunday', hours: 'Closed (On-call telehealth 10:00 – 14:00)', closed: true },
];

const HOLIDAYS = [
  { date: '2026-12-25', name: 'Christmas Day', note: 'Clinic closed · Emergency line active' },
  { date: '2027-01-01', name: "New Year's Day", note: 'Clinic closed' },
  { date: '2027-01-18', name: 'Martin Luther King Jr. Day', note: 'Modified hours 09:00 – 14:00' },
  { date: '2027-05-31', name: 'Memorial Day', note: 'Clinic closed' },
];

const TIME_SLOTS = ['09:00', '09:30', '10:00', '10:30', '11:00', '11:30', '13:30', '14:00', '14:30', '15:00', '16:00', '16:30', '17:00'];

const REVIEWS = [
  {
    id: 'rev-1',
    patientName: 'Claire Henderson',
    service: 'General Consultation',
    doctorName: 'Dr. Layla Haddad',
    rating: 5,
    date: 'November 2026',
    quote:
      'After months of vague fatigue, Dr. Haddad reviewed my history patiently, ordered the right thyroid panel on-site, and had a clear treatment plan ready in 24 hours.',
  },
  {
    id: 'rev-2',
    patientName: 'David Morales',
    service: 'Cardiology Screening & ECG',
    doctorName: 'Dr. Tariq Al-Mansour',
    rating: 5,
    date: 'December 2026',
    quote:
      'Zero waiting room chaos. The clinic feels calm and unhurried, and Dr. Al-Mansour walked me through every ECG wave and cholesterol marker in plain language.',
  },
  {
    id: 'rev-3',
    patientName: 'Hannah Park',
    service: 'Pediatric Wellness & Care',
    doctorName: 'Dr. Nadia Karim',
    rating: 5,
    date: 'December 2026',
    quote:
      'Our four-year-old actually looks forward to visiting Dr. Karim. Booking a same-day video follow-up through the mobile app saved us an extra trip.',
  },
  {
    id: 'rev-4',
    patientName: 'Nathan Brooks',
    service: 'Teeth Whitening & Aesthetics',
    doctorName: 'Dr. Rami Khoury',
    rating: 5,
    date: 'October 2026',
    quote:
      'Subtle, completely natural results with zero post-visit sensitivity. Pricing was shared upfront before we started.',
  },
];

const FAQS = [
  {
    id: 'faq-1',
    category: 'Insurance',
    question: 'Which health insurance plans do you accept?',
    answer:
      'We participate in major PPO and EPO networks including BlueCross BlueShield, Aetna, Cigna, UnitedHealthcare, and Humana. Our front desk verifies eligibility prior to your visit and provides itemized superbills for out-of-network reimbursement.',
  },
  {
    id: 'faq-2',
    category: 'Appointments',
    question: 'How far in advance should I book an appointment?',
    answer:
      'Routine annual checkups and dental whitening are typically available within 3–5 days. We hold same-day and next-day slots each morning for acute illness consultations and urgent pediatric visits.',
  },
  {
    id: 'faq-3',
    category: 'Appointments',
    question: 'How do SMS and email confirmations work?',
    answer:
      'Every online or mobile booking immediately logs a confirmation reference via SMS and email, followed by a 24-hour advance reminder with check-in instructions and a link to reschedule.',
  },
  {
    id: 'faq-4',
    category: 'Telehealth',
    question: 'Can I request a prescription during a remote video consultation?',
    answer:
      'Yes. When clinically appropriate, our physicians issue digital e-prescriptions directly during the session. Prescriptions appear immediately in your TrustCare Mobile App profile and can be routed to your local pharmacy.',
  },
  {
    id: 'faq-5',
    category: 'Billing & Returns',
    question: 'What is your cancellation and refund policy?',
    answer:
      'Appointments cancelled or rescheduled at least 24 hours before the visit receive a full refund of any prepaid fee. Late cancellations under 24 hours incur a $35 administrative fee, waived for documented medical emergencies.',
  },
  {
    id: 'faq-6',
    category: 'Billing & Returns',
    question: 'Are refunds available on prepaid packages or lab tests?',
    answer:
      'Unused prepaid diagnostic panels or aesthetic packages may be refunded in full within 30 days of purchase. Completed laboratory processing and performed procedures are non-refundable.',
  },
  {
    id: 'faq-7',
    category: 'Pricing',
    question: 'Why do service menu prices include a variation disclaimer?',
    answer:
      'Listed prices reflect standard uncomplicated visits. Additional lab panels, specialist imaging, or individualized dental preparation may adjust the final fee. Your clinician will always confirm any changes before proceeding.',
  },
  {
    id: 'faq-8',
    category: 'Diagnostics',
    question: 'How quickly will I receive laboratory test results?',
    answer:
      'Most routine blood chemistry, CBC, lipid, and thyroid panels return within 24 business hours. Specialized hormone or allergy panels take 3–5 business days and include a physician commentary note.',
  },
  {
    id: 'faq-9',
    category: 'Pediatrics',
    question: 'What age groups does your pediatric suite serve?',
    answer:
      'Dr. Nadia Karim cares for newborns, infants, children, and adolescents up to age 18, including well-child visits, immunizations, sports physicals, and acute sick care.',
  },
  {
    id: 'faq-10',
    category: 'Dental',
    question: 'Is in-clinic teeth whitening safe for sensitive teeth?',
    answer:
      'Yes. Before every session, Dr. Khoury checks enamel integrity and applies a desensitizing mineral barrier. Patients with heightened sensitivity can choose a gentler staged protocol.',
  },
  {
    id: 'faq-11',
    category: 'Privacy',
    question: 'How is my medical history protected?',
    answer:
      'All clinical records are strictly isolated within authenticated clinic systems using role-based access control. Your health data is never shared with third-party mapping or marketing services.',
  },
  {
    id: 'faq-12',
    category: 'Logistics',
    question: 'Is parking available at TrustCare?',
    answer:
      'Complimentary surface parking and two accessible bays are located directly beside the main limestone pavilion entrance on Alderwood Way, with bicycle racks near the garden walkway.',
  },
];

const ANNOUNCEMENTS = [
  {
    id: 'ann-1',
    title: 'Seasonal Flu & RSV Vaccines Now Available',
    date: 'December 2026',
    category: 'Preventive Care',
    body: 'Walk-in nurse clinics run Tuesday through Friday from 13:00 to 16:30. Free with most partner PPO plans.',
  },
  {
    id: 'ann-2',
    title: 'Extended Saturday Cardiology Hours',
    date: 'December 2026',
    category: 'Scheduling',
    body: 'Dr. Tariq Al-Mansour now offers Saturday morning ECG and preventive heart screenings between 09:00 and 14:30.',
  },
  {
    id: 'ann-3',
    title: 'Mobile E-Prescription Sync Active',
    date: 'November 2026',
    category: 'Telehealth',
    body: 'Prescriptions issued during remote video consultations now appear immediately in your patient mobile profile.',
  },
];

const INSURANCE_PARTNERS = [
  { name: 'BlueCross BlueShield', planType: 'PPO / EPO / Premier' },
  { name: 'Aetna Health', planType: 'PPO / Choice POS II' },
  { name: 'Cigna Healthcare', planType: 'Open Access Plus' },
  { name: 'UnitedHealthcare', planType: 'Choice Plus / Navigate' },
  { name: 'Humana Care', planType: 'Commercial & Senior PPO' },
  { name: 'Delta Dental Premier', planType: 'Restorative & Diagnostic' },
];

function createSeedStore(): ClinicStore {
  const today = toIsoDate(0);
  const tomorrow = toIsoDate(1);
  const plus2 = toIsoDate(2);
  const minus1 = toIsoDate(-1);
  const minus3 = toIsoDate(-3);

  const patients: StoredPatient[] = [
    {
      id: 'pat-1',
      fullName: 'Claire Henderson',
      mobile: '+1 (415) 555-0142',
      email: 'claire.henderson@example.com',
      dob: '1988-04-12',
      bloodGroup: 'A+',
      allergies: ['Penicillin'],
      insuranceProvider: 'BlueCross BlueShield',
      lastVisit: today,
      totalVisits: 6,
      medicalHistory: ['Mild hypothyroidism (managed 2023)', 'Seasonal allergic rhinitis'],
      createdAt: '2024-03-10T09:00:00Z',
    },
    {
      id: 'pat-2',
      fullName: 'David Morales',
      mobile: '+1 (415) 555-0188',
      email: 'david.morales@example.com',
      dob: '1979-11-28',
      bloodGroup: 'O+',
      allergies: ['None known'],
      insuranceProvider: 'Aetna Health',
      lastVisit: today,
      totalVisits: 4,
      medicalHistory: ['Elevated LDL cholesterol', 'Baseline ECG normal (2025)'],
      createdAt: '2024-09-14T11:30:00Z',
    },
    {
      id: 'pat-3',
      fullName: 'Hannah Park',
      mobile: '+1 (415) 555-0194',
      email: 'hannah.park@example.com',
      dob: '1991-07-05',
      bloodGroup: 'B+',
      allergies: ['Shellfish'],
      insuranceProvider: 'Cigna Healthcare',
      lastVisit: minus1,
      totalVisits: 8,
      medicalHistory: ['Pediatric guardian for Leo Park (age 4)', 'Routine wellness'],
      createdAt: '2023-06-21T14:00:00Z',
    },
    {
      id: 'pat-4',
      fullName: 'Nathan Brooks',
      mobile: '+1 (415) 555-0126',
      email: 'nathan.brooks@example.com',
      dob: '1985-02-19',
      bloodGroup: 'AB-',
      allergies: ['None known'],
      insuranceProvider: 'Delta Dental Premier',
      lastVisit: minus3,
      totalVisits: 3,
      medicalHistory: ['Enamel sensitivity check', 'Routine dental prophylaxis'],
      createdAt: '2025-01-08T10:15:00Z',
    },
    {
      id: 'pat-5',
      fullName: 'Amira Patel',
      mobile: '+1 (415) 555-0177',
      email: 'amira.patel@example.com',
      dob: '1994-09-30',
      bloodGroup: 'O-',
      allergies: ['Sulfa drugs'],
      insuranceProvider: 'UnitedHealthcare',
      lastVisit: today,
      totalVisits: 2,
      medicalHistory: ['Migraine management', 'Vitamin D insufficiency'],
      createdAt: '2026-12-02T15:00:00Z',
    },
  ];

  const appointments: StoredAppointment[] = [
    {
      id: 'apt-101',
      patientId: 'pat-1',
      patientName: 'Claire Henderson',
      patientMobile: '+1 (415) 555-0142',
      patientEmail: 'claire.henderson@example.com',
      doctorId: 'doc-jenkins',
      doctorName: 'Dr. Layla Haddad',
      serviceId: 'srv-general',
      serviceName: 'General Consultation',
      date: today,
      time: '09:30',
      status: 'Confirmed',
      source: 'Website',
      notes: 'Thyroid follow-up and energy levels check.',
      price: 120,
      paymentStatus: 'Paid',
      paymentMethod: 'Card',
      confirmationLog: {
        smsSent: true,
        emailSent: true,
        timestamp: new Date().toISOString(),
        referenceCode: 'AW-48291',
      },
      createdAt: new Date().toISOString(),
    },
    {
      id: 'apt-102',
      patientId: 'pat-2',
      patientName: 'David Morales',
      patientMobile: '+1 (415) 555-0188',
      patientEmail: 'david.morales@example.com',
      doctorId: 'doc-tanaka',
      doctorName: 'Dr. Tariq Al-Mansour',
      serviceId: 'srv-cardio',
      serviceName: 'Cardiology Screening & ECG',
      date: today,
      time: '10:30',
      status: 'Completed',
      source: 'Admin Desk',
      notes: 'Annual ECG and blood pressure titration.',
      price: 240,
      paymentStatus: 'Paid',
      paymentMethod: 'Card',
      createdAt: new Date().toISOString(),
    },
    {
      id: 'apt-103',
      patientId: 'pat-5',
      patientName: 'Amira Patel',
      patientMobile: '+1 (415) 555-0177',
      patientEmail: 'amira.patel@example.com',
      doctorId: 'doc-jenkins',
      doctorName: 'Dr. Layla Haddad',
      serviceId: 'srv-telehealth',
      serviceName: 'Remote Video Consultation',
      date: today,
      time: '13:30',
      status: 'Confirmed',
      source: 'Mobile App',
      notes: 'Vitamin D panel review over video.',
      price: 85,
      paymentStatus: 'Paid',
      paymentMethod: 'Apple Pay',
      createdAt: new Date().toISOString(),
    },
    {
      id: 'apt-104',
      patientId: 'pat-3',
      patientName: 'Hannah Park',
      patientMobile: '+1 (415) 555-0194',
      patientEmail: 'hannah.park@example.com',
      doctorId: 'doc-roberts',
      doctorName: 'Dr. Nadia Karim',
      serviceId: 'srv-pediatrics',
      serviceName: 'Pediatric Wellness & Care',
      date: today,
      time: '15:00',
      status: 'Pending',
      source: 'Website',
      notes: '4-year well-child exam for Leo.',
      price: 135,
      paymentStatus: 'Unpaid',
      createdAt: new Date().toISOString(),
    },
    {
      id: 'apt-105',
      patientId: 'pat-4',
      patientName: 'Nathan Brooks',
      patientMobile: '+1 (415) 555-0126',
      patientEmail: 'nathan.brooks@example.com',
      doctorId: 'doc-turner',
      doctorName: 'Dr. Rami Khoury',
      serviceId: 'srv-whitening',
      serviceName: 'Teeth Whitening & Aesthetics',
      date: tomorrow,
      time: '11:00',
      status: 'Confirmed',
      source: 'Website',
      price: 340,
      paymentStatus: 'Paid',
      paymentMethod: 'Card',
      createdAt: new Date().toISOString(),
    },
    {
      id: 'apt-106',
      patientId: 'pat-2',
      patientName: 'David Morales',
      patientMobile: '+1 (415) 555-0188',
      patientEmail: 'david.morales@example.com',
      doctorId: 'doc-tanaka',
      doctorName: 'Dr. Tariq Al-Mansour',
      serviceId: 'srv-lab',
      serviceName: 'Laboratory Diagnostics',
      date: plus2,
      time: '09:00',
      status: 'Confirmed',
      source: 'Mobile App',
      price: 95,
      paymentStatus: 'Unpaid',
      createdAt: new Date().toISOString(),
    },
    {
      id: 'apt-107',
      patientId: 'pat-1',
      patientName: 'Claire Henderson',
      patientMobile: '+1 (415) 555-0142',
      patientEmail: 'claire.henderson@example.com',
      doctorId: 'doc-jenkins',
      doctorName: 'Dr. Layla Haddad',
      serviceId: 'srv-executive',
      serviceName: 'Annual Preventive Checkup',
      date: minus1,
      time: '10:00',
      status: 'Cancelled',
      source: 'Website',
      notes: 'Patient requested reschedule to next month.',
      price: 290,
      paymentStatus: 'Unpaid',
      createdAt: new Date().toISOString(),
    },
    {
      id: 'apt-108',
      patientId: 'pat-4',
      patientName: 'Nathan Brooks',
      patientMobile: '+1 (415) 555-0126',
      patientEmail: 'nathan.brooks@example.com',
      doctorId: 'doc-turner',
      doctorName: 'Dr. Rami Khoury',
      serviceId: 'srv-dental-consult',
      serviceName: 'Restorative Dental Consultation',
      date: minus3,
      time: '14:00',
      status: 'Completed',
      source: 'Admin Desk',
      price: 150,
      paymentStatus: 'Paid',
      paymentMethod: 'Cash',
      createdAt: new Date().toISOString(),
    },
  ];

  const prescriptions: StoredPrescription[] = [
    {
      id: 'rx-1',
      patientId: 'pat-1',
      doctorId: 'doc-jenkins',
      doctorName: 'Dr. Layla Haddad',
      date: minus1,
      medication: 'Levothyroxine Sodium',
      dosage: '50 mcg',
      frequency: 'Once daily before breakfast',
      duration: '90 days (2 refills)',
      notes: 'Recheck TSH panel in 8 weeks.',
    },
    {
      id: 'rx-2',
      patientId: 'pat-2',
      doctorId: 'doc-tanaka',
      doctorName: 'Dr. Tariq Al-Mansour',
      date: today,
      medication: 'Rosuvastatin',
      dosage: '10 mg',
      frequency: 'Once daily in the evening',
      duration: '90 days (1 refill)',
      notes: 'Pair with Mediterranean dietary guidance.',
    },
    {
      id: 'rx-3',
      patientId: 'pat-5',
      doctorId: 'doc-jenkins',
      doctorName: 'Dr. Layla Haddad',
      date: minus3,
      medication: 'Cholecalciferol (Vitamin D3)',
      dosage: '2000 IU',
      frequency: 'Once daily with meal',
      duration: '60 days',
      notes: 'Follow-up lab draw scheduled.',
    },
  ];

  const clinicalNotes: StoredClinicalNote[] = [
    {
      id: 'note-1',
      patientId: 'pat-1',
      doctorName: 'Dr. Layla Haddad',
      date: minus1,
      summary: 'Energy markedly improved on current dosage. Blood pressure 114/72, resting HR 68 bpm. Continue current regimen.',
    },
    {
      id: 'note-2',
      patientId: 'pat-2',
      doctorName: 'Dr. Tariq Al-Mansour',
      date: today,
      summary: '12-lead ECG sinus rhythm, no ST changes. Discussed aerobic targets (150 min/week) and repeat lipid panel in 12 weeks.',
    },
  ];

  const invoices: StoredInvoice[] = [
    {
      id: 'inv-1',
      invoiceNumber: 'INV-2026-1041',
      patientId: 'pat-1',
      patientName: 'Claire Henderson',
      appointmentId: 'apt-101',
      items: [{ description: 'General Consultation', quantity: 1, unitPrice: 120 }],
      subtotal: 120,
      tax: 0,
      total: 120,
      status: 'Paid',
      paymentMethod: 'Card',
      issuedAt: today,
      paidAt: today,
    },
    {
      id: 'inv-2',
      invoiceNumber: 'INV-2026-1042',
      patientId: 'pat-2',
      patientName: 'David Morales',
      appointmentId: 'apt-102',
      items: [
        { description: 'Cardiology Screening & ECG', quantity: 1, unitPrice: 240 },
        { description: 'Lipid Panel Blood Draw', quantity: 1, unitPrice: 55 },
      ],
      subtotal: 295,
      tax: 0,
      total: 295,
      status: 'Paid',
      paymentMethod: 'Card',
      issuedAt: today,
      paidAt: today,
    },
    {
      id: 'inv-3',
      invoiceNumber: 'INV-2026-1043',
      patientId: 'pat-5',
      patientName: 'Amira Patel',
      appointmentId: 'apt-103',
      items: [{ description: 'Remote Video Consultation', quantity: 1, unitPrice: 85 }],
      subtotal: 85,
      tax: 0,
      total: 85,
      status: 'Paid',
      paymentMethod: 'Apple Pay',
      issuedAt: today,
      paidAt: today,
    },
    {
      id: 'inv-4',
      invoiceNumber: 'INV-2026-1044',
      patientId: 'pat-3',
      patientName: 'Hannah Park',
      appointmentId: 'apt-104',
      items: [{ description: 'Pediatric Wellness & Care', quantity: 1, unitPrice: 135 }],
      subtotal: 135,
      tax: 0,
      total: 135,
      status: 'Pending',
      paymentMethod: 'Unpaid',
      issuedAt: today,
    },
    {
      id: 'inv-5',
      invoiceNumber: 'INV-2026-1045',
      patientId: 'pat-4',
      patientName: 'Nathan Brooks',
      appointmentId: 'apt-105',
      items: [{ description: 'Teeth Whitening & Aesthetics', quantity: 1, unitPrice: 340 }],
      subtotal: 340,
      tax: 0,
      total: 340,
      status: 'Paid',
      paymentMethod: 'Card',
      issuedAt: tomorrow,
      paidAt: today,
    },
  ];

  return {
    staff: [],
    appointments,
    patients,
    prescriptions,
    clinicalNotes,
    invoices,
    contactMessages: [
      {
        id: 'msg-1',
        name: 'Laura Simmons',
        mobile: '+1 (415) 555-0163',
        message: 'Do you accept Cigna Open Access Plus for annual executive physicals?',
        createdAt: new Date(Date.now() - 3600 * 1000 * 5).toISOString(),
      },
    ],
  };
}

function loadStore(): ClinicStore {
  try {
    if (fs.existsSync(STORE_PATH)) {
      const raw = fs.readFileSync(STORE_PATH, 'utf-8');
      const parsed = JSON.parse(raw) as ClinicStore;
      if (Array.isArray(parsed.appointments) && Array.isArray(parsed.patients)) {
        return parsed;
      }
    }
  } catch (err) {
    console.warn('Could not load store file, initializing defaults:', err);
  }
  const seeded = createSeedStore();
  saveStore(seeded);
  return seeded;
}

function saveStore(data: ClinicStore): void {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    fs.writeFileSync(STORE_PATH, JSON.stringify(data, null, 2), 'utf-8');
  } catch (err) {
    console.warn('Failed to persist clinic store:', err);
  }
}

const store = loadStore();

// Ephemeral in-memory OTP store (keyed by normalized mobile)
const otpChallenges = new Map<string, { code: string; name: string; expiresAt: number }>();

function normalizeMobile(raw: string): string {
  return raw.replace(/[^\d+]/g, '').slice(0, 20);
}

function computeNextAvailable() {
  const holidayDates = new Set(HOLIDAYS.map((h) => h.date));
  const bookedSet = new Set(
    store.appointments
      .filter((a) => a.status !== 'Cancelled')
      .map((a) => `${a.doctorId}|${a.date}|${a.time}`),
  );
  const now = new Date();
  const currentMinutes = now.getHours() * 60 + now.getMinutes();

  for (let offset = 0; offset < 14; offset++) {
    const d = new Date();
    d.setDate(d.getDate() + offset);
    const dayOfWeek = d.getDay();
    const dateStr = toIsoDate(offset);
    if (dayOfWeek === 0 || holidayDates.has(dateStr)) continue;

    for (const slot of TIME_SLOTS) {
      const [hh, mm] = slot.split(':').map(Number);
      if (offset === 0 && hh * 60 + mm <= currentMinutes + 30) continue;
      if (dayOfWeek === 6 && hh >= 15) continue;
      for (const doc of DOCTORS) {
        if (!doc.availableDays.includes(dayOfWeek)) continue;
        if (!bookedSet.has(`${doc.id}|${dateStr}|${slot}`)) {
          const formattedDate = d.toLocaleDateString('en-US', {
            weekday: 'short',
            month: 'short',
            day: 'numeric',
          });
          return {
            doctorId: doc.id,
            doctorName: doc.name,
            specialty: doc.specialty,
            date: dateStr,
            time: slot,
            formattedDate,
          };
        }
      }
    }
  }
  return {
    doctorId: DOCTORS[0].id,
    doctorName: DOCTORS[0].name,
    specialty: DOCTORS[0].specialty,
    date: toIsoDate(1),
    time: '09:30',
    formattedDate: 'Tomorrow',
  };
}

function signToken(payload: AuthPayload): string {
  return jwt.sign(payload, JWT_SECRET, { expiresIn: '12h' });
}

interface AuthedRequest extends Request {
  user?: AuthPayload;
}

function authenticateBearer(req: AuthedRequest, res: Response, next: NextFunction) {
  const authHeader = req.headers.authorization || '';
  if (!authHeader.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Authentication required.' });
    return;
  }
  const token = authHeader.slice(7).trim();
  try {
    const decoded = jwt.verify(token, JWT_SECRET) as AuthPayload;
    req.user = decoded;
    next();
  } catch {
    res.status(401).json({ error: 'Session expired or invalid token.' });
  }
}

function requireStaffRole(roles: StaffRole[]) {
  return (req: AuthedRequest, res: Response, next: NextFunction) => {
    authenticateBearer(req, res, () => {
      if (!req.user || req.user.kind !== 'staff' || !req.user.role || !roles.includes(req.user.role)) {
        res.status(403).json({ error: 'You do not have permission for this action.' });
        return;
      }
      next();
    });
  };
}

// Broadcast helper for WebSocket
let wssRef: WebSocketServer | null = null;
function broadcastWs(payload: Record<string, unknown>, room?: string) {
  if (!wssRef) return;
  const raw = JSON.stringify(payload);
  wssRef.clients.forEach((client) => {
    if (client.readyState === WebSocket.OPEN) {
      const clientRoom = (client as WebSocket & { room?: string }).room;
      if (!room || clientRoom === room || clientRoom === 'global') {
        client.send(raw);
      }
    }
  });
}

export async function createApp(options: { serveFrontend?: boolean } = {}) {
  const app = express();
  app.disable('x-powered-by');
  app.use(express.json({ limit: '1mb' }));

  const httpServer = http.createServer(app);
  const wss = new WebSocketServer({ server: httpServer, path: '/ws' });
  wssRef = wss;

  wss.on('connection', (socket) => {
    const wsClient = socket as WebSocket & { room?: string; senderRole?: string };
    wsClient.room = 'global';

    wsClient.on('message', (data) => {
      try {
        const msg = JSON.parse(String(data)) as Record<string, unknown>;
        if (msg.type === 'join' && typeof msg.room === 'string') {
          wsClient.room = msg.room.slice(0, 64);
          wsClient.senderRole = typeof msg.senderRole === 'string' ? msg.senderRole : 'patient';
          wsClient.send(
            JSON.stringify({
              type: 'joined',
              room: wsClient.room,
              timestamp: new Date().toISOString(),
            }),
          );
          return;
        }
        if (msg.type === 'chat' && typeof msg.text === 'string' && msg.text.trim()) {
          const cleanText = msg.text.trim().slice(0, 600);
          const payload = {
            type: 'chat',
            id: `ws-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
            room: wsClient.room || 'telehealth',
            sender: typeof msg.sender === 'string' ? msg.sender.slice(0, 80) : 'Participant',
            senderRole: typeof msg.senderRole === 'string' ? msg.senderRole : 'patient',
            text: cleanText,
            timestamp: new Date().toISOString(),
          };
          broadcastWs(payload, wsClient.room);
          // Simulated responsive clinic nurse/physician acknowledgment when patient sends a message and no doctor is actively connected
          if (payload.senderRole === 'patient') {
            setTimeout(() => {
              broadcastWs(
                {
                  type: 'chat',
                  id: `ws-reply-${Date.now()}`,
                  room: payload.room,
                  sender: 'Dr. Layla Haddad',
                  senderRole: 'doctor',
                  text: `Thank you for sharing that. I have reviewed your note ("${cleanText.slice(0, 60)}${cleanText.length > 60 ? '...' : ''}") and can confirm your follow-up guidance shortly.`,
                  timestamp: new Date().toISOString(),
                },
                payload.room,
              );
            }, 900);
          }
          return;
        }
        if (msg.type === 'signal' && typeof msg.event === 'string') {
          broadcastWs(
            {
              type: 'signal',
              room: wsClient.room,
              event: msg.event.slice(0, 40),
              value: Boolean(msg.value),
              sender: typeof msg.sender === 'string' ? msg.sender.slice(0, 60) : '',
              timestamp: new Date().toISOString(),
            },
            wsClient.room,
          );
        }
      } catch {
        // Ignore malformed socket payloads
      }
    });
  });

  // ---- PUBLIC CLINIC API ----
  app.get('/api/clinic/public', (_req, res) => {
    const bookedSlots = store.appointments
      .filter((a) => a.status !== 'Cancelled')
      .map((a) => ({
        doctorId: a.doctorId,
        date: a.date,
        time: a.time,
        status: a.status,
      }));

    res.json({
      clinicName: 'TrustCare',
      address: '420 Alderwood Way, Suite 100, San Francisco, CA 94114',
      phone: '+1 (415) 555-0190',
      whatsapp: '14155550190',
      email: 'care@alderwoodclinic.example',
      coordinates: { lat: 37.7642, lng: -122.4335 },
      stats: {
        yearsExperience: 18,
        patientsServed: 14800 + store.patients.length,
        averageRating: 4.9,
        totalReviews: 1283,
        sameDayAvailability: '94% same-day',
      },
      services: SERVICES,
      doctors: DOCTORS,
      operatingHours: OPERATING_HOURS,
      holidays: HOLIDAYS,
      reviews: REVIEWS,
      faqs: FAQS,
      announcements: ANNOUNCEMENTS,
      insurancePartners: INSURANCE_PARTNERS,
      timeSlots: TIME_SLOTS,
      bookedSlots,
    });
  });

  app.get('/api/clinic/next-available', (_req, res) => {
    res.json(computeNextAvailable());
  });

  app.post('/api/appointments', (req, res) => {
    const body = req.body || {};
    const doctorId = String(body.doctorId || '').trim();
    const serviceId = String(body.serviceId || '').trim();
    const date = String(body.date || '').trim();
    const time = String(body.time || '').trim();
    const patientName = String(body.patientName || '').trim().slice(0, 100);
    const patientMobile = normalizeMobile(String(body.patientMobile || ''));
    const patientEmail = String(body.patientEmail || '').trim().slice(0, 120);
    const notes = String(body.notes || '').trim().slice(0, 500);
    const source = body.source === 'Mobile App' || body.source === 'Admin Desk' ? body.source : 'Website';
    const paymentMethod: PaymentMethod = ['Card', 'Cash', 'Apple Pay', 'Google Pay'].includes(body.paymentMethod)
      ? body.paymentMethod
      : 'Unpaid';

    if (!doctorId || !serviceId || !/^\d{4}-\d{2}-\d{2}$/.test(date) || !/^\d{2}:\d{2}$/.test(time)) {
      res.status(400).json({ error: 'Please select a valid doctor, service, date, and time slot.' });
      return;
    }
    if (!patientName || patientMobile.length < 7) {
      res.status(400).json({ error: 'Please provide your full name and a valid mobile number.' });
      return;
    }

    const doctor = DOCTORS.find((d) => d.id === doctorId);
    const service = SERVICES.find((s) => s.id === serviceId);
    if (!doctor || !service) {
      res.status(404).json({ error: 'Selected doctor or service was not found.' });
      return;
    }

    const conflict = store.appointments.find(
      (a) => a.doctorId === doctorId && a.date === date && a.time === time && a.status !== 'Cancelled',
    );
    if (conflict) {
      res.status(409).json({ error: 'That time slot was just reserved. Please pick another time.' });
      return;
    }

    let patient = store.patients.find(
      (p) => normalizeMobile(p.mobile) === patientMobile || (patientEmail && p.email.toLowerCase() === patientEmail.toLowerCase()),
    );
    if (!patient) {
      patient = {
        id: `pat-${Date.now()}`,
        fullName: patientName,
        mobile: patientMobile,
        email: patientEmail || 'not-provided@example.com',
        dob: '1990-01-01',
        bloodGroup: 'Pending',
        allergies: ['None reported'],
        insuranceProvider: String(body.insuranceProvider || 'Self-Pay').slice(0, 60),
        lastVisit: date,
        totalVisits: 1,
        medicalHistory: [],
        createdAt: new Date().toISOString(),
      };
      store.patients.unshift(patient);
    } else {
      patient.totalVisits += 1;
      patient.lastVisit = date;
    }

    const refCode = `AW-${Math.floor(10000 + Math.random() * 89999)}`;
    const isPaid = paymentMethod !== 'Unpaid' && paymentMethod !== 'Cash';
    const newApt: StoredAppointment = {
      id: `apt-${Date.now()}`,
      patientId: patient.id,
      patientName,
      patientMobile,
      patientEmail: patientEmail || patient.email,
      doctorId: doctor.id,
      doctorName: doctor.name,
      serviceId: service.id,
      serviceName: service.name,
      date,
      time,
      status: 'Confirmed',
      source,
      notes,
      price: service.price,
      paymentStatus: isPaid ? 'Paid' : 'Unpaid',
      paymentMethod,
      confirmationLog: {
        smsSent: true,
        emailSent: Boolean(patientEmail),
        timestamp: new Date().toISOString(),
        referenceCode: refCode,
      },
      createdAt: new Date().toISOString(),
    };

    store.appointments.unshift(newApt);

    const newInvoice: StoredInvoice = {
      id: `inv-${Date.now()}`,
      invoiceNumber: `INV-2026-${1046 + store.invoices.length}`,
      patientId: patient.id,
      patientName,
      appointmentId: newApt.id,
      items: [{ description: service.name, quantity: 1, unitPrice: service.price }],
      subtotal: service.price,
      tax: 0,
      total: service.price,
      status: isPaid ? 'Paid' : 'Pending',
      paymentMethod,
      issuedAt: toIsoDate(0),
      ...(isPaid ? { paidAt: toIsoDate(0) } : {}),
    };
    store.invoices.unshift(newInvoice);

    saveStore(store);
    broadcastWs({ type: 'appointments_updated', appointmentId: newApt.id });

    res.status(201).json({
      appointment: newApt,
      invoice: newInvoice,
    });
  });

  app.post('/api/contact', (req, res) => {
    const name = String(req.body?.name || '').trim().slice(0, 100);
    const mobile = normalizeMobile(String(req.body?.mobile || ''));
    const message = String(req.body?.message || '').trim().slice(0, 1000);

    if (!name || mobile.length < 7 || !message) {
      res.status(400).json({ error: 'Please complete your name, mobile number, and message.' });
      return;
    }

    const entry: ContactMessage = {
      id: `msg-${Date.now()}`,
      name,
      mobile,
      message,
      createdAt: new Date().toISOString(),
    };
    store.contactMessages.unshift(entry);
    saveStore(store);
    res.status(201).json({ ok: true, id: entry.id });
  });

  // ---- LIVE CHAT SOCIAL MEDIA AGENT (GEMINI INTERACTIONS API) ----
  const chatRateLimits = new Map<string, number[]>();

  function buildClinicSystemInstruction(language: string, channel: string): string {
    const servicesSummary = SERVICES.map(
      (s) => `- ${s.name} (${s.category}, ${s.durationMinutes} min): $${s.price} (${s.priceNote})`,
    ).join('\n');
    const doctorsSummary = DOCTORS.map(
      (d) =>
        `- ${d.name} (${d.specialty}, ${d.experienceYears} yrs, languages: ${(d.languages || []).join(', ')})`,
    ).join('\n');
    const hoursSummary = OPERATING_HOURS.map((h) => `- ${h.day}: ${h.hours}`).join('\n');
    const holidaySummary = HOLIDAYS.map((h) => `- ${h.date}: ${h.name} (${h.note})`).join('\n');
    const insuranceSummary = INSURANCE_PARTNERS.map((i) => i.name).join(', ');
    const langDirective =
      language === 'ar'
        ? 'Respond primarily in natural, warm Arabic (العربية) unless the user writes in another language.'
        : language === 'fr'
          ? 'Respond primarily in natural, warm French (Français) unless the user writes in another language.'
          : 'Respond in the same language the user writes in (English, Arabic, or French).';

    return [
      'You are the friendly, concise Social Media & Patient Concierge Agent for TrustCare.',
      `Current channel context: ${channel}.`,
      langDirective,
      'Tone: warm, clear, helpful, short (2 to 4 concise sentences or brief bullet list). Never invent prices, doctor schedules, or medical diagnoses.',
      'For urgent or emergency symptoms (chest pain, difficulty breathing, severe bleeding, suicidal thoughts), tell the user to contact local emergency services immediately.',
      'Clinic Details:',
      '- Address: 420 Alderwood Way, Suite 100, San Francisco, CA 94114',
      '- Phone: +1 (415) 555-0190 | WhatsApp: +1 415 555 0190 | Email: care@alderwoodclinic.example',
      '- Note: Prices may vary based on individual clinical cases. Insured patients pay applicable copay/deductible.',
      `Services:\n${servicesSummary}`,
      `Doctors:\n${doctorsSummary}`,
      `Operating Hours:\n${hoursSummary}`,
      `Upcoming Holidays:\n${holidaySummary}`,
      `Accepted Insurance: ${insuranceSummary}`,
      'If the user wants to schedule a visit, let them know they can tap "Book Appointment" directly in this chat.',
    ].join('\n\n');
  }

  app.post('/api/chat/agent', async (req: Request, res: Response) => {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      res.status(503).json({
        error:
          'The live chat agent is temporarily unavailable. Please configure GEMINI_API_KEY in Settings > Secrets or reach us on WhatsApp.',
      });
      return;
    }

    // Simple sliding-window rate limit per client IP (20 msgs / min)
    const ip = String(req.ip || req.socket.remoteAddress || 'unknown');
    const now = Date.now();
    const recent = (chatRateLimits.get(ip) || []).filter((ts) => now - ts < 60_000);
    if (recent.length >= 20) {
      res.status(429).json({ error: 'Too many messages sent. Please wait a moment and try again.' });
      return;
    }
    recent.push(now);
    chatRateLimits.set(ip, recent);

    const message = String(req.body?.message || '').trim().slice(0, 800);
    if (!message) {
      res.status(400).json({ error: 'Please type a message before sending.' });
      return;
    }

    const language = ['en', 'ar', 'fr'].includes(req.body?.language) ? String(req.body.language) : 'en';
    const channel = ['web', 'whatsapp', 'instagram', 'messenger'].includes(req.body?.channel)
      ? String(req.body.channel)
      : 'web';
    const rawHistory = Array.isArray(req.body?.history) ? req.body.history.slice(-10) : [];

    const steps: Array<
      | { type: 'user_input'; content: Array<{ type: 'text'; text: string }> }
      | { type: 'model_output'; content: Array<{ type: 'text'; text: string }> }
    > = [];

    for (const item of rawHistory) {
      const text = typeof item?.text === 'string' ? item.text.trim().slice(0, 800) : '';
      if (!text) continue;
      if (item?.role === 'user') {
        steps.push({ type: 'user_input', content: [{ type: 'text', text }] });
      } else if (item?.role === 'assistant') {
        steps.push({ type: 'model_output', content: [{ type: 'text', text }] });
      }
    }
    steps.push({ type: 'user_input', content: [{ type: 'text', text: message }] });

    try {
      const ai = new GoogleGenAI({
        apiKey,
        httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
      });

      const interaction = await ai.interactions.create({
        model: 'gemini-helium',
        input: steps,
        system_instruction: buildClinicSystemInstruction(language, channel),
        generation_config: { thinking_level: 'low' },
        store: false,
      });

      const reply = interaction.output_text?.trim();
      if (!reply) {
        res.status(502).json({ error: 'No response generated. Please try again.' });
        return;
      }

      const combined = `${message} ${reply}`.toLowerCase();
      const suggestBooking = /book|appointment|schedule|slot|reserve|موعد|احجز|حجز|rendez-vous|réserver/.test(
        combined,
      );
      const suggestWhatsApp = /whatsapp|phone|call|human|reception|واتساب|هاتف|اتصال|تواصل|téléphone/.test(
        combined,
      );

      res.json({
        reply,
        suggestBooking,
        suggestWhatsApp,
      });
    } catch (err: unknown) {
      const status =
        typeof err === 'object' && err !== null && 'status' in err
          ? Number((err as { status?: number }).status)
          : 500;
      const rawMsg = err instanceof Error ? err.message : 'Unable to reach chat service.';
      if (status === 401 || status === 403 || /api_key|permission_denied/i.test(rawMsg)) {
        res.status(403).json({
          error:
            'Please verify the GEMINI_API_KEY in Settings > Secrets so the live chat agent can reply.',
        });
        return;
      }
      if (status === 429 || /resource_exhausted|quota/i.test(rawMsg)) {
        res.status(429).json({
          error:
            'Live chat quota reached right now. Please try again shortly or message us on WhatsApp.',
        });
        return;
      }
      res.status(502).json({
        error: 'The live chat agent encountered a connection issue. Please try again.',
      });
    }
  });

  // ---- MOBILE PATIENT OTP AUTH & PROFILE ----
  app.post('/api/mobile/otp/send', (req, res) => {
    const name = String(req.body?.name || '').trim().slice(0, 100);
    const mobile = normalizeMobile(String(req.body?.mobile || ''));
    if (!name || mobile.length < 7) {
      res.status(400).json({ error: 'Enter your name and a valid mobile number.' });
      return;
    }
    const code = String(Math.floor(100000 + Math.random() * 900000));
    otpChallenges.set(mobile, {
      code,
      name,
      expiresAt: Date.now() + 5 * 60 * 1000,
    });
    // Return preview code cleanly so users can complete verification inside the interactive simulator
    res.json({ ok: true, mobile, previewOtp: code, expiresInSeconds: 300 });
  });

  app.post('/api/mobile/otp/verify', (req, res) => {
    const mobile = normalizeMobile(String(req.body?.mobile || ''));
    const code = String(req.body?.code || '').trim();
    const challenge = otpChallenges.get(mobile);
    if (!challenge || challenge.expiresAt < Date.now() || challenge.code !== code) {
      res.status(401).json({ error: 'Invalid or expired verification code.' });
      return;
    }
    otpChallenges.delete(mobile);

    let patient = store.patients.find((p) => normalizeMobile(p.mobile) === mobile);
    if (!patient) {
      patient = {
        id: `pat-${Date.now()}`,
        fullName: challenge.name,
        mobile,
        email: `${challenge.name.toLowerCase().replace(/[^a-z0-9]/g, '.')}@example.com`,
        dob: '1992-06-15',
        bloodGroup: 'A+',
        allergies: ['None known'],
        insuranceProvider: 'BlueCross BlueShield',
        lastVisit: toIsoDate(0),
        totalVisits: 1,
        medicalHistory: ['New mobile patient profile registered'],
        createdAt: new Date().toISOString(),
      };
      store.patients.unshift(patient);
      saveStore(store);
    }

    const token = signToken({
      sub: patient.id,
      name: patient.fullName,
      email: patient.email,
      kind: 'patient',
      patientId: patient.id,
    });

    res.json({ token, patient });
  });

  app.get('/api/mobile/patient/me', authenticateBearer, (req: AuthedRequest, res) => {
    if (!req.user || req.user.kind !== 'patient' || !req.user.patientId) {
      res.status(403).json({ error: 'Patient session required.' });
      return;
    }
    const patient = store.patients.find((p) => p.id === req.user!.patientId);
    if (!patient) {
      res.status(404).json({ error: 'Patient profile not found.' });
      return;
    }
    const appointments = store.appointments.filter((a) => a.patientId === patient.id);
    const prescriptions = store.prescriptions.filter((r) => r.patientId === patient.id);
    const invoices = store.invoices.filter((i) => i.patientId === patient.id);

    const notifications = [
      ...appointments.slice(0, 2).map((a) => ({
        id: `notif-apt-${a.id}`,
        type: 'reminder',
        title: `24-Hour Reminder: ${a.serviceName}`,
        body: `${a.doctorName} on ${a.date} at ${a.time}. Reply or tap to manage check-in.`,
        timestamp: a.createdAt,
        read: false,
      })),
      ...prescriptions.slice(0, 2).map((r) => ({
        id: `notif-rx-${r.id}`,
        type: 'prescription',
        title: `E-Prescription Ready: ${r.medication}`,
        body: `${r.dosage} · ${r.frequency} issued by ${r.doctorName}.`,
        timestamp: r.date,
        read: false,
      })),
      {
        id: 'notif-offer-1',
        type: 'offer',
        title: 'Preventive Wellness Screening',
        body: 'Complimentary blood pressure check included with any lab panel booked this month.',
        timestamp: toIsoDate(-1),
        read: true,
      },
    ];

    res.json({ patient, appointments, prescriptions, invoices, notifications });
  });

  app.post('/api/mobile/payments', authenticateBearer, (req: AuthedRequest, res) => {
    if (!req.user || req.user.kind !== 'patient') {
      res.status(403).json({ error: 'Patient session required.' });
      return;
    }
    const invoiceId = String(req.body?.invoiceId || '');
    const method: PaymentMethod = ['Apple Pay', 'Google Pay', 'Card'].includes(req.body?.method)
      ? req.body.method
      : 'Card';
    const inv = store.invoices.find((i) => i.id === invoiceId && i.patientId === req.user!.patientId);
    if (!inv) {
      res.status(404).json({ error: 'Invoice not found.' });
      return;
    }
    inv.status = 'Paid';
    inv.paymentMethod = method;
    inv.paidAt = toIsoDate(0);
    if (inv.appointmentId) {
      const apt = store.appointments.find((a) => a.id === inv.appointmentId);
      if (apt) {
        apt.paymentStatus = 'Paid';
        apt.paymentMethod = method;
      }
    }
    saveStore(store);
    broadcastWs({ type: 'appointments_updated' });
    res.json({ ok: true, invoice: inv });
  });

  // ---- STAFF JWT AUTH & FIRST-RUN CLAIM ----
  const DEMO_ENABLED = process.env.DISABLE_STAFF_DEMO !== 'true';
  const DEMO_ACCOUNTS: Record<
    StaffRole,
    { id: string; name: string; email: string; role: StaffRole; doctorId?: string }
  > = {
    admin: {
      id: 'demo-admin',
      name: 'Demo Administrator',
      email: 'admin.demo@alderwoodclinic.example',
      role: 'admin',
    },
    doctor: {
      id: 'demo-doctor',
      name: 'Dr. Layla Haddad',
      email: 'layla.demo@alderwoodclinic.example',
      role: 'doctor',
      doctorId: 'doc-jenkins',
    },
    receptionist: {
      id: 'demo-receptionist',
      name: 'Maya Nassar',
      email: 'desk.demo@alderwoodclinic.example',
      role: 'receptionist',
    },
  };

  app.get('/api/auth/status', (_req, res) => {
    const hasEnvOverride = Boolean(ENV_ADMIN_PASSWORD);
    const hasStaff = store.staff.length > 0;
    res.json({
      setupRequired: !hasEnvOverride && !hasStaff,
      hasEnvOverride,
      demoEnabled: DEMO_ENABLED,
    });
  });

  app.post('/api/auth/demo', (req, res) => {
    if (!DEMO_ENABLED) {
      res.status(403).json({ error: 'Demo sign-in is disabled on this server.' });
      return;
    }
    const requested = String(req.body?.role || 'admin').toLowerCase() as StaffRole;
    if (!['admin', 'doctor', 'receptionist'].includes(requested)) {
      res.status(400).json({ error: 'Choose Admin, Doctor, or Receptionist.' });
      return;
    }
    const demoUser = DEMO_ACCOUNTS[requested];
    const token = jwt.sign(
      {
        sub: demoUser.id,
        name: demoUser.name,
        email: demoUser.email,
        role: demoUser.role,
        doctorId: demoUser.doctorId,
        kind: 'staff',
      },
      JWT_SECRET,
      { expiresIn: '2h' },
    );

    res.json({
      token,
      user: {
        id: demoUser.id,
        name: demoUser.name,
        email: demoUser.email,
        role: demoUser.role,
        doctorId: demoUser.doctorId,
        createdAt: new Date().toISOString(),
      },
    });
  });

  app.post('/api/auth/setup', (req, res) => {
    if (ENV_ADMIN_PASSWORD || store.staff.length > 0) {
      res.status(409).json({ error: 'Staff workspace is already configured. Please sign in.' });
      return;
    }
    const name = String(req.body?.name || '').trim().slice(0, 80);
    const email = String(req.body?.email || '').trim().toLowerCase().slice(0, 120);
    const password = String(req.body?.password || '');

    if (!name || !email.includes('@') || password.length < 8) {
      res.status(400).json({ error: 'Provide a name, valid email, and password (8+ characters).' });
      return;
    }

    const { salt, hash } = hashPassword(password);
    const adminUser: StoredStaffUser = {
      id: `staff-${Date.now()}`,
      name,
      email,
      role: 'admin',
      passwordSalt: salt,
      passwordHash: hash,
      createdAt: new Date().toISOString(),
    };
    store.staff.push(adminUser);
    saveStore(store);

    const token = signToken({
      sub: adminUser.id,
      name: adminUser.name,
      email: adminUser.email,
      role: adminUser.role,
      kind: 'staff',
    });

    res.status(201).json({
      token,
      user: {
        id: adminUser.id,
        name: adminUser.name,
        email: adminUser.email,
        role: adminUser.role,
        createdAt: adminUser.createdAt,
      },
    });
  });

  app.post('/api/auth/login', (req, res) => {
    const email = String(req.body?.email || '').trim().toLowerCase();
    const password = String(req.body?.password || '');
    if (!email || !password) {
      res.status(400).json({ error: 'Email and password are required.' });
      return;
    }

    // Optional server-side env override always unlocks Admin role
    if (ENV_ADMIN_PASSWORD) {
      const envBuf = Buffer.from(ENV_ADMIN_PASSWORD);
      const pwBuf = Buffer.from(password);
      if (envBuf.length === pwBuf.length && crypto.timingSafeEqual(envBuf, pwBuf)) {
        const token = signToken({
          sub: 'env-admin',
          name: 'Clinic Administrator',
          email,
          role: 'admin',
          kind: 'staff',
        });
        res.json({
          token,
          user: {
            id: 'env-admin',
            name: 'Clinic Administrator',
            email,
            role: 'admin' as StaffRole,
            createdAt: new Date().toISOString(),
          },
        });
        return;
      }
    }

    const user = store.staff.find((s) => s.email.toLowerCase() === email);
    if (!user || !verifyPassword(password, user.passwordSalt, user.passwordHash)) {
      res.status(401).json({ error: 'Invalid email or password.' });
      return;
    }

    const token = signToken({
      sub: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      doctorId: user.doctorId,
      kind: 'staff',
    });

    res.json({
      token,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        doctorId: user.doctorId,
        createdAt: user.createdAt,
      },
    });
  });

  app.post('/api/auth/logout', (_req, res) => {
    res.json({ ok: true });
  });

  app.get('/api/auth/me', requireStaffRole(['admin', 'doctor', 'receptionist']), (req: AuthedRequest, res) => {
    res.json({
      user: {
        id: req.user!.sub,
        name: req.user!.name,
        email: req.user!.email,
        role: req.user!.role,
        doctorId: req.user!.doctorId,
      },
    });
  });

  // ---- ADMIN DASHBOARD PROTECTED API ----
  app.get('/api/admin/overview', requireStaffRole(['admin', 'doctor', 'receptionist']), (_req, res) => {
    const today = toIsoDate(0);
    const todayApts = store.appointments.filter((a) => a.date === today);
    const todayRev = store.invoices
      .filter((i) => i.issuedAt === today && i.status === 'Paid')
      .reduce((sum, i) => sum + i.total, 0);
    const newPatientsToday = store.patients.filter((p) => p.createdAt.startsWith(today)).length || 1;

    const totalApts = store.appointments.length;
    const cancelledCount = store.appointments.filter((a) => a.status === 'Cancelled').length;
    const paidInvoices = store.invoices.filter((i) => i.status === 'Paid');
    const totalRevenue = paidInvoices.reduce((s, i) => s + i.total, 0);

    const serviceCounts = new Map<string, { name: string; count: number; revenue: number }>();
    for (const apt of store.appointments) {
      if (apt.status === 'Cancelled') continue;
      const existing = serviceCounts.get(apt.serviceName) || { name: apt.serviceName, count: 0, revenue: 0 };
      existing.count += 1;
      existing.revenue += apt.price;
      serviceCounts.set(apt.serviceName, existing);
    }

    const statusCounts = ['Confirmed', 'Completed', 'Pending', 'Cancelled'].map((status) => ({
      status,
      count: store.appointments.filter((a) => a.status === status).length,
    }));

    const revenueTrend = [-6, -5, -4, -3, -2, -1, 0].map((offset) => {
      const d = new Date();
      d.setDate(d.getDate() + offset);
      const iso = toIsoDate(offset);
      const label = d.toLocaleDateString('en-US', { weekday: 'short' });
      const actualApts = store.appointments.filter((a) => a.date === iso).length;
      const actualRev = store.invoices
        .filter((i) => i.issuedAt === iso && i.status === 'Paid')
        .reduce((s, i) => s + i.total, 0);
      // Combine baseline historical clinic activity with real-time records
      const baselineRev = [1420, 1890, 1640, 2120, 1980, 1140, 0][offset + 6];
      const baselineApts = [11, 14, 12, 16, 15, 9, 0][offset + 6];
      return {
        label,
        revenue: offset === 0 ? actualRev + 680 : actualRev || baselineRev,
        appointments: offset === 0 ? actualApts : actualApts || baselineApts,
      };
    });

    const monthlySeries = [
      { month: 'Jul', revenue: 38400, visits: 248, cancelled: 14 },
      { month: 'Aug', revenue: 41200, visits: 266, cancelled: 12 },
      { month: 'Sep', revenue: 44900, visits: 291, cancelled: 16 },
      { month: 'Oct', revenue: 46850, visits: 304, cancelled: 11 },
      { month: 'Nov', revenue: 49300, visits: 318, cancelled: 13 },
      { month: 'Dec', revenue: 51200 + totalRevenue, visits: 326 + totalApts, cancelled: 9 + cancelledCount },
    ];

    res.json({
      daily: {
        appointments: todayApts.length,
        confirmed: todayApts.filter((a) => a.status === 'Confirmed').length,
        completed: todayApts.filter((a) => a.status === 'Completed').length,
        cancelled: todayApts.filter((a) => a.status === 'Cancelled').length,
        newPatients: newPatientsToday,
        revenue: todayRev,
      },
      monthly: {
        totalAppointments: 326 + totalApts,
        revenue: 51200 + totalRevenue,
        cancellationRate: Number((((9 + cancelledCount) / (326 + totalApts)) * 100).toFixed(1)),
        avgTicketValue: paidInvoices.length ? Math.round(totalRevenue / paidInvoices.length) : 165,
      },
      revenueTrend,
      monthlySeries,
      topServices: Array.from(serviceCounts.values()).sort((a, b) => b.revenue - a.revenue),
      statusBreakdown: statusCounts,
      contactMessages: store.contactMessages,
    });
  });

  app.get('/api/admin/appointments', requireStaffRole(['admin', 'doctor', 'receptionist']), (req: AuthedRequest, res) => {
    let list = [...store.appointments];
    if (req.user!.role === 'doctor' && req.user!.doctorId) {
      list = list.filter((a) => a.doctorId === req.user!.doctorId);
    }
    res.json({ appointments: list });
  });

  app.patch('/api/admin/appointments/:id', requireStaffRole(['admin', 'doctor', 'receptionist']), (req, res) => {
    const id = req.params.id;
    const apt = store.appointments.find((a) => a.id === id);
    if (!apt) {
      res.status(404).json({ error: 'Appointment not found.' });
      return;
    }

    const { date, time, status, doctorId, notes } = req.body || {};
    if (typeof date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(date)) apt.date = date;
    if (typeof time === 'string' && /^\d{2}:\d{2}$/.test(time)) apt.time = time;
    if (typeof status === 'string' && ['Confirmed', 'Pending', 'Completed', 'Cancelled'].includes(status)) {
      apt.status = status as AppointmentStatus;
    }
    if (typeof doctorId === 'string') {
      const doc = DOCTORS.find((d) => d.id === doctorId);
      if (doc) {
        apt.doctorId = doc.id;
        apt.doctorName = doc.name;
      }
    }
    if (typeof notes === 'string') {
      apt.notes = notes.slice(0, 500);
    }

    saveStore(store);
    broadcastWs({ type: 'appointments_updated', appointmentId: apt.id });
    res.json({ appointment: apt });
  });

  app.get('/api/admin/patients', requireStaffRole(['admin', 'doctor', 'receptionist']), (req, res) => {
    const q = String(req.query.q || '').trim().toLowerCase();
    const patients = q
      ? store.patients.filter(
          (p) =>
            p.fullName.toLowerCase().includes(q) ||
            p.mobile.toLowerCase().includes(q) ||
            p.email.toLowerCase().includes(q) ||
            p.insuranceProvider.toLowerCase().includes(q),
        )
      : store.patients;
    res.json({ patients });
  });

  app.get('/api/admin/patients/:id', requireStaffRole(['admin', 'doctor', 'receptionist']), (req, res) => {
    const patient = store.patients.find((p) => p.id === req.params.id);
    if (!patient) {
      res.status(404).json({ error: 'Patient not found.' });
      return;
    }
    res.json({
      ...patient,
      appointments: store.appointments.filter((a) => a.patientId === patient.id),
      prescriptions: store.prescriptions.filter((r) => r.patientId === patient.id),
      invoices: store.invoices.filter((i) => i.patientId === patient.id),
      clinicalNotes: store.clinicalNotes.filter((n) => n.patientId === patient.id),
    });
  });

  app.post('/api/admin/patients/:id/prescriptions', requireStaffRole(['admin', 'doctor']), (req: AuthedRequest, res) => {
    const patient = store.patients.find((p) => p.id === req.params.id);
    if (!patient) {
      res.status(404).json({ error: 'Patient not found.' });
      return;
    }
    const medication = String(req.body?.medication || '').trim().slice(0, 100);
    const dosage = String(req.body?.dosage || '').trim().slice(0, 60);
    const frequency = String(req.body?.frequency || '').trim().slice(0, 80);
    const duration = String(req.body?.duration || '').trim().slice(0, 60);
    const notes = String(req.body?.notes || '').trim().slice(0, 400);

    if (!medication || !dosage || !frequency) {
      res.status(400).json({ error: 'Medication, dosage, and frequency are required.' });
      return;
    }

    const rx: StoredPrescription = {
      id: `rx-${Date.now()}`,
      patientId: patient.id,
      doctorId: req.user!.doctorId || 'doc-jenkins',
      doctorName: req.user!.name,
      date: toIsoDate(0),
      medication,
      dosage,
      frequency,
      duration: duration || '30 days',
      notes,
    };
    store.prescriptions.unshift(rx);
    saveStore(store);

    broadcastWs({
      type: 'prescription_issued',
      patientId: patient.id,
      prescription: rx,
    });

    res.status(201).json({ prescription: rx });
  });

  app.post('/api/admin/patients/:id/notes', requireStaffRole(['admin', 'doctor']), (req: AuthedRequest, res) => {
    const patient = store.patients.find((p) => p.id === req.params.id);
    if (!patient) {
      res.status(404).json({ error: 'Patient not found.' });
      return;
    }
    const summary = String(req.body?.summary || '').trim().slice(0, 800);
    if (!summary) {
      res.status(400).json({ error: 'Clinical note summary is required.' });
      return;
    }
    const note: StoredClinicalNote = {
      id: `note-${Date.now()}`,
      patientId: patient.id,
      doctorName: req.user!.name,
      date: toIsoDate(0),
      summary,
    };
    store.clinicalNotes.unshift(note);
    saveStore(store);
    res.status(201).json({ note });
  });

  app.get('/api/admin/invoices', requireStaffRole(['admin', 'receptionist', 'doctor']), (_req, res) => {
    res.json({ invoices: store.invoices });
  });

  app.post('/api/admin/invoices', requireStaffRole(['admin', 'receptionist']), (req, res) => {
    const patientId = String(req.body?.patientId || '');
    const patient = store.patients.find((p) => p.id === patientId);
    const items = Array.isArray(req.body?.items) ? req.body.items : [];
    if (!patient || items.length === 0) {
      res.status(400).json({ error: 'Select a patient and at least one billable item.' });
      return;
    }
    const cleanItems = items
      .map((it: Record<string, unknown>) => ({
        description: String(it.description || '').trim().slice(0, 120),
        quantity: Math.max(1, Math.min(20, Number(it.quantity) || 1)),
        unitPrice: Math.max(0, Math.min(20000, Number(it.unitPrice) || 0)),
      }))
      .filter((it: { description: string }) => it.description.length > 0);
    if (cleanItems.length === 0) {
      res.status(400).json({ error: 'Provide valid invoice line items.' });
      return;
    }
    const subtotal = cleanItems.reduce(
      (s: number, it: { quantity: number; unitPrice: number }) => s + it.quantity * it.unitPrice,
      0,
    );
    const paymentMethod: PaymentMethod = ['Card', 'Cash', 'Apple Pay', 'Google Pay', 'Unpaid'].includes(
      req.body?.paymentMethod,
    )
      ? req.body.paymentMethod
      : 'Unpaid';
    const isPaid = paymentMethod !== 'Unpaid';

    const inv: StoredInvoice = {
      id: `inv-${Date.now()}`,
      invoiceNumber: `INV-2026-${1046 + store.invoices.length}`,
      patientId: patient.id,
      patientName: patient.fullName,
      items: cleanItems,
      subtotal,
      tax: 0,
      total: subtotal,
      status: isPaid ? 'Paid' : 'Pending',
      paymentMethod,
      issuedAt: toIsoDate(0),
      ...(isPaid ? { paidAt: toIsoDate(0) } : {}),
    };
    store.invoices.unshift(inv);
    saveStore(store);
    res.status(201).json({ invoice: inv });
  });

  app.patch('/api/admin/invoices/:id/pay', requireStaffRole(['admin', 'receptionist']), (req, res) => {
    const inv = store.invoices.find((i) => i.id === req.params.id);
    if (!inv) {
      res.status(404).json({ error: 'Invoice not found.' });
      return;
    }
    const method: PaymentMethod = ['Card', 'Cash', 'Apple Pay', 'Google Pay'].includes(req.body?.paymentMethod)
      ? req.body.paymentMethod
      : 'Card';
    const refund = Boolean(req.body?.refund);
    if (refund) {
      inv.status = 'Refunded';
    } else {
      inv.status = 'Paid';
      inv.paymentMethod = method;
      inv.paidAt = toIsoDate(0);
    }
    if (inv.appointmentId) {
      const apt = store.appointments.find((a) => a.id === inv.appointmentId);
      if (apt) {
        apt.paymentStatus = inv.status === 'Paid' ? 'Paid' : 'Unpaid';
        apt.paymentMethod = inv.paymentMethod;
      }
    }
    saveStore(store);
    res.json({ invoice: inv });
  });

  app.get('/api/admin/invoices/export', requireStaffRole(['admin', 'receptionist']), (_req, res) => {
    const invoiceRows = store.invoices.map((i) => ({
      InvoiceNumber: i.invoiceNumber,
      Patient: i.patientName,
      Items: i.items.map((it) => `${it.description} (x${it.quantity})`).join('; '),
      SubtotalUSD: i.subtotal,
      TotalUSD: i.total,
      Status: i.status,
      PaymentMethod: i.paymentMethod,
      IssuedAt: i.issuedAt,
      PaidAt: i.paidAt || '',
    }));

    const aptRows = store.appointments.map((a) => ({
      Reference: a.confirmationLog?.referenceCode || a.id,
      Patient: a.patientName,
      Doctor: a.doctorName,
      Service: a.serviceName,
      Date: a.date,
      Time: a.time,
      Status: a.status,
      Source: a.source,
      PriceUSD: a.price,
      Payment: a.paymentStatus,
    }));

    const wb = XLSX.utils.book_new();
    const wsInvoices = XLSX.utils.json_to_sheet(invoiceRows);
    const wsApts = XLSX.utils.json_to_sheet(aptRows);
    XLSX.utils.book_append_sheet(wb, wsInvoices, 'Invoices');
    XLSX.utils.book_append_sheet(wb, wsApts, 'Appointments');
    const buf = XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' }) as Buffer;

    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', 'attachment; filename="alderwood-clinic-report.xlsx"');
    res.send(buf);
  });

  app.get('/api/admin/staff', requireStaffRole(['admin']), (_req, res) => {
    res.json({
      staff: store.staff.map((s) => ({
        id: s.id,
        name: s.name,
        email: s.email,
        role: s.role,
        doctorId: s.doctorId,
        createdAt: s.createdAt,
      })),
    });
  });

  app.post('/api/admin/staff', requireStaffRole(['admin']), (req, res) => {
    const name = String(req.body?.name || '').trim().slice(0, 80);
    const email = String(req.body?.email || '').trim().toLowerCase().slice(0, 120);
    const password = String(req.body?.password || '');
    const role: StaffRole = ['admin', 'doctor', 'receptionist'].includes(req.body?.role)
      ? req.body.role
      : 'receptionist';
    const doctorId = typeof req.body?.doctorId === 'string' ? req.body.doctorId : undefined;

    if (!name || !email.includes('@') || password.length < 8) {
      res.status(400).json({ error: 'Name, valid email, and password (8+ chars) are required.' });
      return;
    }
    if (store.staff.some((s) => s.email.toLowerCase() === email)) {
      res.status(409).json({ error: 'A staff account with that email already exists.' });
      return;
    }

    const { salt, hash } = hashPassword(password);
    const newStaff: StoredStaffUser = {
      id: `staff-${Date.now()}`,
      name,
      email,
      role,
      doctorId,
      passwordSalt: salt,
      passwordHash: hash,
      createdAt: new Date().toISOString(),
    };
    store.staff.push(newStaff);
    saveStore(store);

    res.status(201).json({
      user: {
        id: newStaff.id,
        name: newStaff.name,
        email: newStaff.email,
        role: newStaff.role,
        doctorId: newStaff.doctorId,
        createdAt: newStaff.createdAt,
      },
    });
  });

  // ---- VITE DEV MIDDLEWARE / PRODUCTION STATIC ----
  if (options.serveFrontend !== false) {
    if (process.env.NODE_ENV !== 'production') {
      const vite = await createViteServer({
        server: { middlewareMode: true },
        appType: 'spa',
      });
      app.use(vite.middlewares);
    } else {
      const distPath = path.resolve(process.cwd(), 'dist');
      app.use(express.static(distPath));
      app.get('*', (_req, res) => {
        res.sendFile(path.resolve(distPath, 'index.html'));
      });
    }
  }

  return { app, httpServer };
}

async function startServer() {
  const { httpServer } = await createApp();
  httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(`Alderwood Medical Clinic server running on http://localhost:${PORT}`);
  });
}

const directExecution =
  process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href;

if (directExecution) {
  startServer().catch((err) => {
    console.error('Failed to start server:', err);
    process.exit(1);
  });
}
