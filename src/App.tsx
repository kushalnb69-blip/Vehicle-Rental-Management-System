import React, { useEffect, useMemo, useState } from 'react';
import {
  Car,
  ArrowRight,
  Search,
  Fuel,
  Settings2,
  Users,
  ShieldCheck,
  CalendarDays,
  FolderCode,
  Menu,
  X,
} from 'lucide-react';
import {
  AvailabilityStatus,
  BookingRecord,
  BookingStatus,
  CustomerUser,
  HERO_IMAGE,
  INITIAL_BOOKINGS,
  INITIAL_CUSTOMERS,
  INITIAL_PAYMENTS,
  INITIAL_VEHICLES,
  JAVA_PROJECT_MAP,
  PaymentMethod,
  PaymentRecord,
  PaymentStatus,
  Vehicle,
  daysBetween,
  formatINR,
  hasOverlap,
  sha256Hex,
} from './data/rideNestData';
import { AdminConsole } from './components/AdminConsole';

type PageRoute =
  | 'home'
  | 'vehicles'
  | 'details'
  | 'booking'
  | 'my-bookings'
  | 'profile'
  | 'login'
  | 'register'
  | 'admin-login'
  | 'admin-dashboard'
  | 'java-project';

const STORAGE_KEY = 'ridenest_preview_state_v1';

interface StoredState {
  vehicles: Vehicle[];
  customers: CustomerUser[];
  bookings: BookingRecord[];
  payments: PaymentRecord[];
  adminHash: string | null;
}

function loadState(): StoredState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      return JSON.parse(raw) as StoredState;
    }
  } catch {
    // Fallback to clean seed state
  }
  return {
    vehicles: INITIAL_VEHICLES,
    customers: INITIAL_CUSTOMERS,
    bookings: INITIAL_BOOKINGS,
    payments: INITIAL_PAYMENTS,
    adminHash: null,
  };
}

function VehiclePhoto({ src, alt, className }: { src: string; alt: string; className?: string }) {
  const [failed, setFailed] = useState(false);
  if (failed) {
    return (
      <div
        className={`flex flex-col items-center justify-center bg-gradient-to-br from-slate-100 to-slate-200 text-slate-600 p-6 ${className || ''}`}
      >
        <Car className="w-10 h-10 mb-2 text-slate-400" />
        <span className="text-sm font-semibold text-center">{alt}</span>
      </div>
    );
  }
  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
}

const STATUS_STYLE: Record<string, string> = {
  AVAILABLE: 'text-emerald-700',
  CONFIRMED: 'text-emerald-700',
  PAID: 'text-emerald-700',
  PENDING: 'text-amber-700',
  MAINTENANCE: 'text-slate-600',
  COMPLETED: 'text-slate-700',
  REFUNDED: 'text-slate-600',
  UNAVAILABLE: 'text-rose-700',
  REJECTED: 'text-rose-700',
  CANCELLED: 'text-rose-700',
  FAILED: 'text-rose-700',
};

export default function App() {
  const [state, setState] = useState<StoredState>(loadState);
  const [route, setRoute] = useState<PageRoute>('home');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Active session held safely in React memory
  const [currentUserId, setCurrentUserId] = useState<number | null>(null);
  const [isAdminAuthed, setIsAdminAuthed] = useState(false);

  // Navigation context
  const [selectedVehicleId, setSelectedVehicleId] = useState<number>(1);
  const [heroLoc, setHeroLoc] = useState('');
  const [heroPickup, setHeroPickup] = useState('2026-12-27');
  const [heroReturn, setHeroReturn] = useState('2026-12-30');

  // Filter state
  const [searchQuery, setSearchQuery] = useState('');
  const [catFilter, setCatFilter] = useState('ALL');
  const [fuelFilter, setFuelFilter] = useState('ALL');
  const [transFilter, setTransFilter] = useState('ALL');
  const [maxPrice, setMaxPrice] = useState('');
  const [sortOrder, setSortOrder] = useState('');

  // Form feedback
  const [notice, setNotice] = useState<{ text: string; ok: boolean } | null>(null);

  // Auth forms
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [regForm, setRegForm] = useState({
    fullName: '',
    email: '',
    phone: '',
    password: '',
    confirmPassword: '',
  });
  const [adminUser, setAdminUser] = useState('admin@ridenest.in');
  const [adminPass, setAdminPass] = useState('');
  const [adminConfirmPass, setAdminConfirmPass] = useState('');

  // Booking form
  const [bookingVehicleId, setBookingVehicleId] = useState<number>(1);
  const [bookingPickup, setBookingPickup] = useState('2026-12-27');
  const [bookingReturn, setBookingReturn] = useState('2026-12-30');
  const [bookingLocation, setBookingLocation] = useState('Indiranagar Hub, Bengaluru');
  const [bookingPayment, setBookingPayment] = useState<PaymentMethod>('Pay on Pickup');

  // Profile form
  const currentUser = useMemo(
    () => state.customers.find((c) => c.userId === currentUserId) || null,
    [state.customers, currentUserId]
  );
  const [profName, setProfName] = useState('');
  const [profPhone, setProfPhone] = useState('');
  const [pwdCurrent, setPwdCurrent] = useState('');
  const [pwdNew, setPwdNew] = useState('');
  const [pwdConfirm, setPwdConfirm] = useState('');

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  }, [state]);

  useEffect(() => {
    if (currentUser) {
      setProfName(currentUser.fullName);
      setProfPhone(currentUser.phone);
    }
  }, [currentUser]);

  const navigate = (next: PageRoute) => {
    setNotice(null);
    setMobileMenuOpen(false);
    setRoute(next);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const filteredVehicles = useMemo(() => {
    const list = state.vehicles.filter((v) => {
      if (
        searchQuery.trim() &&
        !v.vehicleName.toLowerCase().includes(searchQuery.toLowerCase()) &&
        !v.brand.toLowerCase().includes(searchQuery.toLowerCase())
      ) {
        return false;
      }
      if (catFilter !== 'ALL' && v.category !== catFilter) return false;
      if (fuelFilter !== 'ALL' && v.fuelType !== fuelFilter) return false;
      if (transFilter !== 'ALL' && v.transmission !== transFilter) return false;
      if (maxPrice && Number(maxPrice) > 0 && v.pricePerDay > Number(maxPrice)) return false;
      return true;
    });
    if (sortOrder === 'price_asc') return [...list].sort((a, b) => a.pricePerDay - b.pricePerDay);
    if (sortOrder === 'price_desc') return [...list].sort((a, b) => b.pricePerDay - a.pricePerDay);
    if (sortOrder === 'name_asc')
      return [...list].sort((a, b) => a.vehicleName.localeCompare(b.vehicleName));
    return list;
  }, [state.vehicles, searchQuery, catFilter, fuelFilter, transFilter, maxPrice, sortOrder]);

  const selectedVehicle =
    state.vehicles.find((v) => v.vehicleId === selectedVehicleId) || state.vehicles[0];
  const bookingVehicle =
    state.vehicles.find((v) => v.vehicleId === bookingVehicleId) || state.vehicles[0];
  const rentalDays = daysBetween(bookingPickup, bookingReturn);
  const estimatedTotal = bookingVehicle ? rentalDays * bookingVehicle.pricePerDay : 0;

  const myBookings = useMemo(
    () => state.bookings.filter((b) => b.userId === currentUserId),
    [state.bookings, currentUserId]
  );

  // Handlers
  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    if (regForm.fullName.trim().length < 2) {
      setNotice({ text: 'Please enter your full name.', ok: false });
      return;
    }
    if (!regForm.email.includes('@')) {
      setNotice({ text: 'Please enter a valid email address.', ok: false });
      return;
    }
    if (regForm.phone.trim().length < 8) {
      setNotice({ text: 'Please enter a valid phone number.', ok: false });
      return;
    }
    if (regForm.password.length < 8) {
      setNotice({ text: 'Password must be at least 8 characters.', ok: false });
      return;
    }
    if (regForm.password !== regForm.confirmPassword) {
      setNotice({ text: 'Passwords do not match.', ok: false });
      return;
    }
    const emailLower = regForm.email.trim().toLowerCase();
    if (state.customers.some((c) => c.email.toLowerCase() === emailLower)) {
      setNotice({ text: 'An account with this email already exists.', ok: false });
      return;
    }
    const hash = await sha256Hex(regForm.password);
    const nextId = Math.max(100, ...state.customers.map((c) => c.userId)) + 1;
    const newUser: CustomerUser = {
      userId: nextId,
      fullName: regForm.fullName.trim(),
      email: emailLower,
      phone: regForm.phone.trim(),
      passwordHash: hash,
      createdAt: new Date().toISOString().slice(0, 10),
    };
    setState((prev) => ({ ...prev, customers: [newUser, ...prev.customers] }));
    setCurrentUserId(nextId);
    setRegForm({ fullName: '', email: '', phone: '', password: '', confirmPassword: '' });
    navigate('vehicles');
    setNotice({ text: `Welcome to RideNest, ${newUser.fullName}. Your account is ready.`, ok: true });
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    const emailLower = loginEmail.trim().toLowerCase();
    const user = state.customers.find((c) => c.email.toLowerCase() === emailLower);
    const hash = await sha256Hex(loginPassword);
    if (!user || !user.passwordHash || user.passwordHash !== hash) {
      setNotice({
        text: 'Invalid email or password. Register a new account to test customer sign-in.',
        ok: false,
      });
      return;
    }
    setCurrentUserId(user.userId);
    setLoginPassword('');
    navigate('vehicles');
  };

  const handleAdminAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    if (adminPass.length < 8) {
      setNotice({ text: 'Admin password must be at least 8 characters.', ok: false });
      return;
    }
    const hash = await sha256Hex(adminPass);
    if (!state.adminHash) {
      if (adminPass !== adminConfirmPass) {
        setNotice({ text: 'Passwords do not match.', ok: false });
        return;
      }
      setState((prev) => ({ ...prev, adminHash: hash }));
      setIsAdminAuthed(true);
      setAdminPass('');
      setAdminConfirmPass('');
      navigate('admin-dashboard');
      return;
    }
    if (hash !== state.adminHash) {
      setNotice({ text: 'Incorrect administrator password.', ok: false });
      return;
    }
    setIsAdminAuthed(true);
    setAdminPass('');
    navigate('admin-dashboard');
  };

  const handleConfirmBooking = (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser) {
      setNotice({ text: 'Please sign in or register first to confirm a booking.', ok: false });
      return;
    }
    if (!bookingVehicle) return;
    if (bookingVehicle.availabilityStatus !== 'AVAILABLE') {
      setNotice({ text: 'This vehicle is currently unavailable for new bookings.', ok: false });
      return;
    }
    const days = daysBetween(bookingPickup, bookingReturn);
    if (days < 1) {
      setNotice({ text: 'Return date must be at least 1 day after pickup date.', ok: false });
      return;
    }
    if (bookingLocation.trim().length < 3) {
      setNotice({ text: 'Please enter a pickup location.', ok: false });
      return;
    }
    if (hasOverlap(state.bookings, bookingVehicle.vehicleId, bookingPickup, bookingReturn)) {
      setNotice({
        text: 'This vehicle is already booked during those dates. Choose a different range or vehicle.',
        ok: false,
      });
      return;
    }
    const serverTotal = bookingVehicle.pricePerDay * days;
    const nextBookingId = Math.max(5000, ...state.bookings.map((b) => b.bookingId)) + 1;
    const nextPaymentId = Math.max(9000, ...state.payments.map((p) => p.paymentId)) + 1;
    const payStatus: PaymentStatus =
      bookingPayment === 'Demo Online Payment' ? 'PAID' : 'PENDING';
    const today = new Date().toISOString().slice(0, 10);

    const newBooking: BookingRecord = {
      bookingId: nextBookingId,
      userId: currentUser.userId,
      customerName: currentUser.fullName,
      customerEmail: currentUser.email,
      vehicleId: bookingVehicle.vehicleId,
      vehicleName: bookingVehicle.vehicleName,
      brand: bookingVehicle.brand,
      pickupDate: bookingPickup,
      returnDate: bookingReturn,
      pickupLocation: bookingLocation.trim(),
      totalAmount: serverTotal,
      bookingStatus: 'PENDING',
      paymentMethod: bookingPayment,
      paymentStatus: payStatus,
      bookingDate: today,
    };
    const newPayment: PaymentRecord = {
      paymentId: nextPaymentId,
      bookingId: nextBookingId,
      customerName: currentUser.fullName,
      vehicleName: bookingVehicle.vehicleName,
      amount: serverTotal,
      paymentMethod: bookingPayment,
      paymentStatus: payStatus,
      paymentDate: today,
    };
    setState((prev) => ({
      ...prev,
      bookings: [newBooking, ...prev.bookings],
      payments: [newPayment, ...prev.payments],
    }));
    navigate('my-bookings');
    setNotice({
      text: `Booking #${nextBookingId} confirmed for ${bookingVehicle.vehicleName} (${formatINR(serverTotal)}).`,
      ok: true,
    });
  };

  const handleCancelMyBooking = (bookingId: number) => {
    setState((prev) => ({
      ...prev,
      bookings: prev.bookings.map((b) =>
        b.bookingId === bookingId && b.userId === currentUserId
          ? { ...b, bookingStatus: 'CANCELLED' }
          : b
      ),
    }));
    setNotice({ text: `Booking #${bookingId} cancelled.`, ok: true });
  };

  const handleProfileSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser) return;
    if (profName.trim().length < 2 || profPhone.trim().length < 8) {
      setNotice({ text: 'Enter a valid name and phone number.', ok: false });
      return;
    }
    setState((prev) => ({
      ...prev,
      customers: prev.customers.map((c) =>
        c.userId === currentUser.userId
          ? { ...c, fullName: profName.trim(), phone: profPhone.trim() }
          : c
      ),
    }));
    setNotice({ text: 'Profile updated.', ok: true });
  };

  const handlePasswordChange = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser) return;
    if (pwdNew.length < 8 || pwdNew !== pwdConfirm) {
      setNotice({ text: 'New password must be at least 8 characters and match confirmation.', ok: false });
      return;
    }
    const currHash = await sha256Hex(pwdCurrent);
    if (currHash !== currentUser.passwordHash) {
      setNotice({ text: 'Current password is incorrect.', ok: false });
      return;
    }
    const newHash = await sha256Hex(pwdNew);
    setState((prev) => ({
      ...prev,
      customers: prev.customers.map((c) =>
        c.userId === currentUser.userId ? { ...c, passwordHash: newHash } : c
      ),
    }));
    setPwdCurrent('');
    setPwdNew('');
    setPwdConfirm('');
    setNotice({ text: 'Password updated successfully.', ok: true });
  };

  const renderVehicleCard = (v: Vehicle) => (
    <article
      key={v.vehicleId}
      className="bg-white border border-slate-200 rounded-xl overflow-hidden flex flex-col transition-transform duration-150 hover:-translate-y-0.5 hover:shadow-md"
    >
      <div className="aspect-[4/3] bg-slate-100 overflow-hidden">
        <VehiclePhoto
          src={v.imageUrl}
          alt={v.vehicleName}
          className="w-full h-full object-cover transition-transform duration-300 hover:scale-[1.03]"
        />
      </div>
      <div className="p-5 flex flex-col flex-1">
        <div className="text-xs text-slate-500 mb-1.5 flex items-center gap-1.5">
          <span>{v.brand}</span>
          <span aria-hidden="true">·</span>
          <span>{v.category}</span>
          <span aria-hidden="true">·</span>
          <span className={`font-semibold ${STATUS_STYLE[v.availabilityStatus]}`}>
            {v.availabilityStatus}
          </span>
        </div>
        <h3 className="text-lg font-bold text-slate-900 mb-1">{v.vehicleName}</h3>
        <div className="text-sm text-slate-600 mb-4 flex items-center gap-2">
          <span>{v.fuelType}</span>
          <span aria-hidden="true">·</span>
          <span>{v.transmission}</span>
          <span aria-hidden="true">·</span>
          <span>{v.seatingCapacity} seats</span>
        </div>
        <div className="mt-auto pt-4 border-t border-slate-200 flex items-center justify-between gap-3">
          <div className="font-mono text-lg font-bold text-slate-900 tabular-nums">
            {formatINR(v.pricePerDay)}
            <span className="font-sans text-xs font-medium text-slate-500"> / day</span>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setSelectedVehicleId(v.vehicleId);
                navigate('details');
              }}
              className="px-3 py-1.5 text-xs font-semibold text-slate-900 bg-white border border-slate-300 rounded-md hover:border-slate-900 whitespace-nowrap cursor-pointer"
            >
              Details
            </button>
            {v.availabilityStatus === 'AVAILABLE' && (
              <button
                type="button"
                onClick={() => {
                  setBookingVehicleId(v.vehicleId);
                  navigate('booking');
                }}
                className="px-3 py-1.5 text-xs font-semibold text-white bg-orange-600 hover:bg-orange-700 rounded-md whitespace-nowrap cursor-pointer"
              >
                Book
              </button>
            )}
          </div>
        </div>
      </div>
    </article>
  );

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      {/* Top Bar Contract: 3 exact zones */}
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur border-b border-slate-200">
        <div className="max-w-[1200px] mx-auto px-6 h-[68px] flex items-center justify-between gap-8">
          <button
            type="button"
            onClick={() => navigate('home')}
            className="text-xl font-extrabold tracking-tight text-slate-900 whitespace-nowrap shrink-0 cursor-pointer"
            style={{ fontFamily: 'var(--font-display)' }}
          >
            Ride<span className="text-orange-600">Nest</span>
          </button>

          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-600">
            {(
              [
                ['home', 'Home'],
                ['vehicles', 'Vehicles'],
                ['booking', 'Book Now'],
                ['my-bookings', 'My Bookings'],
              ] as Array<[PageRoute, string]>
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                onClick={() => navigate(id)}
                className={`whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors cursor-pointer ${
                  route === id
                    ? 'text-slate-900 border-orange-600'
                    : 'border-transparent hover:text-slate-900'
                }`}
              >
                {label}
              </button>
            ))}
          </nav>

          <div className="flex items-center gap-3 shrink-0">
            {currentUser ? (
              <button
                type="button"
                onClick={() => navigate('profile')}
                className="px-4 py-2 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-md whitespace-nowrap shrink-0 cursor-pointer"
              >
                {currentUser.fullName.split(' ')[0]}
              </button>
            ) : isAdminAuthed ? (
              <button
                type="button"
                onClick={() => navigate('admin-dashboard')}
                className="px-4 py-2 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-md whitespace-nowrap shrink-0 cursor-pointer"
              >
                Admin Console
              </button>
            ) : (
              <button
                type="button"
                onClick={() => navigate('login')}
                className="px-4 py-2 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-md whitespace-nowrap shrink-0 cursor-pointer"
              >
                Sign In
              </button>
            )}
            <button
              type="button"
              aria-label="Toggle navigation menu"
              onClick={() => setMobileMenuOpen((v) => !v)}
              className="md:hidden p-2 text-slate-700 border border-slate-200 rounded-md cursor-pointer"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>
        {mobileMenuOpen && (
          <div className="md:hidden bg-white border-t border-slate-200 px-6 py-3 flex flex-col gap-2 text-sm font-medium">
            <button type="button" onClick={() => navigate('home')} className="text-left py-2">Home</button>
            <button type="button" onClick={() => navigate('vehicles')} className="text-left py-2">Vehicles</button>
            <button type="button" onClick={() => navigate('booking')} className="text-left py-2">Book Now</button>
            <button type="button" onClick={() => navigate('my-bookings')} className="text-left py-2">My Bookings</button>
            <button type="button" onClick={() => navigate('java-project')} className="text-left py-2">Java Source</button>
          </div>
        )}
      </header>

      <main className="flex-1">
        {notice && route !== 'admin-dashboard' && (
          <div className="max-w-[1200px] mx-auto px-6 pt-6">
            <div
              className={`px-4 py-3 rounded-md text-sm border flex items-center justify-between ${
                notice.ok
                  ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                  : 'bg-rose-50 text-rose-800 border-rose-200'
              }`}
            >
              <span>{notice.text}</span>
              <button
                type="button"
                onClick={() => setNotice(null)}
                className="text-xs font-semibold ml-4 cursor-pointer"
              >
                Dismiss
              </button>
            </div>
          </div>
        )}

        {/* HOME PAGE */}
        {route === 'home' && (
          <>
            <section className="relative bg-slate-900 text-white overflow-hidden">
              <VehiclePhoto
                src={HERO_IMAGE}
                alt="Modern SUV driving along a scenic coastal highway at sunset"
                className="absolute inset-0 w-full h-full object-cover opacity-50"
              />
              <div className="absolute inset-0 bg-gradient-to-r from-slate-950/95 via-slate-900/75 to-slate-900/35" />

              <div className="relative max-w-[1200px] mx-auto px-6 py-16 lg:py-24">
                <div className="max-w-2xl">
                  <p className="text-sm font-semibold text-orange-300 mb-3">
                    Cars, SUVs, Scooters &amp; Touring Motorcycles
                  </p>
                  <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight leading-[1.08] mb-5">
                    Find Your Perfect Ride
                  </h1>
                  <p className="text-base sm:text-lg text-slate-200 leading-relaxed max-w-xl mb-8">
                    Browse well-maintained rentals with live date-overlap checks, clear per-day
                    pricing, and a complete Java Servlet, JDBC, and MySQL codebase ready inside
                    this project.
                  </p>
                  <div className="flex flex-wrap gap-3">
                    <button
                      type="button"
                      onClick={() => navigate('vehicles')}
                      className="inline-flex items-center gap-2 px-6 py-3 bg-orange-600 hover:bg-orange-700 text-white text-sm font-semibold rounded-md transition-colors cursor-pointer"
                    >
                      <span>Browse Vehicles</span>
                      <ArrowRight className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => navigate('java-project')}
                      className="inline-flex items-center gap-2 px-5 py-3 bg-white/10 hover:bg-white/20 text-white border border-white/25 text-sm font-semibold rounded-md transition-colors cursor-pointer"
                    >
                      <FolderCode className="w-4 h-4" />
                      <span>Inspect Java Files</span>
                    </button>
                  </div>
                </div>

                {/* Quick search strip */}
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (heroLoc) setBookingLocation(heroLoc);
                    if (heroPickup) setBookingPickup(heroPickup);
                    if (heroReturn) setBookingReturn(heroReturn);
                    navigate('vehicles');
                  }}
                  className="mt-10 bg-white text-slate-900 rounded-xl p-5 grid grid-cols-1 md:grid-cols-[1.4fr_1fr_1fr_auto] gap-4 items-end shadow-xl"
                >
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                      Pickup Location
                    </label>
                    <input
                      value={heroLoc}
                      onChange={(e) => setHeroLoc(e.target.value)}
                      placeholder="Bengaluru, Mysuru, Airport..."
                      className="w-full px-3 py-2.5 border border-slate-300 rounded-md text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                      Start Date
                    </label>
                    <input
                      type="date"
                      value={heroPickup}
                      onChange={(e) => setHeroPickup(e.target.value)}
                      className="w-full px-3 py-2.5 border border-slate-300 rounded-md text-sm font-mono"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                      Return Date
                    </label>
                    <input
                      type="date"
                      value={heroReturn}
                      onChange={(e) => setHeroReturn(e.target.value)}
                      className="w-full px-3 py-2.5 border border-slate-300 rounded-md text-sm font-mono"
                    />
                  </div>
                  <button
                    type="submit"
                    className="px-6 py-2.5 bg-slate-900 hover:bg-slate-800 text-white text-sm font-semibold rounded-md whitespace-nowrap cursor-pointer"
                  >
                    Check Fleet
                  </button>
                </form>
              </div>
            </section>

            {/* Featured Fleet */}
            <section className="max-w-[1200px] mx-auto px-6 py-16">
              <div className="flex flex-wrap items-end justify-between gap-4 mb-8">
                <div>
                  <h2 className="text-3xl font-bold text-slate-900">Featured Fleet</h2>
                  <p className="text-slate-600 mt-1">
                    Popular city cars, adventure SUVs, and touring bikes ready to reserve.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => navigate('vehicles')}
                  className="px-4 py-2 text-sm font-semibold text-slate-900 border border-slate-300 hover:border-slate-900 rounded-md cursor-pointer"
                >
                  View All {state.vehicles.length} Vehicles
                </button>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {state.vehicles.slice(0, 3).map(renderVehicleCard)}
              </div>
            </section>

            {/* Categories */}
            <section className="bg-white border-y border-slate-200 py-16">
              <div className="max-w-[1200px] mx-auto px-6">
                <h2 className="text-3xl font-bold text-slate-900 mb-2">Popular Categories</h2>
                <p className="text-slate-600 mb-8">Pick a body style built for your route.</p>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
                  {[
                    { idx: '01', cat: 'SUV', title: 'SUVs & 4x4s', desc: 'Creta, Nexon, and Thar for highway trips and hills.' },
                    { idx: '02', cat: 'Hatchback', title: 'Hatchbacks', desc: 'Economical city cars designed for easy parking.' },
                    { idx: '03', cat: 'Cruiser Bike', title: 'Cruiser Bikes', desc: 'Classic 350 torque built for relaxed touring.' },
                    { idx: '04', cat: 'Scooter', title: 'City Scooters', desc: 'Lightweight automatics for quick campus hops.' },
                  ].map((item) => (
                    <button
                      key={item.cat}
                      type="button"
                      onClick={() => {
                        setCatFilter(item.cat);
                        navigate('vehicles');
                      }}
                      className="text-left bg-slate-50 border border-slate-200 hover:border-orange-500 rounded-xl p-6 transition-colors cursor-pointer"
                    >
                      <div className="font-mono text-xs font-semibold text-orange-600 mb-2">
                        {item.idx}
                      </div>
                      <h3 className="text-lg font-bold text-slate-900 mb-1.5">{item.title}</h3>
                      <p className="text-sm text-slate-600">{item.desc}</p>
                    </button>
                  ))}
                </div>
              </div>
            </section>

            {/* Why Choose RideNest */}
            <section className="max-w-[1200px] mx-auto px-6 py-16">
              <h2 className="text-3xl font-bold text-slate-900 mb-2">Why Choose RideNest</h2>
              <p className="text-slate-600 mb-8">
                Built around transparent pricing, strict date-overlap logic, and secure Java authentication.
              </p>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="bg-white border border-slate-200 rounded-xl p-6">
                  <CalendarDays className="w-6 h-6 text-orange-600 mb-3" />
                  <h3 className="text-lg font-bold text-slate-900 mb-2">No Double Bookings</h3>
                  <p className="text-sm text-slate-600 leading-relaxed">
                    Reservations validate overlapping date ranges inside a MySQL transaction with
                    row-level locking (<span className="font-mono text-xs">FOR UPDATE</span>).
                  </p>
                </div>
                <div className="bg-white border border-slate-200 rounded-xl p-6">
                  <ShieldCheck className="w-6 h-6 text-orange-600 mb-3" />
                  <h3 className="text-lg font-bold text-slate-900 mb-2">BCrypt &amp; Server Pricing</h3>
                  <p className="text-sm text-slate-600 leading-relaxed">
                    Passwords use salted BCrypt hashing, and daily rental totals are always
                    recalculated server-side in <span className="font-mono text-xs">BookingDAO</span>.
                  </p>
                </div>
                <div className="bg-white border border-slate-200 rounded-xl p-6">
                  <Settings2 className="w-6 h-6 text-orange-600 mb-3" />
                  <h3 className="text-lg font-bold text-slate-900 mb-2">Complete Admin Console</h3>
                  <p className="text-sm text-slate-600 leading-relaxed">
                    Manage fleet inventory, approve or reject bookings, review customers, and update
                    payment status from one console.
                  </p>
                </div>
              </div>
            </section>

            {/* Testimonials */}
            <section className="bg-white border-t border-slate-200 py-16">
              <div className="max-w-[1200px] mx-auto px-6">
                <h2 className="text-3xl font-bold text-slate-900 mb-8">Customer Testimonials</h2>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  {[
                    {
                      quote:
                        'Booked the Hyundai Creta for a 3-day Coorg drive. Pickup took ten minutes and pricing matched the screen to the rupee.',
                      name: 'Ananya Kulkarni',
                      role: 'Software Engineer · Bengaluru',
                    },
                    {
                      quote:
                        'Renting the Classic 350 for Sunday rides is effortless. Clear daily rates without surprise desk fees.',
                      name: 'Rohan Deshmukh',
                      role: 'Final-Year CSE Student · Mysuru',
                    },
                    {
                      quote:
                        'The Swift was spotless and fuel-efficient for a weekend family trip. Tracking approval online saved phone calls.',
                      name: 'Meera Nair',
                      role: 'Architect · Mangaluru',
                    },
                  ].map((t) => (
                    <div key={t.name} className="bg-slate-50 border border-slate-200 rounded-xl p-6">
                      <p className="text-sm text-slate-700 leading-relaxed mb-4">"{t.quote}"</p>
                      <div className="font-semibold text-slate-900 text-sm">{t.name}</div>
                      <div className="text-xs text-slate-500">{t.role}</div>
                    </div>
                  ))}
                </div>
              </div>
            </section>
          </>
        )}

        {/* VEHICLES LISTING */}
        {route === 'vehicles' && (
          <section className="max-w-[1200px] mx-auto px-6 py-12">
            <div className="mb-8">
              <h1 className="text-3xl font-bold text-slate-900">Available Vehicles</h1>
              <p className="text-slate-600 mt-1">
                Filter by category, fuel, transmission, or daily budget.
              </p>
            </div>

            <div className="bg-white border border-slate-200 rounded-xl p-5 mb-8 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-4 items-end">
              <div className="lg:col-span-2">
                <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                  Search Name or Brand
                </label>
                <div className="relative">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                  <input
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Creta, Swift, Bike..."
                    className="w-full pl-9 pr-3 py-2 border border-slate-300 rounded-md text-sm"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1.5">Category</label>
                <select
                  value={catFilter}
                  onChange={(e) => setCatFilter(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-md text-sm bg-white"
                >
                  <option value="ALL">All Categories</option>
                  <option value="SUV">SUV</option>
                  <option value="Hatchback">Hatchback</option>
                  <option value="Sedan">Sedan</option>
                  <option value="Scooter">Scooter</option>
                  <option value="Cruiser Bike">Cruiser Bike</option>
                  <option value="Sports Bike">Sports Bike</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1.5">Fuel</label>
                <select
                  value={fuelFilter}
                  onChange={(e) => setFuelFilter(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-md text-sm bg-white"
                >
                  <option value="ALL">All Fuels</option>
                  <option value="Petrol">Petrol</option>
                  <option value="Diesel">Diesel</option>
                  <option value="Electric">Electric</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                  Max ₹ / Day
                </label>
                <input
                  type="number"
                  min="0"
                  value={maxPrice}
                  onChange={(e) => setMaxPrice(e.target.value)}
                  placeholder="Any budget"
                  className="w-full px-3 py-2 border border-slate-300 rounded-md text-sm font-mono"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1.5">Sort By</label>
                <select
                  value={sortOrder}
                  onChange={(e) => setSortOrder(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-md text-sm bg-white"
                >
                  <option value="">Default</option>
                  <option value="price_asc">Price: Low to High</option>
                  <option value="price_desc">Price: High to Low</option>
                  <option value="name_asc">Name: A to Z</option>
                </select>
              </div>
              <div className="sm:col-span-2 lg:col-span-6 flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-100">
                <div className="flex items-center gap-2 text-xs text-slate-600">
                  <span>Transmission:</span>
                  {['ALL', 'Manual', 'Automatic'].map((opt) => (
                    <button
                      key={opt}
                      type="button"
                      onClick={() => setTransFilter(opt)}
                      className={`px-3 py-1 rounded-md font-medium cursor-pointer ${
                        transFilter === opt
                          ? 'bg-slate-900 text-white'
                          : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                      }`}
                    >
                      {opt === 'ALL' ? 'All' : opt}
                    </button>
                  ))}
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery('');
                    setCatFilter('ALL');
                    setFuelFilter('ALL');
                    setTransFilter('ALL');
                    setMaxPrice('');
                    setSortOrder('');
                  }}
                  className="text-xs font-semibold text-orange-600 hover:text-orange-700 cursor-pointer"
                >
                  Reset Filters
                </button>
              </div>
            </div>

            {filteredVehicles.length === 0 ? (
              <div className="bg-white border border-slate-200 rounded-xl p-12 text-center text-slate-600">
                No vehicles match your current filters.
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {filteredVehicles.map(renderVehicleCard)}
              </div>
            )}
          </section>
        )}

        {/* VEHICLE DETAILS */}
        {route === 'details' && selectedVehicle && (
          <section className="max-w-[1200px] mx-auto px-6 py-12">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
              <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl overflow-hidden">
                <VehiclePhoto
                  src={selectedVehicle.imageUrl}
                  alt={selectedVehicle.vehicleName}
                  className="w-full aspect-[4/3] object-cover"
                />
              </div>
              <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-7">
                <div className="text-xs text-slate-500 mb-2">
                  {selectedVehicle.brand} · {selectedVehicle.category}
                </div>
                <h1 className="text-3xl font-bold text-slate-900 mb-2">
                  {selectedVehicle.vehicleName}
                </h1>
                <div
                  className={`text-xs font-bold mb-5 ${STATUS_STYLE[selectedVehicle.availabilityStatus]}`}
                >
                  {selectedVehicle.availabilityStatus}
                </div>
                <p className="text-sm text-slate-600 leading-relaxed mb-6">
                  {selectedVehicle.description}
                </p>

                <div className="divide-y divide-slate-200 border-y border-slate-200 mb-6 text-sm">
                  <div className="py-3 flex items-center justify-between">
                    <span className="text-slate-500 inline-flex items-center gap-2">
                      <Fuel className="w-4 h-4" /> Fuel Type
                    </span>
                    <span className="font-semibold text-slate-900">{selectedVehicle.fuelType}</span>
                  </div>
                  <div className="py-3 flex items-center justify-between">
                    <span className="text-slate-500 inline-flex items-center gap-2">
                      <Settings2 className="w-4 h-4" /> Transmission
                    </span>
                    <span className="font-semibold text-slate-900">
                      {selectedVehicle.transmission}
                    </span>
                  </div>
                  <div className="py-3 flex items-center justify-between">
                    <span className="text-slate-500 inline-flex items-center gap-2">
                      <Users className="w-4 h-4" /> Seating Capacity
                    </span>
                    <span className="font-semibold text-slate-900 font-mono tabular-nums">
                      {selectedVehicle.seatingCapacity} seats
                    </span>
                  </div>
                  <div className="py-3.5 flex items-center justify-between">
                    <span className="font-semibold text-slate-900">Daily Rental Rate</span>
                    <span className="font-mono text-xl font-bold text-slate-900 tabular-nums">
                      {formatINR(selectedVehicle.pricePerDay)} / day
                    </span>
                  </div>
                </div>

                <div className="flex flex-wrap gap-3">
                  <button
                    type="button"
                    disabled={selectedVehicle.availabilityStatus !== 'AVAILABLE'}
                    onClick={() => {
                      setBookingVehicleId(selectedVehicle.vehicleId);
                      navigate('booking');
                    }}
                    className="flex-1 px-5 py-2.5 bg-orange-600 hover:bg-orange-700 disabled:bg-slate-300 text-white text-sm font-semibold rounded-md cursor-pointer"
                  >
                    Book This Vehicle
                  </button>
                  <button
                    type="button"
                    onClick={() => navigate('vehicles')}
                    className="px-4 py-2.5 text-sm font-semibold text-slate-900 border border-slate-300 rounded-md hover:border-slate-900 cursor-pointer"
                  >
                    Back
                  </button>
                </div>
              </div>
            </div>
          </section>
        )}

        {/* BOOKING PAGE */}
        {route === 'booking' && (
          <section className="max-w-[1200px] mx-auto px-6 py-12">
            <div className="mb-8">
              <h1 className="text-3xl font-bold text-slate-900">Book a Vehicle</h1>
              <p className="text-slate-600 mt-1">
                Instant estimate shown on the right. Overlap checks and totals are enforced again on submit.
              </p>
            </div>
            {!currentUser && (
              <div className="mb-6 bg-white border border-orange-200 rounded-lg px-5 py-4 flex flex-wrap items-center justify-between gap-3">
                <p className="text-sm text-slate-700">
                  Sign in or register a customer account to submit a booking.
                </p>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => navigate('login')}
                    className="px-3 py-1.5 text-xs font-semibold border border-slate-300 rounded-md cursor-pointer"
                  >
                    Sign In
                  </button>
                  <button
                    type="button"
                    onClick={() => navigate('register')}
                    className="px-3 py-1.5 text-xs font-semibold bg-orange-600 text-white rounded-md cursor-pointer"
                  >
                    Register
                  </button>
                </div>
              </div>
            )}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
              <form
                onSubmit={handleConfirmBooking}
                className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-7 space-y-5"
              >
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                    Select Vehicle
                  </label>
                  <select
                    value={bookingVehicleId}
                    onChange={(e) => setBookingVehicleId(Number(e.target.value))}
                    className="w-full px-3 py-2.5 border border-slate-300 rounded-md text-sm bg-white"
                  >
                    {state.vehicles.map((v) => (
                      <option key={v.vehicleId} value={v.vehicleId}>
                        {v.vehicleName} — {formatINR(v.pricePerDay)}/day ({v.availabilityStatus})
                      </option>
                    ))}
                  </select>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                      Pickup Date
                    </label>
                    <input
                      type="date"
                      required
                      value={bookingPickup}
                      onChange={(e) => setBookingPickup(e.target.value)}
                      className="w-full px-3 py-2.5 border border-slate-300 rounded-md text-sm font-mono"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                      Return Date
                    </label>
                    <input
                      type="date"
                      required
                      value={bookingReturn}
                      onChange={(e) => setBookingReturn(e.target.value)}
                      className="w-full px-3 py-2.5 border border-slate-300 rounded-md text-sm font-mono"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                    Pickup Location
                  </label>
                  <input
                    required
                    value={bookingLocation}
                    onChange={(e) => setBookingLocation(e.target.value)}
                    placeholder="Indiranagar Hub, Bengaluru"
                    className="w-full px-3 py-2.5 border border-slate-300 rounded-md text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                    Payment Method (Demo)
                  </label>
                  <select
                    value={bookingPayment}
                    onChange={(e) => setBookingPayment(e.target.value as PaymentMethod)}
                    className="w-full px-3 py-2.5 border border-slate-300 rounded-md text-sm bg-white"
                  >
                    <option value="Pay on Pickup">Pay on Pickup</option>
                    <option value="Cash">Cash</option>
                    <option value="Demo Online Payment">Demo Online Payment</option>
                  </select>
                </div>
                <button
                  type="submit"
                  className="w-full py-3 bg-orange-600 hover:bg-orange-700 text-white text-sm font-semibold rounded-md cursor-pointer"
                >
                  Confirm Booking
                </button>
              </form>

              <aside className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-7">
                <h2 className="text-lg font-bold text-slate-900 mb-4">Estimated Rental Summary</h2>
                {bookingVehicle && (
                  <div className="mb-5 rounded-lg overflow-hidden border border-slate-200">
                    <VehiclePhoto
                      src={bookingVehicle.imageUrl}
                      alt={bookingVehicle.vehicleName}
                      className="w-full aspect-[16/10] object-cover"
                    />
                  </div>
                )}
                <div className="divide-y divide-slate-200 text-sm">
                  <div className="py-2.5 flex justify-between">
                    <span className="text-slate-600">Vehicle</span>
                    <span className="font-semibold text-slate-900">
                      {bookingVehicle?.vehicleName}
                    </span>
                  </div>
                  <div className="py-2.5 flex justify-between">
                    <span className="text-slate-600">Rate per day</span>
                    <span className="font-mono tabular-nums font-medium">
                      {formatINR(bookingVehicle?.pricePerDay || 0)}
                    </span>
                  </div>
                  <div className="py-2.5 flex justify-between">
                    <span className="text-slate-600">Rental duration</span>
                    <span className="font-mono tabular-nums font-medium">
                      {rentalDays} day{rentalDays === 1 ? '' : 's'}
                    </span>
                  </div>
                  <div className="py-3 flex justify-between text-base font-bold text-slate-900">
                    <span>Estimated total</span>
                    <span className="font-mono tabular-nums">{formatINR(estimatedTotal)}</span>
                  </div>
                </div>
                {bookingVehicle && rentalDays > 0 && hasOverlap(state.bookings, bookingVehicle.vehicleId, bookingPickup, bookingReturn) && (
                  <div className="mt-4 px-3 py-2.5 bg-rose-50 border border-rose-200 text-rose-800 text-xs rounded-md">
                    These dates overlap an existing booking for {bookingVehicle.vehicleName}.
                  </div>
                )}
              </aside>
            </div>
          </section>
        )}

        {/* MY BOOKINGS */}
        {route === 'my-bookings' && (
          <section className="max-w-[1200px] mx-auto px-6 py-12">
            <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
              <div>
                <h1 className="text-3xl font-bold text-slate-900">My Bookings</h1>
                <p className="text-slate-600 mt-1">
                  Review booking status, payment records, or cancel eligible trips.
                </p>
              </div>
              <button
                type="button"
                onClick={() => navigate('booking')}
                className="px-4 py-2 bg-orange-600 hover:bg-orange-700 text-white text-sm font-semibold rounded-md cursor-pointer"
              >
                New Booking
              </button>
            </div>
            {!currentUser ? (
              <div className="bg-white border border-slate-200 rounded-xl p-10 text-center">
                <p className="text-slate-600 mb-4">Sign in to view your reservation history.</p>
                <button
                  type="button"
                  onClick={() => navigate('login')}
                  className="px-5 py-2 bg-slate-900 text-white text-sm font-semibold rounded-md cursor-pointer"
                >
                  Customer Sign In
                </button>
              </div>
            ) : (
              <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead className="bg-slate-50 text-slate-600 text-xs">
                      <tr>
                        <th className="px-5 py-3 text-left font-semibold">Booking ID</th>
                        <th className="px-5 py-3 text-left font-semibold">Vehicle</th>
                        <th className="px-5 py-3 text-left font-semibold">Dates</th>
                        <th className="px-5 py-3 text-right font-semibold">Total</th>
                        <th className="px-5 py-3 text-left font-semibold">Status</th>
                        <th className="px-5 py-3 text-left font-semibold">Payment</th>
                        <th className="px-5 py-3 text-right font-semibold">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200">
                      {myBookings.length === 0 ? (
                        <tr>
                          <td colSpan={7} className="px-5 py-10 text-center text-slate-500">
                            No bookings yet. Browse vehicles to make your first reservation.
                          </td>
                        </tr>
                      ) : (
                        myBookings.map((b) => (
                          <tr key={b.bookingId} className="hover:bg-slate-50">
                            <td className="px-5 py-3 font-mono tabular-nums">#{b.bookingId}</td>
                            <td className="px-5 py-3 font-medium text-slate-900">{b.vehicleName}</td>
                            <td className="px-5 py-3 font-mono text-xs text-slate-600 whitespace-nowrap">
                              {b.pickupDate} → {b.returnDate}
                            </td>
                            <td className="px-5 py-3 text-right font-mono tabular-nums font-semibold">
                              {formatINR(b.totalAmount)}
                            </td>
                            <td className={`px-5 py-3 text-xs font-semibold ${STATUS_STYLE[b.bookingStatus]}`}>
                              {b.bookingStatus}
                            </td>
                            <td className={`px-5 py-3 text-xs font-semibold ${STATUS_STYLE[b.paymentStatus]}`}>
                              {b.paymentStatus}
                            </td>
                            <td className="px-5 py-3 text-right">
                              {b.bookingStatus === 'PENDING' || b.bookingStatus === 'CONFIRMED' ? (
                                <button
                                  type="button"
                                  onClick={() => handleCancelMyBooking(b.bookingId)}
                                  className="px-3 py-1 text-xs font-medium text-rose-700 border border-rose-200 rounded hover:bg-rose-50 cursor-pointer"
                                >
                                  Cancel
                                </button>
                              ) : (
                                <span className="text-slate-400">—</span>
                              )}
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </section>
        )}

        {/* PROFILE */}
        {route === 'profile' && (
          <section className="max-w-[1200px] mx-auto px-6 py-12">
            {!currentUser ? (
              <div className="bg-white border border-slate-200 rounded-xl p-10 text-center">
                <p className="text-slate-600 mb-4">Sign in to manage your profile.</p>
                <button
                  type="button"
                  onClick={() => navigate('login')}
                  className="px-5 py-2 bg-slate-900 text-white text-sm font-semibold rounded-md cursor-pointer"
                >
                  Sign In
                </button>
              </div>
            ) : (
              <>
                <div className="flex items-center justify-between mb-8">
                  <h1 className="text-3xl font-bold text-slate-900">Account Profile</h1>
                  <button
                    type="button"
                    onClick={() => {
                      setCurrentUserId(null);
                      navigate('home');
                    }}
                    className="px-4 py-2 text-sm font-semibold border border-slate-300 rounded-md hover:border-slate-900 cursor-pointer"
                  >
                    Sign Out
                  </button>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <form
                    onSubmit={handleProfileSave}
                    className="bg-white border border-slate-200 rounded-xl p-7 space-y-4"
                  >
                    <h2 className="text-lg font-bold text-slate-900">Personal Details</h2>
                    <div>
                      <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                        Full Name
                      </label>
                      <input
                        value={profName}
                        onChange={(e) => setProfName(e.target.value)}
                        className="w-full px-3 py-2 border border-slate-300 rounded-md text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                        Email Address
                      </label>
                      <input
                        readOnly
                        value={currentUser.email}
                        className="w-full px-3 py-2 border border-slate-200 rounded-md text-sm bg-slate-100 text-slate-600"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                        Phone Number
                      </label>
                      <input
                        value={profPhone}
                        onChange={(e) => setProfPhone(e.target.value)}
                        className="w-full px-3 py-2 border border-slate-300 rounded-md text-sm"
                      />
                    </div>
                    <button
                      type="submit"
                      className="px-5 py-2.5 bg-slate-900 hover:bg-slate-800 text-white text-sm font-semibold rounded-md cursor-pointer"
                    >
                      Save Profile
                    </button>
                  </form>

                  <form
                    onSubmit={handlePasswordChange}
                    className="bg-white border border-slate-200 rounded-xl p-7 space-y-4"
                  >
                    <h2 className="text-lg font-bold text-slate-900">Update Password</h2>
                    <div>
                      <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                        Current Password
                      </label>
                      <input
                        type="password"
                        required
                        value={pwdCurrent}
                        onChange={(e) => setPwdCurrent(e.target.value)}
                        className="w-full px-3 py-2 border border-slate-300 rounded-md text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                        New Password (min 8 chars)
                      </label>
                      <input
                        type="password"
                        minLength={8}
                        required
                        value={pwdNew}
                        onChange={(e) => setPwdNew(e.target.value)}
                        className="w-full px-3 py-2 border border-slate-300 rounded-md text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                        Confirm New Password
                      </label>
                      <input
                        type="password"
                        minLength={8}
                        required
                        value={pwdConfirm}
                        onChange={(e) => setPwdConfirm(e.target.value)}
                        className="w-full px-3 py-2 border border-slate-300 rounded-md text-sm"
                      />
                    </div>
                    <button
                      type="submit"
                      className="px-5 py-2.5 bg-orange-600 hover:bg-orange-700 text-white text-sm font-semibold rounded-md cursor-pointer"
                    >
                      Update Password
                    </button>
                  </form>
                </div>
              </>
            )}
          </section>
        )}

        {/* LOGIN */}
        {route === 'login' && (
          <section className="max-w-md mx-auto px-6 py-16">
            <div className="bg-white border border-slate-200 rounded-xl p-8">
              <h1 className="text-2xl font-bold text-slate-900 mb-1">Customer Sign In</h1>
              <p className="text-sm text-slate-600 mb-6">
                Sign in to manage bookings and profile details.
              </p>
              <form onSubmit={handleLogin} className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1.5">Email</label>
                  <input
                    type="email"
                    required
                    value={loginEmail}
                    onChange={(e) => setLoginEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="w-full px-3 py-2.5 border border-slate-300 rounded-md text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                    Password
                  </label>
                  <input
                    type="password"
                    required
                    value={loginPassword}
                    onChange={(e) => setLoginPassword(e.target.value)}
                    className="w-full px-3 py-2.5 border border-slate-300 rounded-md text-sm"
                  />
                </div>
                <button
                  type="submit"
                  className="w-full py-2.5 bg-slate-900 hover:bg-slate-800 text-white text-sm font-semibold rounded-md cursor-pointer"
                >
                  Sign In
                </button>
              </form>
              <div className="mt-5 text-sm text-slate-600 space-y-1.5">
                <div>
                  New customer?{' '}
                  <button
                    type="button"
                    onClick={() => navigate('register')}
                    className="font-semibold text-orange-600 hover:text-orange-700 cursor-pointer"
                  >
                    Create an account
                  </button>
                </div>
                <div className="text-xs text-slate-500">
                  Administrator?{' '}
                  <button
                    type="button"
                    onClick={() => navigate('admin-login')}
                    className="font-semibold text-slate-900 hover:underline cursor-pointer"
                  >
                    Open Admin Login
                  </button>
                </div>
              </div>
            </div>
          </section>
        )}

        {/* REGISTER */}
        {route === 'register' && (
          <section className="max-w-md mx-auto px-6 py-16">
            <div className="bg-white border border-slate-200 rounded-xl p-8">
              <h1 className="text-2xl font-bold text-slate-900 mb-1">Create Account</h1>
              <p className="text-sm text-slate-600 mb-6">
                Register to reserve cars, scooters, and motorcycles online.
              </p>
              <form onSubmit={handleRegister} className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                    Full Name
                  </label>
                  <input
                    required
                    value={regForm.fullName}
                    onChange={(e) => setRegForm({ ...regForm, fullName: e.target.value })}
                    placeholder="Priya Sharma"
                    className="w-full px-3 py-2.5 border border-slate-300 rounded-md text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1.5">Email</label>
                  <input
                    type="email"
                    required
                    value={regForm.email}
                    onChange={(e) => setRegForm({ ...regForm, email: e.target.value })}
                    placeholder="priya@example.com"
                    className="w-full px-3 py-2.5 border border-slate-300 rounded-md text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1.5">Phone</label>
                  <input
                    type="tel"
                    required
                    value={regForm.phone}
                    onChange={(e) => setRegForm({ ...regForm, phone: e.target.value })}
                    placeholder="+91 98765 43210"
                    className="w-full px-3 py-2.5 border border-slate-300 rounded-md text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                    Password (min 8 characters)
                  </label>
                  <input
                    type="password"
                    minLength={8}
                    required
                    value={regForm.password}
                    onChange={(e) => setRegForm({ ...regForm, password: e.target.value })}
                    className="w-full px-3 py-2.5 border border-slate-300 rounded-md text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                    Confirm Password
                  </label>
                  <input
                    type="password"
                    minLength={8}
                    required
                    value={regForm.confirmPassword}
                    onChange={(e) => setRegForm({ ...regForm, confirmPassword: e.target.value })}
                    className="w-full px-3 py-2.5 border border-slate-300 rounded-md text-sm"
                  />
                </div>
                <button
                  type="submit"
                  className="w-full py-2.5 bg-orange-600 hover:bg-orange-700 text-white text-sm font-semibold rounded-md cursor-pointer"
                >
                  Register Account
                </button>
              </form>
            </div>
          </section>
        )}

        {/* ADMIN LOGIN (First-Run Setup/Claim when no admin password is set yet) */}
        {route === 'admin-login' && (
          <section className="max-w-md mx-auto px-6 py-16">
            <div className="bg-white border border-slate-200 rounded-xl p-8">
              <h1 className="text-2xl font-bold text-slate-900 mb-1">
                {state.adminHash ? 'Admin Console Sign In' : 'Set Up Preview Admin Password'}
              </h1>
              <p className="text-sm text-slate-600 mb-6">
                {state.adminHash
                  ? 'Enter your administrator password to manage fleet, bookings, and payments.'
                  : 'Choose your own password once to unlock the local preview Admin Console.'}
              </p>
              <form onSubmit={handleAdminAuth} className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                    Admin Username
                  </label>
                  <input
                    required
                    value={adminUser}
                    onChange={(e) => setAdminUser(e.target.value)}
                    className="w-full px-3 py-2.5 border border-slate-300 rounded-md text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                    Password (min 8 characters)
                  </label>
                  <input
                    type="password"
                    required
                    minLength={8}
                    value={adminPass}
                    onChange={(e) => setAdminPass(e.target.value)}
                    className="w-full px-3 py-2.5 border border-slate-300 rounded-md text-sm"
                  />
                </div>
                {!state.adminHash && (
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                      Confirm Password
                    </label>
                    <input
                      type="password"
                      required
                      minLength={8}
                      value={adminConfirmPass}
                      onChange={(e) => setAdminConfirmPass(e.target.value)}
                      className="w-full px-3 py-2.5 border border-slate-300 rounded-md text-sm"
                    />
                  </div>
                )}
                <button
                  type="submit"
                  className="w-full py-2.5 bg-slate-900 hover:bg-slate-800 text-white text-sm font-semibold rounded-md cursor-pointer"
                >
                  {state.adminHash ? 'Sign In to Dashboard' : 'Save Password & Enter Dashboard'}
                </button>
              </form>
            </div>
          </section>
        )}

        {/* ADMIN DASHBOARD */}
        {route === 'admin-dashboard' && isAdminAuthed && (
          <AdminConsole
            vehicles={state.vehicles}
            bookings={state.bookings}
            customers={state.customers}
            payments={state.payments}
            onAddVehicle={(v) => {
              const nextId = Math.max(0, ...state.vehicles.map((x) => x.vehicleId)) + 1;
              setState((prev) => ({
                ...prev,
                vehicles: [...prev.vehicles, { ...v, vehicleId: nextId }],
              }));
            }}
            onUpdateVehicleStatus={(vehicleId: number, status: AvailabilityStatus) => {
              setState((prev) => ({
                ...prev,
                vehicles: prev.vehicles.map((v) =>
                  v.vehicleId === vehicleId ? { ...v, availabilityStatus: status } : v
                ),
              }));
            }}
            onDeleteVehicle={(vehicleId: number) => {
              setState((prev) => ({
                ...prev,
                vehicles: prev.vehicles.filter((v) => v.vehicleId !== vehicleId),
              }));
            }}
            onUpdateBookingStatus={(bookingId: number, status: BookingStatus) => {
              setState((prev) => ({
                ...prev,
                bookings: prev.bookings.map((b) =>
                  b.bookingId === bookingId ? { ...b, bookingStatus: status } : b
                ),
              }));
              return null;
            }}
            onUpdatePaymentStatus={(paymentId: number, status: PaymentStatus) => {
              setState((prev) => {
                const target = prev.payments.find((p) => p.paymentId === paymentId);
                return {
                  ...prev,
                  payments: prev.payments.map((p) =>
                    p.paymentId === paymentId ? { ...p, paymentStatus: status } : p
                  ),
                  bookings: target
                    ? prev.bookings.map((b) =>
                        b.bookingId === target.bookingId ? { ...b, paymentStatus: status } : b
                      )
                    : prev.bookings,
                };
              });
            }}
            onLogout={() => {
              setIsAdminAuthed(false);
              navigate('home');
            }}
          />
        )}

        {/* JAVA MAVEN PROJECT MAP */}
        {route === 'java-project' && (
          <section className="max-w-[1200px] mx-auto px-6 py-12">
            <div className="mb-8">
              <h1 className="text-3xl font-bold text-slate-900">
                Java Maven Project (RideNest/)
              </h1>
              <p className="text-slate-600 mt-2 max-w-3xl">
                The complete engineering mini-project — pure HTML5, CSS3, Vanilla JS, Core Java 17,
                Jakarta Servlets 6.0, JDBC, MySQL, and Apache Tomcat 10.1 — is generated inside the{' '}
                <span className="font-mono text-sm font-semibold text-slate-900">RideNest/</span>{' '}
                directory ready to open in VS Code and build with{' '}
                <span className="font-mono text-sm bg-slate-200 px-1.5 py-0.5 rounded">
                  mvn clean package
                </span>
                .
              </p>
            </div>

            <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="bg-slate-50 text-slate-600 text-xs">
                    <tr>
                      <th className="px-5 py-3 text-left font-semibold">Layer</th>
                      <th className="px-5 py-3 text-left font-semibold">Repository Path</th>
                      <th className="px-5 py-3 text-left font-semibold">Responsibility</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {JAVA_PROJECT_MAP.map((item) => (
                      <tr key={item.path} className="hover:bg-slate-50">
                        <td className="px-5 py-3 text-xs font-semibold text-orange-700 whitespace-nowrap">
                          {item.group}
                        </td>
                        <td className="px-5 py-3 font-mono text-xs text-slate-900 whitespace-nowrap">
                          {item.path}
                        </td>
                        <td className="px-5 py-3 text-slate-600">{item.role}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </section>
        )}
      </main>

      {/* Footer */}
      {route !== 'admin-dashboard' && (
        <footer className="bg-slate-900 text-slate-300 mt-auto">
          <div className="max-w-[1200px] mx-auto px-6 py-12 grid grid-cols-1 md:grid-cols-3 gap-8 border-b border-slate-800">
            <div>
              <div
                className="text-xl font-extrabold text-white mb-2"
                style={{ fontFamily: 'var(--font-display)' }}
              >
                Ride<span className="text-orange-500">Nest</span>
              </div>
              <p className="text-sm text-slate-400 max-w-xs leading-relaxed">
                Vehicle Rental Management System built with HTML5, CSS3, Vanilla JS, Java 17,
                Jakarta Servlets 6.0, JDBC, and MySQL.
              </p>
            </div>
            <div>
              <h4 className="text-sm font-semibold text-white mb-3">Quick Links</h4>
              <ul className="space-y-2 text-sm">
                <li>
                  <button type="button" onClick={() => navigate('vehicles')} className="hover:text-white cursor-pointer">
                    Browse Vehicles
                  </button>
                </li>
                <li>
                  <button type="button" onClick={() => navigate('booking')} className="hover:text-white cursor-pointer">
                    Book a Ride
                  </button>
                </li>
                <li>
                  <button type="button" onClick={() => navigate('admin-login')} className="hover:text-white cursor-pointer">
                    Admin Console
                  </button>
                </li>
                <li>
                  <button type="button" onClick={() => navigate('java-project')} className="hover:text-white cursor-pointer">
                    Java Maven Project Map
                  </button>
                </li>
              </ul>
            </div>
            <div>
              <h4 className="text-sm font-semibold text-white mb-3">Contact</h4>
              <ul className="space-y-2 text-sm text-slate-400">
                <li>support@ridenest.in</li>
                <li>+91 80 4123 7890</li>
                <li>Indiranagar, Bengaluru, India</li>
              </ul>
            </div>
          </div>
          <div className="max-w-[1200px] mx-auto px-6 py-5 flex flex-wrap justify-between gap-2 text-xs text-slate-400">
            <span>© 2026 RideNest Vehicle Rental Management System.</span>
            <span>Interactive preview · Full Java WAR project in RideNest/</span>
          </div>
        </footer>
      )}
    </div>
  );
}
