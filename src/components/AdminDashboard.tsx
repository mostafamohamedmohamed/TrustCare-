import { useCallback, useEffect, useMemo, useState } from 'react';
import TrustCareLogo from './TrustCareLogo';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  ArrowLeft,
  Calendar,
  Download,
  FileText,
  LayoutDashboard,
  LogOut,
  Plus,
  Printer,
  Search,
  Shield,
  Users,
} from 'lucide-react';
import type {
  AdminOverview,
  Appointment,
  AppointmentStatus,
  DoctorProfile,
  Invoice,
  PatientDetail,
  PatientRecord,
  StaffRole,
  StaffUser,
} from '../types/clinic';

interface AdminDashboardProps {
  doctors: DoctorProfile[];
  onBackToWebsite: () => void;
  onDataChanged: () => void;
  wsVersion: number;
}

type AdminTab = 'overview' | 'calendar' | 'patients' | 'invoices' | 'reports' | 'staff';

const STATUS_STYLE: Record<AppointmentStatus, string> = {
  Confirmed: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  Completed: 'bg-blue-50 text-blue-800 border-blue-200',
  Pending: 'bg-amber-50 text-amber-800 border-amber-200',
  Cancelled: 'bg-red-50 text-red-800 border-red-200',
};

function isoDate(offset = 0) {
  const d = new Date();
  d.setDate(d.getDate() + offset);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export default function AdminDashboard({
  doctors,
  onBackToWebsite,
  onDataChanged,
  wsVersion,
}: AdminDashboardProps) {
  const [authStatus, setAuthStatus] = useState<'loading' | 'setup' | 'login' | 'ready'>('loading');
  const [demoEnabled, setDemoEnabled] = useState(true);
  const [demoLoading, setDemoLoading] = useState<StaffRole | null>(null);
  const [token, setToken] = useState<string>('');
  const [currentUser, setCurrentUser] = useState<StaffUser | null>(null);
  const [authError, setAuthError] = useState('');

  // Login / Setup form fields
  const [setupName, setSetupName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  const [tab, setTab] = useState<AdminTab>('overview');
  const [overview, setOverview] = useState<AdminOverview | null>(null);
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [patients, setPatients] = useState<PatientRecord[]>([]);
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [staffList, setStaffList] = useState<StaffUser[]>([]);
  const [patientSearch, setPatientSearch] = useState('');
  const [selectedPatient, setSelectedPatient] = useState<PatientDetail | null>(null);
  const [loadingData, setLoadingData] = useState(false);
  const [banner, setBanner] = useState('');

  // Calendar state
  const [calendarView, setCalendarView] = useState<'weekly' | 'daily'>('weekly');
  const [draggingAptId, setDraggingAptId] = useState<string | null>(null);

  // Invoice create modal state
  const [showInvoiceForm, setShowInvoiceForm] = useState(false);
  const [invPatientId, setInvPatientId] = useState('');
  const [invDesc, setInvDesc] = useState('General Consultation');
  const [invPrice, setInvPrice] = useState('120');
  const [invMethod, setInvMethod] = useState<'Card' | 'Cash' | 'Unpaid'>('Card');
  const [printInvoice, setPrintInvoice] = useState<Invoice | null>(null);

  // Prescription & note state
  const [rxMed, setRxMed] = useState('');
  const [rxDosage, setRxDosage] = useState('');
  const [rxFreq, setRxFreq] = useState('Once daily');
  const [noteText, setNoteText] = useState('');

  // New staff state
  const [newStaffName, setNewStaffName] = useState('');
  const [newStaffEmail, setNewStaffEmail] = useState('');
  const [newStaffPassword, setNewStaffPassword] = useState('');
  const [newStaffRole, setNewStaffRole] = useState<StaffRole>('doctor');
  const [newStaffDoctorId, setNewStaffDoctorId] = useState(doctors[0]?.id || '');

  const authHeaders = useMemo(
    () => ({
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    }),
    [token],
  );

  useEffect(() => {
    fetch('/api/auth/status')
      .then((r) => r.json())
      .then((data) => {
        setAuthStatus(data.setupRequired ? 'setup' : 'login');
        setDemoEnabled(data.demoEnabled !== false);
      })
      .catch(() => setAuthStatus('login'));
  }, []);

  const loadAllData = useCallback(
    async (bearer: string, role?: StaffRole) => {
      if (!bearer) return;
      setLoadingData(true);
      const headers = { Authorization: `Bearer ${bearer}` };
      try {
        const [ovRes, aptRes, patRes, invRes] = await Promise.all([
          fetch('/api/admin/overview', { headers }),
          fetch('/api/admin/appointments', { headers }),
          fetch(`/api/admin/patients?q=${encodeURIComponent(patientSearch)}`, { headers }),
          fetch('/api/admin/invoices', { headers }),
        ]);
        if (ovRes.ok) setOverview(await ovRes.json());
        if (aptRes.ok) setAppointments((await aptRes.json()).appointments || []);
        if (patRes.ok) {
          const list = (await patRes.json()).patients || [];
          setPatients(list);
          if (!invPatientId && list[0]) setInvPatientId(list[0].id);
        }
        if (invRes.ok) setInvoices((await invRes.json()).invoices || []);
        if (role === 'admin') {
          const stRes = await fetch('/api/admin/staff', { headers });
          if (stRes.ok) setStaffList((await stRes.json()).staff || []);
        }
      } finally {
        setLoadingData(false);
      }
    },
    [patientSearch, invPatientId],
  );

  useEffect(() => {
    if (authStatus === 'ready' && token) {
      loadAllData(token, currentUser?.role);
    }
  }, [authStatus, token, currentUser?.role, wsVersion, loadAllData]);

  const handleSetup = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    try {
      const res = await fetch('/api/auth/setup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: setupName, email, password }),
      });
      const body = await res.json();
      if (!res.ok) {
        setAuthError(body.error || 'Setup failed.');
        return;
      }
      setToken(body.token);
      setCurrentUser(body.user);
      setAuthStatus('ready');
    } catch {
      setAuthError('Network error during setup.');
    }
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });
      const body = await res.json();
      if (!res.ok) {
        setAuthError(body.error || 'Sign-in failed.');
        return;
      }
      setToken(body.token);
      setCurrentUser(body.user);
      setAuthStatus('ready');
    } catch {
      setAuthError('Network error during sign-in.');
    }
  };

  const handleDemoSignIn = async (role: StaffRole) => {
    setAuthError('');
    setDemoLoading(role);
    try {
      const res = await fetch('/api/auth/demo', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ role }),
      });
      const body = await res.json();
      if (!res.ok) {
        setAuthError(body.error || 'Demo sign-in unavailable.');
        return;
      }
      setToken(body.token);
      setCurrentUser(body.user);
      setTab('overview');
      setSelectedPatient(null);
      setAuthStatus('ready');
    } catch {
      setAuthError('Network error during demo sign-in.');
    } finally {
      setDemoLoading(null);
    }
  };

  const handleLogout = async () => {
    await fetch('/api/auth/logout', { method: 'POST' });
    setToken('');
    setCurrentUser(null);
    setPassword('');
    setTab('overview');
    setAuthStatus('login');
  };

  const notify = (msg: string) => {
    setBanner(msg);
    setTimeout(() => setBanner(''), 3500);
  };

  const updateAppointment = async (
    id: string,
    patch: Partial<{ date: string; time: string; status: AppointmentStatus }>,
  ) => {
    const res = await fetch(`/api/admin/appointments/${id}`, {
      method: 'PATCH',
      headers: authHeaders,
      body: JSON.stringify(patch),
    });
    if (res.ok) {
      await loadAllData(token, currentUser?.role);
      onDataChanged();
      notify('Appointment updated and synced across clinic views.');
    }
  };

  const openPatientProfile = async (patientId: string) => {
    const res = await fetch(`/api/admin/patients/${patientId}`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (res.ok) {
      setSelectedPatient(await res.json());
    }
  };

  const handleIssueRx = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedPatient) return;
    const res = await fetch(`/api/admin/patients/${selectedPatient.id}/prescriptions`, {
      method: 'POST',
      headers: authHeaders,
      body: JSON.stringify({ medication: rxMed, dosage: rxDosage, frequency: rxFreq }),
    });
    if (res.ok) {
      setRxMed('');
      setRxDosage('');
      await openPatientProfile(selectedPatient.id);
      notify('E-prescription issued and pushed to the patient mobile app.');
    }
  };

  const handleAddNote = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedPatient || !noteText.trim()) return;
    const res = await fetch(`/api/admin/patients/${selectedPatient.id}/notes`, {
      method: 'POST',
      headers: authHeaders,
      body: JSON.stringify({ summary: noteText.trim() }),
    });
    if (res.ok) {
      setNoteText('');
      await openPatientProfile(selectedPatient.id);
      notify('Clinical note saved.');
    }
  };

  const handleCreateInvoice = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch('/api/admin/invoices', {
      method: 'POST',
      headers: authHeaders,
      body: JSON.stringify({
        patientId: invPatientId,
        paymentMethod: invMethod,
        items: [{ description: invDesc, quantity: 1, unitPrice: Number(invPrice) || 0 }],
      }),
    });
    if (res.ok) {
      setShowInvoiceForm(false);
      await loadAllData(token, currentUser?.role);
      notify('Invoice generated.');
    }
  };

  const handlePayInvoice = async (inv: Invoice, method: 'Card' | 'Cash', refund = false) => {
    const res = await fetch(`/api/admin/invoices/${inv.id}/pay`, {
      method: 'PATCH',
      headers: authHeaders,
      body: JSON.stringify({ paymentMethod: method, refund }),
    });
    if (res.ok) {
      await loadAllData(token, currentUser?.role);
      notify(refund ? 'Invoice refunded.' : `Invoice marked Paid via ${method}.`);
    }
  };

  const handleExportExcel = async () => {
    const res = await fetch('/api/admin/invoices/export', {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (!res.ok) {
      notify('Export requires Admin or Receptionist role.');
      return;
    }
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'alderwood-clinic-report.xlsx';
    a.click();
    URL.revokeObjectURL(url);
    notify('Excel workbook downloaded.');
  };

  const handleAddStaff = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch('/api/admin/staff', {
      method: 'POST',
      headers: authHeaders,
      body: JSON.stringify({
        name: newStaffName,
        email: newStaffEmail,
        password: newStaffPassword,
        role: newStaffRole,
        doctorId: newStaffRole === 'doctor' ? newStaffDoctorId : undefined,
      }),
    });
    const body = await res.json();
    if (!res.ok) {
      notify(body.error || 'Could not create staff account.');
      return;
    }
    setNewStaffName('');
    setNewStaffEmail('');
    setNewStaffPassword('');
    await loadAllData(token, currentUser?.role);
    notify(`${body.user.role} account created.`);
  };

  const weekDays = useMemo(() => [-1, 0, 1, 2, 3, 4].map((o) => isoDate(o)), []);
  const dailySlots = ['09:00', '09:30', '10:00', '10:30', '11:00', '13:30', '14:00', '15:00', '16:00'];

  // Auth Gate (First-Run Setup or JWT Login)
  if (authStatus !== 'ready') {
    return (
      <div className="min-h-screen bg-[#FAFAF8] flex flex-col items-center justify-center p-6">
        <div className="w-full max-w-md rounded-2xl border border-[#E4E2DA] bg-white p-8">
          <button
            type="button"
            onClick={onBackToWebsite}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[#134E4A] hover:underline mb-6"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> Back to Website
          </button>

          <div className="flex items-center gap-2.5 mb-2">
            <Shield className="h-5 w-5 text-[#134E4A]" />
            <h1 className="font-serif text-2xl text-[#1C2423]">
              {authStatus === 'setup' ? 'Claim Clinic Admin Account' : 'Staff Workspace Sign In'}
            </h1>
          </div>
          <p className="text-xs text-[#5A6562] leading-5 mb-6">
            {authStatus === 'setup'
              ? 'Create the initial Administrator credentials to secure appointments, patient records, and billing. Passwords are hashed on the server with scrypt.'
              : 'Sign in with your assigned Admin, Doctor, or Receptionist account. Sessions use signed JWT bearer tokens.'}
          </p>

          {authError && (
            <div className="mb-4 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-800">
              {authError}
            </div>
          )}

          {authStatus === 'loading' ? (
            <p className="text-sm text-[#5A6562] py-6 text-center">Checking workspace status...</p>
          ) : authStatus === 'setup' ? (
            <form onSubmit={handleSetup} className="space-y-4">
              <label className="block space-y-1">
                <span className="text-xs font-medium text-[#1C2423]">Administrator Name</span>
                <input
                  required
                  type="text"
                  value={setupName}
                  onChange={(e) => setSetupName(e.target.value)}
                  placeholder="Dr. Layla Haddad"
                  className="w-full rounded-lg border border-[#E4E2DA] px-3.5 py-2.5 text-sm focus:border-[#134E4A] focus:outline-none"
                />
              </label>
              <label className="block space-y-1">
                <span className="text-xs font-medium text-[#1C2423]">Work Email</span>
                <input
                  required
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="admin@alderwoodclinic.example"
                  className="w-full rounded-lg border border-[#E4E2DA] px-3.5 py-2.5 text-sm focus:border-[#134E4A] focus:outline-none"
                />
              </label>
              <label className="block space-y-1">
                <span className="text-xs font-medium text-[#1C2423]">Password (8+ characters)</span>
                <input
                  required
                  minLength={8}
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Create a strong password"
                  className="w-full rounded-lg border border-[#E4E2DA] px-3.5 py-2.5 text-sm focus:border-[#134E4A] focus:outline-none"
                />
              </label>
              <button
                type="submit"
                className="w-full rounded-lg bg-[#134E4A] px-4 py-2.5 text-sm font-medium text-white hover:bg-[#0F3D3A] transition-colors"
              >
                Initialize Admin Workspace
              </button>
            </form>
          ) : (
            <form onSubmit={handleLogin} className="space-y-4">
              <label className="block space-y-1">
                <span className="text-xs font-medium text-[#1C2423]">Staff Email</span>
                <input
                  required
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@alderwoodclinic.example"
                  className="w-full rounded-lg border border-[#E4E2DA] px-3.5 py-2.5 text-sm focus:border-[#134E4A] focus:outline-none"
                />
              </label>
              <label className="block space-y-1">
                <span className="text-xs font-medium text-[#1C2423]">Password</span>
                <input
                  required
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter password"
                  className="w-full rounded-lg border border-[#E4E2DA] px-3.5 py-2.5 text-sm focus:border-[#134E4A] focus:outline-none"
                />
              </label>
              <button
                type="submit"
                className="w-full rounded-lg bg-[#134E4A] px-4 py-2.5 text-sm font-medium text-white hover:bg-[#0F3D3A] transition-colors"
              >
                Sign In to Dashboard
              </button>
            </form>
          )}

          {demoEnabled && authStatus !== 'loading' && (
            <div className="mt-6 pt-5 border-t border-[#E4E2DA] space-y-3">
              <div className="flex items-center justify-between">
                <p className="text-xs font-semibold text-[#1C2423]">Try Instant Demo Workspace</p>
                <span className="text-[11px] text-[#5A6562]">2h signed session</span>
              </div>
              <div className="grid grid-cols-3 gap-2">
                {(
                  [
                    ['admin', 'Admin', 'Full access'],
                    ['doctor', 'Doctor', 'Charts & Rx'],
                    ['receptionist', 'Front Desk', 'Billing & desk'],
                  ] as const
                ).map(([role, label, desc]) => (
                  <button
                    key={role}
                    type="button"
                    disabled={demoLoading !== null}
                    onClick={() => handleDemoSignIn(role)}
                    className="flex flex-col items-start rounded-lg border border-[#E4E2DA] bg-[#FAFAF8] px-3 py-2.5 text-start hover:border-[#134E4A] hover:bg-white disabled:opacity-60 transition-colors"
                  >
                    <span className="text-xs font-semibold text-[#134E4A]">
                      {demoLoading === role ? 'Opening...' : label}
                    </span>
                    <span className="text-[10px] text-[#5A6562] mt-0.5 leading-tight">{desc}</span>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    );
  }

  const navItems: { id: AdminTab; label: string; icon: typeof LayoutDashboard; roles: StaffRole[] }[] = [
    { id: 'overview', label: 'Overview', icon: LayoutDashboard, roles: ['admin', 'doctor', 'receptionist'] },
    { id: 'calendar', label: 'Calendar', icon: Calendar, roles: ['admin', 'doctor', 'receptionist'] },
    { id: 'patients', label: 'Patients', icon: Users, roles: ['admin', 'doctor', 'receptionist'] },
    { id: 'invoices', label: 'Invoices & Billing', icon: FileText, roles: ['admin', 'receptionist', 'doctor'] },
    { id: 'reports', label: 'Monthly Reports', icon: Download, roles: ['admin', 'receptionist'] },
    { id: 'staff', label: 'Staff Roles', icon: Shield, roles: ['admin'] },
  ];

  const visibleNav = navItems.filter((n) => currentUser && n.roles.includes(currentUser.role));

  return (
    <div className="min-h-screen bg-[#FAFAF8] text-[#1C2423] flex flex-col lg:flex-row">
      {/* Sidebar */}
      <aside className="no-print w-full lg:w-64 shrink-0 border-b lg:border-b-0 lg:border-r border-[#E4E2DA] bg-white flex flex-col justify-between p-5">
        <div>
          <div className="mb-8">
            <TrustCareLogo wordmark="TrustCare Admin" size="sm" />
            <p className="text-xs text-[#5A6562] mt-0.5 capitalize">
              {currentUser?.name} · {currentUser?.role}
            </p>
            {currentUser?.id.startsWith('demo-') && demoEnabled && (
              <div className="mt-3 pt-3 border-t border-[#E4E2DA] space-y-1.5">
                <p className="text-[10px] font-medium text-[#5A6562]">Switch Demo Role</p>
                <div className="grid grid-cols-3 gap-1 rounded-lg bg-[#F2F1EC] p-0.5">
                  {(['admin', 'doctor', 'receptionist'] as const).map((r) => (
                    <button
                      key={r}
                      type="button"
                      disabled={demoLoading !== null}
                      onClick={() => handleDemoSignIn(r)}
                      className={`rounded-md py-1 text-[10px] font-medium capitalize transition-colors ${
                        currentUser.role === r
                          ? 'bg-white text-[#134E4A] shadow-2xs'
                          : 'text-[#5A6562] hover:text-[#1C2423]'
                      }`}
                    >
                      {r === 'receptionist' ? 'Desk' : r}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
          <nav className="flex lg:flex-col gap-1 overflow-x-auto">
            {visibleNav.map((item) => {
              const Icon = item.icon;
              const active = tab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setTab(item.id)}
                  className={`flex items-center gap-2.5 rounded-lg px-3.5 py-2.5 text-sm font-medium transition-colors whitespace-nowrap shrink-0 ${
                    active
                      ? 'bg-[#E6EFED] text-[#134E4A]'
                      : 'text-[#5A6562] hover:bg-[#FAFAF8] hover:text-[#1C2423]'
                  }`}
                >
                  <Icon className="h-4 w-4 shrink-0" />
                  {item.label}
                </button>
              );
            })}
          </nav>
        </div>

        <div className="mt-6 pt-5 border-t border-[#E4E2DA] flex flex-row lg:flex-col gap-2">
          <button
            type="button"
            onClick={onBackToWebsite}
            className="flex items-center gap-2 rounded-lg px-3.5 py-2 text-xs font-medium text-[#5A6562] hover:bg-[#FAFAF8] hover:text-[#1C2423]"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> Public Website
          </button>
          <button
            type="button"
            onClick={handleLogout}
            className="flex items-center gap-2 rounded-lg px-3.5 py-2 text-xs font-medium text-red-700 hover:bg-red-50"
          >
            <LogOut className="h-3.5 w-3.5" /> Sign Out
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 p-6 lg:p-8 max-w-full overflow-x-hidden">
        {banner && (
          <div className="no-print mb-5 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-medium text-emerald-900">
            {banner}
          </div>
        )}

        {/* Print Invoice Overlay */}
        {printInvoice && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
            <div className="w-full max-w-lg rounded-2xl bg-white p-8 border border-[#E4E2DA] space-y-6">
              <div className="flex items-start justify-between">
                <div>
                  <TrustCareLogo wordmark="TrustCare" size="md" />
                  <p className="text-xs text-[#5A6562] mt-1">420 Alderwood Way, Suite 100 · San Francisco</p>
                </div>
                <span className="font-mono text-xs text-[#134E4A]">{printInvoice.invoiceNumber}</span>
              </div>
              <div className="text-xs space-y-1 text-[#5A6562]">
                <p><strong className="text-[#1C2423]">Billed To:</strong> {printInvoice.patientName}</p>
                <p><strong className="text-[#1C2423]">Issued:</strong> {printInvoice.issuedAt}</p>
                <p><strong className="text-[#1C2423]">Status:</strong> {printInvoice.status} ({printInvoice.paymentMethod})</p>
              </div>
              <table className="w-full text-sm border-collapse">
                <thead>
                  <tr className="border-b border-[#E4E2DA] text-xs text-[#5A6562]">
                    <th className="py-2 text-left">Description</th>
                    <th className="py-2 text-right">Qty</th>
                    <th className="py-2 text-right">Amount</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E4E2DA]">
                  {printInvoice.items.map((it, idx) => (
                    <tr key={idx}>
                      <td className="py-2.5 text-[#1C2423]">{it.description}</td>
                      <td className="py-2.5 text-right font-mono tabular-nums">{it.quantity}</td>
                      <td className="py-2.5 text-right font-mono tabular-nums">
                        ${(it.quantity * it.unitPrice).toFixed(2)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <div className="flex justify-between pt-3 border-t border-[#E4E2DA] text-base font-semibold">
                <span>Total</span>
                <span className="font-mono tabular-nums">${printInvoice.total.toFixed(2)}</span>
              </div>
              <div className="no-print flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setPrintInvoice(null)}
                  className="rounded-lg border border-[#E4E2DA] px-4 py-2 text-xs font-medium text-[#1C2423]"
                >
                  Close
                </button>
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#134E4A] px-4 py-2 text-xs font-medium text-white"
                >
                  <Printer className="h-3.5 w-3.5" /> Print / Save PDF
                </button>
              </div>
            </div>
          </div>
        )}

        {/* OVERVIEW TAB */}
        {tab === 'overview' && overview && (
          <div className="space-y-8">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <h1 className="font-serif text-3xl text-[#1C2423]">Daily Clinic Overview</h1>
                <p className="text-xs text-[#5A6562] mt-1">
                  Real-time metrics across website, mobile app, and front desk bookings.
                </p>
              </div>
              {currentUser?.role !== 'doctor' && (
                <button
                  type="button"
                  onClick={handleExportExcel}
                  className="inline-flex items-center gap-2 rounded-lg border border-[#E4E2DA] bg-white px-4 py-2 text-xs font-medium text-[#1C2423] hover:border-[#134E4A]"
                >
                  <Download className="h-3.5 w-3.5 text-[#134E4A]" /> Export Excel (.xlsx)
                </button>
              )}
            </div>

            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <div className="rounded-xl border border-[#E4E2DA] bg-white p-5">
                <p className="text-xs text-[#5A6562]">Appointments Today</p>
                <p className="font-serif text-3xl text-[#1C2423] tabular-nums mt-1">
                  {overview.daily.appointments}
                </p>
                <p className="text-xs text-[#5A6562] mt-1">
                  {overview.daily.confirmed} confirmed · {overview.daily.completed} completed
                </p>
              </div>
              <div className="rounded-xl border border-[#E4E2DA] bg-white p-5">
                <p className="text-xs text-[#5A6562]">New Patients Today</p>
                <p className="font-serif text-3xl text-[#1C2423] tabular-nums mt-1">
                  {overview.daily.newPatients}
                </p>
                <p className="text-xs text-[#5A6562] mt-1">Registered via web &amp; mobile</p>
              </div>
              <div className="rounded-xl border border-[#E4E2DA] bg-white p-5">
                <p className="text-xs text-[#5A6562]">Collected Revenue Today</p>
                <p className="font-serif text-3xl text-[#134E4A] tabular-nums mt-1">
                  ${overview.daily.revenue.toLocaleString()}
                </p>
                <p className="text-xs text-[#5A6562] mt-1">Paid invoices settled</p>
              </div>
              <div className="rounded-xl border border-[#E4E2DA] bg-white p-5">
                <p className="text-xs text-[#5A6562]">Monthly Cancellation Rate</p>
                <p className="font-serif text-3xl text-[#1C2423] tabular-nums mt-1">
                  {overview.monthly.cancellationRate}%
                </p>
                <p className="text-xs text-[#5A6562] mt-1">
                  Avg visit ticket ${overview.monthly.avgTicketValue}
                </p>
              </div>
            </div>

            <div className="grid gap-6 lg:grid-cols-12">
              <div className="lg:col-span-7 rounded-xl border border-[#E4E2DA] bg-white p-6">
                <h2 className="font-serif text-lg text-[#1C2423] mb-4">7-Day Revenue Trend</h2>
                <div className="h-[260px] w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={overview.revenueTrend}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#E4E2DA" vertical={false} />
                      <XAxis dataKey="label" tick={{ fontSize: 12, fill: '#5A6562' }} />
                      <YAxis tick={{ fontSize: 12, fill: '#5A6562' }} />
                      <Tooltip />
                      <Bar dataKey="revenue" fill="#134E4A" radius={[6, 6, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>

              <div className="lg:col-span-5 rounded-xl border border-[#E4E2DA] bg-white p-6">
                <h2 className="font-serif text-lg text-[#1C2423] mb-4">Top Requested Services</h2>
                <div className="divide-y divide-[#E4E2DA] text-sm">
                  {overview.topServices.slice(0, 6).map((srv) => (
                    <div key={srv.name} className="py-3 flex items-center justify-between gap-3">
                      <span className="text-[#1C2423] truncate">{srv.name}</span>
                      <span className="font-mono text-xs text-[#5A6562] tabular-nums shrink-0">
                        {srv.count} visits · ${srv.revenue}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="rounded-xl border border-[#E4E2DA] bg-white p-6">
              <h2 className="font-serif text-lg text-[#1C2423] mb-4">Recent Contact Inquiries</h2>
              <div className="divide-y divide-[#E4E2DA] text-sm">
                {overview.contactMessages.map((msg) => (
                  <div key={msg.id} className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div>
                      <p className="font-medium text-[#1C2423]">
                        {msg.name} <span className="font-mono text-xs text-[#5A6562]">· {msg.mobile}</span>
                      </p>
                      <p className="text-xs text-[#5A6562] mt-0.5">{msg.message}</p>
                    </div>
                    <span className="text-xs text-[#5A6562] shrink-0">
                      {new Date(msg.createdAt).toLocaleDateString()}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* CALENDAR TAB (DRAG & DROP) */}
        {tab === 'calendar' && (
          <div className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <h1 className="font-serif text-3xl text-[#1C2423]">Appointment Calendar</h1>
                <p className="text-xs text-[#5A6562] mt-1">
                  Drag and drop appointments between days or time slots to reschedule immediately.
                </p>
              </div>
              <div className="flex rounded-lg bg-[#F2F1EC] p-1">
                {(['weekly', 'daily'] as const).map((mode) => (
                  <button
                    key={mode}
                    type="button"
                    onClick={() => setCalendarView(mode)}
                    className={`rounded-md px-3.5 py-1.5 text-xs font-medium capitalize ${
                      calendarView === mode ? 'bg-white text-[#1C2423] shadow-xs' : 'text-[#5A6562]'
                    }`}
                  >
                    {mode}
                  </button>
                ))}
              </div>
            </div>

            {calendarView === 'weekly' ? (
              <div className="grid gap-3 md:grid-cols-3 xl:grid-cols-6">
                {weekDays.map((day) => {
                  const dayApts = appointments
                    .filter((a) => a.date === day)
                    .sort((a, b) => a.time.localeCompare(b.time));
                  return (
                    <div
                      key={day}
                      onDragOver={(e) => e.preventDefault()}
                      onDrop={() => {
                        if (draggingAptId) {
                          updateAppointment(draggingAptId, { date: day });
                          setDraggingAptId(null);
                        }
                      }}
                      className="min-h-[300px] rounded-xl border border-[#E4E2DA] bg-white p-3 space-y-2.5"
                    >
                      <div className="pb-2 border-b border-[#E4E2DA] flex items-center justify-between">
                        <span className="font-mono text-xs font-medium text-[#1C2423]">{day}</span>
                        <span className="text-[11px] text-[#5A6562] tabular-nums">{dayApts.length}</span>
                      </div>
                      {dayApts.map((apt) => (
                        <div
                          key={apt.id}
                          draggable
                          onDragStart={() => setDraggingAptId(apt.id)}
                          className={`cursor-grab active:cursor-grabbing rounded-lg border p-2.5 text-xs space-y-1.5 ${STATUS_STYLE[apt.status]}`}
                        >
                          <div className="flex items-center justify-between font-mono text-[11px]">
                            <span>{apt.time}</span>
                            <span>{apt.status}</span>
                          </div>
                          <p className="font-semibold text-[#1C2423]">{apt.patientName}</p>
                          <p className="text-[11px] text-[#5A6562] truncate">{apt.serviceName}</p>
                          <select
                            aria-label={`Change status for ${apt.patientName}`}
                            value={apt.status}
                            onChange={(e) =>
                              updateAppointment(apt.id, { status: e.target.value as AppointmentStatus })
                            }
                            className="w-full rounded border border-black/10 bg-white/80 px-1.5 py-1 text-[11px] text-[#1C2423]"
                          >
                            <option value="Confirmed">Confirmed</option>
                            <option value="Pending">Pending</option>
                            <option value="Completed">Completed</option>
                            <option value="Cancelled">Cancelled</option>
                          </select>
                        </div>
                      ))}
                      {dayApts.length === 0 && (
                        <p className="text-[11px] text-[#5A6562]/70 py-6 text-center">
                          Drop appointment here
                        </p>
                      )}
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="divide-y divide-[#E4E2DA] rounded-xl border border-[#E4E2DA] bg-white">
                {dailySlots.map((slot) => {
                  const today = isoDate(0);
                  const slotApts = appointments.filter((a) => a.date === today && a.time === slot);
                  return (
                    <div
                      key={slot}
                      onDragOver={(e) => e.preventDefault()}
                      onDrop={() => {
                        if (draggingAptId) {
                          updateAppointment(draggingAptId, { date: today, time: slot });
                          setDraggingAptId(null);
                        }
                      }}
                      className="flex items-start gap-4 p-4 min-h-[72px]"
                    >
                      <span className="font-mono text-xs text-[#5A6562] w-16 shrink-0 pt-1">
                        {slot}
                      </span>
                      <div className="flex-1 flex flex-wrap gap-2">
                        {slotApts.map((apt) => (
                          <div
                            key={apt.id}
                            draggable
                            onDragStart={() => setDraggingAptId(apt.id)}
                            className={`cursor-grab rounded-lg border px-3 py-2 text-xs ${STATUS_STYLE[apt.status]}`}
                          >
                            <strong>{apt.patientName}</strong> · {apt.doctorName} · {apt.status}
                          </div>
                        ))}
                        {slotApts.length === 0 && (
                          <span className="text-xs text-[#5A6562]/60 pt-1">Open slot (drag to move here)</span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* PATIENTS TAB */}
        {tab === 'patients' && (
          <div className="grid gap-6 lg:grid-cols-12">
            <div className="lg:col-span-5 space-y-4">
              <h1 className="font-serif text-3xl text-[#1C2423]">Patients</h1>
              <div className="relative">
                <Search className="absolute left-3.5 top-3 h-4 w-4 text-[#5A6562]" />
                <input
                  type="text"
                  value={patientSearch}
                  onChange={(e) => setPatientSearch(e.target.value)}
                  placeholder="Search name, phone, email, or insurance..."
                  className="w-full rounded-lg border border-[#E4E2DA] bg-white pl-10 pr-4 py-2.5 text-sm focus:border-[#134E4A] focus:outline-none"
                />
              </div>
              <div className="divide-y divide-[#E4E2DA] rounded-xl border border-[#E4E2DA] bg-white">
                {patients.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => openPatientProfile(p.id)}
                    className={`flex w-full items-center justify-between p-4 text-left hover:bg-[#FAFAF8] transition-colors ${
                      selectedPatient?.id === p.id ? 'bg-[#E6EFED]/50' : ''
                    }`}
                  >
                    <div>
                      <p className="text-sm font-semibold text-[#1C2423]">{p.fullName}</p>
                      <p className="text-xs text-[#5A6562] mt-0.5">
                        {p.insuranceProvider} · {p.mobile}
                      </p>
                    </div>
                    <span className="font-mono text-xs text-[#5A6562] tabular-nums">
                      {p.totalVisits} visits
                    </span>
                  </button>
                ))}
              </div>
            </div>

            <div className="lg:col-span-7">
              {selectedPatient ? (
                <div className="rounded-xl border border-[#E4E2DA] bg-white p-6 space-y-6">
                  <div className="flex flex-wrap items-start justify-between gap-4 pb-4 border-b border-[#E4E2DA]">
                    <div>
                      <h2 className="font-serif text-2xl text-[#1C2423]">{selectedPatient.fullName}</h2>
                      <p className="text-xs text-[#5A6562] mt-1">
                        {selectedPatient.email} · {selectedPatient.mobile} · Blood Group {selectedPatient.bloodGroup}
                      </p>
                    </div>
                    <span className="text-xs text-[#1C2423] bg-[#F2F1EC] px-3 py-1.5 rounded-lg">
                      Allergies: {selectedPatient.allergies.join(', ')}
                    </span>
                  </div>

                  {/* Prescriptions */}
                  <div>
                    <h3 className="text-sm font-semibold text-[#1C2423] mb-3">Prescriptions</h3>
                    <div className="space-y-2 mb-4">
                      {selectedPatient.prescriptions.map((rx) => (
                        <div key={rx.id} className="rounded-lg border border-[#E4E2DA] bg-[#FAFAF8] p-3 text-xs">
                          <p className="font-semibold text-[#1C2423]">
                            {rx.medication} · {rx.dosage}
                          </p>
                          <p className="text-[#5A6562] mt-0.5">
                            {rx.frequency} · {rx.duration} · {rx.doctorName} ({rx.date})
                          </p>
                        </div>
                      ))}
                    </div>
                    {(currentUser?.role === 'admin' || currentUser?.role === 'doctor') && (
                      <form onSubmit={handleIssueRx} className="grid sm:grid-cols-4 gap-2">
                        <input
                          required
                          placeholder="Medication"
                          value={rxMed}
                          onChange={(e) => setRxMed(e.target.value)}
                          className="rounded-lg border border-[#E4E2DA] px-3 py-2 text-xs"
                        />
                        <input
                          required
                          placeholder="Dosage (e.g. 10 mg)"
                          value={rxDosage}
                          onChange={(e) => setRxDosage(e.target.value)}
                          className="rounded-lg border border-[#E4E2DA] px-3 py-2 text-xs"
                        />
                        <input
                          required
                          placeholder="Frequency"
                          value={rxFreq}
                          onChange={(e) => setRxFreq(e.target.value)}
                          className="rounded-lg border border-[#E4E2DA] px-3 py-2 text-xs"
                        />
                        <button
                          type="submit"
                          className="rounded-lg bg-[#134E4A] px-3 py-2 text-xs font-medium text-white"
                        >
                          Issue E-Rx
                        </button>
                      </form>
                    )}
                  </div>

                  {/* Clinical Notes */}
                  <div className="pt-4 border-t border-[#E4E2DA]">
                    <h3 className="text-sm font-semibold text-[#1C2423] mb-3">Clinical Notes</h3>
                    <div className="space-y-2 mb-3">
                      {selectedPatient.clinicalNotes.map((n) => (
                        <div key={n.id} className="rounded-lg border border-[#E4E2DA] p-3 text-xs">
                          <p className="text-[#1C2423]">{n.summary}</p>
                          <p className="text-[#5A6562] mt-1">{n.doctorName} · {n.date}</p>
                        </div>
                      ))}
                    </div>
                    {(currentUser?.role === 'admin' || currentUser?.role === 'doctor') && (
                      <form onSubmit={handleAddNote} className="flex gap-2">
                        <input
                          placeholder="Add visit note..."
                          value={noteText}
                          onChange={(e) => setNoteText(e.target.value)}
                          className="flex-1 rounded-lg border border-[#E4E2DA] px-3 py-2 text-xs"
                        />
                        <button
                          type="submit"
                          className="rounded-lg border border-[#134E4A] px-4 py-2 text-xs font-medium text-[#134E4A]"
                        >
                          Save Note
                        </button>
                      </form>
                    )}
                  </div>

                  {/* Visit History */}
                  <div className="pt-4 border-t border-[#E4E2DA]">
                    <h3 className="text-sm font-semibold text-[#1C2423] mb-3">Visit History</h3>
                    <div className="divide-y divide-[#E4E2DA] text-xs">
                      {selectedPatient.appointments.map((apt) => (
                        <div key={apt.id} className="py-2.5 flex justify-between gap-2">
                          <span>{apt.date} · {apt.serviceName} ({apt.doctorName})</span>
                          <span className="font-mono text-[#5A6562]">{apt.status}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              ) : (
                <div className="h-full min-h-[280px] rounded-xl border border-[#E4E2DA] bg-white flex items-center justify-center p-8 text-sm text-[#5A6562]">
                  Select a patient on the left to inspect visit history, prescriptions, and invoices.
                </div>
              )}
            </div>
          </div>
        )}

        {/* INVOICES TAB */}
        {tab === 'invoices' && (
          <div className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <h1 className="font-serif text-3xl text-[#1C2423]">Invoices &amp; Payments</h1>
                <p className="text-xs text-[#5A6562] mt-1">
                  Generate itemized invoices, accept card or cash, print PDF receipts, and export Excel.
                </p>
              </div>
              <div className="flex gap-2">
                {currentUser?.role !== 'doctor' && (
                  <>
                    <button
                      type="button"
                      onClick={() => setShowInvoiceForm((v) => !v)}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-[#134E4A] px-4 py-2 text-xs font-medium text-white"
                    >
                      <Plus className="h-3.5 w-3.5" /> New Invoice
                    </button>
                    <button
                      type="button"
                      onClick={handleExportExcel}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-[#E4E2DA] bg-white px-4 py-2 text-xs font-medium text-[#1C2423]"
                    >
                      <Download className="h-3.5 w-3.5" /> Export .xlsx
                    </button>
                  </>
                )}
              </div>
            </div>

            {showInvoiceForm && (
              <form
                onSubmit={handleCreateInvoice}
                className="rounded-xl border border-[#E4E2DA] bg-white p-5 grid sm:grid-cols-5 gap-3 items-end"
              >
                <label className="block space-y-1">
                  <span className="text-xs font-medium">Patient</span>
                  <select
                    value={invPatientId}
                    onChange={(e) => setInvPatientId(e.target.value)}
                    className="w-full rounded-lg border border-[#E4E2DA] bg-white px-3 py-2 text-xs"
                  >
                    {patients.map((p) => (
                      <option key={p.id} value={p.id}>{p.fullName}</option>
                    ))}
                  </select>
                </label>
                <label className="block space-y-1 sm:col-span-2">
                  <span className="text-xs font-medium">Service / Item</span>
                  <input
                    required
                    value={invDesc}
                    onChange={(e) => setInvDesc(e.target.value)}
                    className="w-full rounded-lg border border-[#E4E2DA] px-3 py-2 text-xs"
                  />
                </label>
                <label className="block space-y-1">
                  <span className="text-xs font-medium">Amount ($)</span>
                  <input
                    required
                    type="number"
                    min="0"
                    value={invPrice}
                    onChange={(e) => setInvPrice(e.target.value)}
                    className="w-full rounded-lg border border-[#E4E2DA] px-3 py-2 text-xs font-mono"
                  />
                </label>
                <div className="flex gap-2">
                  <select
                    value={invMethod}
                    onChange={(e) => setInvMethod(e.target.value as 'Card' | 'Cash' | 'Unpaid')}
                    className="rounded-lg border border-[#E4E2DA] bg-white px-2.5 py-2 text-xs"
                  >
                    <option value="Card">Card</option>
                    <option value="Cash">Cash</option>
                    <option value="Unpaid">Unpaid</option>
                  </select>
                  <button
                    type="submit"
                    className="rounded-lg bg-[#134E4A] px-4 py-2 text-xs font-medium text-white shrink-0"
                  >
                    Create
                  </button>
                </div>
              </form>
            )}

            <div className="overflow-x-auto rounded-xl border border-[#E4E2DA] bg-white">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-[#E4E2DA] bg-[#FAFAF8] text-[#5A6562]">
                    <th className="py-3 px-4">Invoice</th>
                    <th className="py-3 px-4">Patient</th>
                    <th className="py-3 px-4">Issued</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-4 text-right">Total</th>
                    <th className="py-3 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E4E2DA]">
                  {invoices.map((inv) => (
                    <tr key={inv.id} className="hover:bg-[#FAFAF8]">
                      <td className="py-3.5 px-4 font-mono text-[#1C2423]">{inv.invoiceNumber}</td>
                      <td className="py-3.5 px-4 font-medium text-[#1C2423]">{inv.patientName}</td>
                      <td className="py-3.5 px-4 font-mono text-[#5A6562]">{inv.issuedAt}</td>
                      <td className="py-3.5 px-4 text-[#1C2423]">
                        {inv.status} · {inv.paymentMethod}
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono font-medium tabular-nums">
                        ${inv.total.toFixed(2)}
                      </td>
                      <td className="py-3.5 px-4 text-right space-x-2 whitespace-nowrap">
                        {inv.status === 'Pending' && currentUser?.role !== 'doctor' && (
                          <>
                            <button
                              type="button"
                              onClick={() => handlePayInvoice(inv, 'Card')}
                              className="text-[#134E4A] font-medium hover:underline"
                            >
                              Pay Card
                            </button>
                            <button
                              type="button"
                              onClick={() => handlePayInvoice(inv, 'Cash')}
                              className="text-[#134E4A] font-medium hover:underline"
                            >
                              Pay Cash
                            </button>
                          </>
                        )}
                        {inv.status === 'Paid' && currentUser?.role === 'admin' && (
                          <button
                            type="button"
                            onClick={() => handlePayInvoice(inv, 'Card', true)}
                            className="text-red-700 hover:underline"
                          >
                            Refund
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => setPrintInvoice(inv)}
                          className="inline-flex items-center gap-1 text-[#5A6562] hover:text-[#1C2423]"
                        >
                          <Printer className="h-3.5 w-3.5" /> PDF
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* REPORTS TAB */}
        {tab === 'reports' && overview && (
          <div className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <h1 className="font-serif text-3xl text-[#1C2423]">Monthly Performance Reports</h1>
              <button
                type="button"
                onClick={handleExportExcel}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#134E4A] px-4 py-2 text-xs font-medium text-white"
              >
                <Download className="h-3.5 w-3.5" /> Download Workbook (.xlsx)
              </button>
            </div>
            <div className="grid gap-6 lg:grid-cols-2">
              <div className="rounded-xl border border-[#E4E2DA] bg-white p-6">
                <h2 className="font-serif text-lg text-[#1C2423] mb-4">Monthly Revenue ($)</h2>
                <div className="h-[260px]">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={overview.monthlySeries}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#E4E2DA" vertical={false} />
                      <XAxis dataKey="month" tick={{ fontSize: 12, fill: '#5A6562' }} />
                      <YAxis tick={{ fontSize: 12, fill: '#5A6562' }} />
                      <Tooltip />
                      <Line type="monotone" dataKey="revenue" stroke="#134E4A" strokeWidth={2.5} />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              </div>
              <div className="rounded-xl border border-[#E4E2DA] bg-white p-6">
                <h2 className="font-serif text-lg text-[#1C2423] mb-4">Visits vs. Cancellations</h2>
                <div className="h-[260px]">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={overview.monthlySeries}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#E4E2DA" vertical={false} />
                      <XAxis dataKey="month" tick={{ fontSize: 12, fill: '#5A6562' }} />
                      <YAxis tick={{ fontSize: 12, fill: '#5A6562' }} />
                      <Tooltip />
                      <Bar dataKey="visits" fill="#134E4A" radius={[4, 4, 0, 0]} />
                      <Bar dataKey="cancelled" fill="#B91C1C" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* STAFF RBAC TAB */}
        {tab === 'staff' && currentUser?.role === 'admin' && (
          <div className="space-y-6 max-w-4xl">
            <h1 className="font-serif text-3xl text-[#1C2423]">Staff Accounts &amp; Roles</h1>
            <form
              onSubmit={handleAddStaff}
              className="rounded-xl border border-[#E4E2DA] bg-white p-6 grid sm:grid-cols-2 lg:grid-cols-5 gap-3 items-end"
            >
              <label className="block space-y-1">
                <span className="text-xs font-medium">Name</span>
                <input
                  required
                  value={newStaffName}
                  onChange={(e) => setNewStaffName(e.target.value)}
                  className="w-full rounded-lg border border-[#E4E2DA] px-3 py-2 text-xs"
                />
              </label>
              <label className="block space-y-1">
                <span className="text-xs font-medium">Email</span>
                <input
                  required
                  type="email"
                  value={newStaffEmail}
                  onChange={(e) => setNewStaffEmail(e.target.value)}
                  className="w-full rounded-lg border border-[#E4E2DA] px-3 py-2 text-xs"
                />
              </label>
              <label className="block space-y-1">
                <span className="text-xs font-medium">Password (8+)</span>
                <input
                  required
                  minLength={8}
                  type="password"
                  value={newStaffPassword}
                  onChange={(e) => setNewStaffPassword(e.target.value)}
                  className="w-full rounded-lg border border-[#E4E2DA] px-3 py-2 text-xs"
                />
              </label>
              <label className="block space-y-1">
                <span className="text-xs font-medium">Role</span>
                <select
                  value={newStaffRole}
                  onChange={(e) => setNewStaffRole(e.target.value as StaffRole)}
                  className="w-full rounded-lg border border-[#E4E2DA] bg-white px-3 py-2 text-xs"
                >
                  <option value="doctor">Doctor</option>
                  <option value="receptionist">Receptionist</option>
                  <option value="admin">Admin</option>
                </select>
              </label>
              <button
                type="submit"
                className="rounded-lg bg-[#134E4A] px-4 py-2 text-xs font-medium text-white"
              >
                Add Staff
              </button>
              {newStaffRole === 'doctor' && (
                <label className="block space-y-1 sm:col-span-2">
                  <span className="text-xs font-medium">Linked Physician Profile</span>
                  <select
                    value={newStaffDoctorId}
                    onChange={(e) => setNewStaffDoctorId(e.target.value)}
                    className="w-full rounded-lg border border-[#E4E2DA] bg-white px-3 py-2 text-xs"
                  >
                    {doctors.map((d) => (
                      <option key={d.id} value={d.id}>{d.name}</option>
                    ))}
                  </select>
                </label>
              )}
            </form>

            <div className="divide-y divide-[#E4E2DA] rounded-xl border border-[#E4E2DA] bg-white">
              {staffList.map((s) => (
                <div key={s.id} className="p-4 flex items-center justify-between text-sm">
                  <div>
                    <p className="font-semibold text-[#1C2423]">{s.name}</p>
                    <p className="text-xs text-[#5A6562]">{s.email}</p>
                  </div>
                  <span className="text-xs font-medium capitalize text-[#134E4A]">{s.role}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {loadingData && !overview && (
          <p className="text-sm text-[#5A6562] py-12 text-center">Loading clinic workspace...</p>
        )}
      </main>
    </div>
  );
}
