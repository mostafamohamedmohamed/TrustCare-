export type StaffRole = 'admin' | 'doctor' | 'receptionist';

export type AppointmentStatus = 'Confirmed' | 'Pending' | 'Completed' | 'Cancelled';

export type PaymentMethod = 'Card' | 'Cash' | 'Apple Pay' | 'Google Pay' | 'Unpaid';

export type InvoiceStatus = 'Paid' | 'Pending' | 'Refunded';

export interface ClinicService {
  id: string;
  name: string;
  category: string;
  durationMinutes: number;
  price: number;
  priceNote: string;
  description: string;
  icon: 'stethoscope' | 'flask' | 'video' | 'baby' | 'sparkles' | 'heart' | 'shield' | 'activity';
  availableDoctorIds: string[];
}

export interface DoctorProfile {
  id: string;
  name: string;
  role: string;
  specialty: string;
  credentials: string;
  experienceYears: number;
  rating: number;
  reviewCount: number;
  photo: string;
  bio: string;
  languages: string[];
  availableDays: number[]; // 0 = Sun ... 6 = Sat
  consultationFee: number;
}

export interface PublicSlot {
  doctorId: string;
  date: string; // YYYY-MM-DD
  time: string; // HH:mm
  status: AppointmentStatus;
}

export interface OperatingHour {
  day: string;
  hours: string;
  closed?: boolean;
}

export interface HolidayItem {
  date: string;
  name: string;
  note: string;
}

export interface PatientReview {
  id: string;
  patientName: string;
  service: string;
  doctorName: string;
  rating: number;
  date: string;
  quote: string;
}

export interface FaqItem {
  id: string;
  category: string;
  question: string;
  answer: string;
}

export interface Announcement {
  id: string;
  title: string;
  date: string;
  body: string;
  category: string;
}

export interface InsurancePartner {
  name: string;
  planType: string;
}

export interface PublicClinicData {
  clinicName: string;
  address: string;
  phone: string;
  whatsapp: string;
  email: string;
  coordinates: { lat: number; lng: number };
  stats: {
    yearsExperience: number;
    patientsServed: number;
    averageRating: number;
    totalReviews: number;
    sameDayAvailability: string;
  };
  services: ClinicService[];
  doctors: DoctorProfile[];
  operatingHours: OperatingHour[];
  holidays: HolidayItem[];
  reviews: PatientReview[];
  faqs: FaqItem[];
  announcements: Announcement[];
  insurancePartners: InsurancePartner[];
  timeSlots: string[];
  bookedSlots: PublicSlot[];
}

export interface NextAvailableSlot {
  doctorId: string;
  doctorName: string;
  specialty: string;
  date: string;
  time: string;
  formattedDate: string;
}

export interface Appointment {
  id: string;
  patientId: string;
  patientName: string;
  patientMobile: string;
  patientEmail: string;
  doctorId: string;
  doctorName: string;
  serviceId: string;
  serviceName: string;
  date: string; // YYYY-MM-DD
  time: string; // HH:mm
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

export interface Prescription {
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

export interface ClinicalNote {
  id: string;
  patientId: string;
  doctorName: string;
  date: string;
  summary: string;
}

export interface PatientRecord {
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

export interface PatientDetail extends PatientRecord {
  appointments: Appointment[];
  prescriptions: Prescription[];
  invoices: Invoice[];
  clinicalNotes: ClinicalNote[];
}

export interface Invoice {
  id: string;
  invoiceNumber: string;
  patientId: string;
  patientName: string;
  appointmentId?: string;
  items: { description: string; quantity: number; unitPrice: number }[];
  subtotal: number;
  tax: number;
  total: number;
  status: InvoiceStatus;
  paymentMethod: PaymentMethod;
  issuedAt: string;
  paidAt?: string;
}

export interface StaffUser {
  id: string;
  name: string;
  email: string;
  role: StaffRole;
  doctorId?: string;
  createdAt: string;
}

export interface AdminOverview {
  daily: {
    appointments: number;
    confirmed: number;
    completed: number;
    cancelled: number;
    newPatients: number;
    revenue: number;
  };
  monthly: {
    totalAppointments: number;
    revenue: number;
    cancellationRate: number;
    avgTicketValue: number;
  };
  revenueTrend: { label: string; revenue: number; appointments: number }[];
  monthlySeries: { month: string; revenue: number; visits: number; cancelled: number }[];
  topServices: { name: string; count: number; revenue: number }[];
  statusBreakdown: { status: string; count: number }[];
  contactMessages: {
    id: string;
    name: string;
    mobile: string;
    message: string;
    createdAt: string;
  }[];
}

export interface NotificationItem {
  id: string;
  type: 'reminder' | 'update' | 'offer' | 'prescription';
  title: string;
  body: string;
  timestamp: string;
  read: boolean;
}
