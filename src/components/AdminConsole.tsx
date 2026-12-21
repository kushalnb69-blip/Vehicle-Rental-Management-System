import React, { useState } from 'react';
import {
  LayoutDashboard,
  Car,
  CalendarCheck,
  Users,
  CreditCard,
  Plus,
  Trash2,
  Check,
  X,
  LogOut,
} from 'lucide-react';
import {
  AvailabilityStatus,
  BookingRecord,
  BookingStatus,
  CustomerUser,
  PaymentRecord,
  PaymentStatus,
  VEHICLE_IMAGE_OPTIONS,
  Vehicle,
  VehicleCategory,
  formatINR,
  hasOverlap,
} from '../data/rideNestData';

type AdminTab = 'overview' | 'vehicles' | 'bookings' | 'customers' | 'payments';

interface AdminConsoleProps {
  vehicles: Vehicle[];
  bookings: BookingRecord[];
  customers: CustomerUser[];
  payments: PaymentRecord[];
  onAddVehicle: (vehicle: Omit<Vehicle, 'vehicleId'>) => void;
  onUpdateVehicleStatus: (vehicleId: number, status: AvailabilityStatus) => void;
  onDeleteVehicle: (vehicleId: number) => void;
  onUpdateBookingStatus: (bookingId: number, status: BookingStatus) => string | null;
  onUpdatePaymentStatus: (paymentId: number, status: PaymentStatus) => void;
  onLogout: () => void;
}

const STATUS_COLOR: Record<string, string> = {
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

export function AdminConsole({
  vehicles,
  bookings,
  customers,
  payments,
  onAddVehicle,
  onUpdateVehicleStatus,
  onDeleteVehicle,
  onUpdateBookingStatus,
  onUpdatePaymentStatus,
  onLogout,
}: AdminConsoleProps) {
  const [tab, setTab] = useState<AdminTab>('overview');
  const [feedback, setFeedback] = useState<{ text: string; ok: boolean } | null>(null);
  const [showAddForm, setShowAddForm] = useState(false);

  const [form, setForm] = useState({
    vehicleName: '',
    brand: '',
    category: 'SUV' as VehicleCategory,
    pricePerDay: '2400',
    fuelType: 'Petrol' as Vehicle['fuelType'],
    transmission: 'Manual' as Vehicle['transmission'],
    seatingCapacity: '5',
    imageUrl: VEHICLE_IMAGE_OPTIONS[0].path,
    availabilityStatus: 'AVAILABLE' as AvailabilityStatus,
    description: '',
  });

  const pendingCount = bookings.filter((b) => b.bookingStatus === 'PENDING').length;
  const confirmedCount = bookings.filter((b) => b.bookingStatus === 'CONFIRMED').length;
  const revenue = bookings
    .filter((b) => b.bookingStatus === 'CONFIRMED' || b.bookingStatus === 'COMPLETED')
    .reduce((sum, b) => sum + b.totalAmount, 0);

  const flash = (text: string, ok: boolean) => {
    setFeedback({ text, ok });
    setTimeout(() => setFeedback(null), 4000);
  };

  const handleVehicleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const price = Number(form.pricePerDay);
    const seats = Number(form.seatingCapacity);
    if (!form.vehicleName.trim() || !form.brand.trim() || price <= 0 || seats < 1) {
      flash('Enter valid vehicle details, price, and seating capacity.', false);
      return;
    }
    onAddVehicle({
      vehicleName: form.vehicleName.trim(),
      brand: form.brand.trim(),
      category: form.category,
      description:
        form.description.trim() ||
        `${form.brand.trim()} ${form.vehicleName.trim()} ready for city and highway rentals.`,
      pricePerDay: price,
      fuelType: form.fuelType,
      transmission: form.transmission,
      seatingCapacity: seats,
      imageUrl: form.imageUrl,
      availabilityStatus: form.availabilityStatus,
    });
    setForm({
      ...form,
      vehicleName: '',
      brand: '',
      description: '',
    });
    setShowAddForm(false);
    flash('Vehicle added to the fleet.', true);
  };

  const handleBookingDecision = (booking: BookingRecord, status: BookingStatus) => {
    if (status === 'CONFIRMED' && hasOverlap(bookings, booking.vehicleId, booking.pickupDate, booking.returnDate, booking.bookingId)) {
      flash('Cannot confirm: another active booking overlaps these dates.', false);
      return;
    }
    const err = onUpdateBookingStatus(booking.bookingId, status);
    if (err) flash(err, false);
    else flash(`Booking #${booking.bookingId} marked ${status}.`, true);
  };

  const navItems: Array<{ id: AdminTab; label: string; icon: React.ReactNode }> = [
    { id: 'overview', label: 'Overview', icon: <LayoutDashboard className="w-4 h-4" /> },
    { id: 'vehicles', label: 'Vehicles', icon: <Car className="w-4 h-4" /> },
    { id: 'bookings', label: 'Bookings', icon: <CalendarCheck className="w-4 h-4" /> },
    { id: 'customers', label: 'Customers', icon: <Users className="w-4 h-4" /> },
    { id: 'payments', label: 'Payments', icon: <CreditCard className="w-4 h-4" /> },
  ];

  return (
    <div className="min-h-[calc(100vh-68px)] grid grid-cols-1 lg:grid-cols-[248px_1fr] bg-slate-50">
      <aside className="bg-slate-900 text-slate-200 p-4 flex lg:flex-col gap-1 overflow-x-auto border-b lg:border-b-0 lg:border-r border-slate-800">
        <div className="hidden lg:block px-3 pb-4 mb-2 border-b border-slate-800">
          <div className="text-xs font-medium text-slate-400">Administrator Console</div>
          <div className="text-sm font-semibold text-white mt-0.5">Fleet &amp; Operations</div>
        </div>
        {navItems.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => {
              setTab(item.id);
              setFeedback(null);
            }}
            className={`flex items-center gap-2.5 px-3 py-2.5 rounded-md text-sm font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
              tab === item.id
                ? 'bg-orange-600 text-white'
                : 'text-slate-300 hover:bg-slate-800 hover:text-white'
            }`}
          >
            {item.icon}
            <span>{item.label}</span>
          </button>
        ))}
        <button
          type="button"
          onClick={onLogout}
          className="lg:mt-auto flex items-center gap-2.5 px-3 py-2.5 rounded-md text-sm font-medium text-slate-300 hover:bg-slate-800 hover:text-white whitespace-nowrap shrink-0 cursor-pointer"
        >
          <LogOut className="w-4 h-4" />
          <span>Sign Out</span>
        </button>
      </aside>

      <div className="p-6 lg:p-10 max-w-6xl w-full">
        {feedback && (
          <div
            className={`mb-6 px-4 py-3 rounded-md text-sm border ${
              feedback.ok
                ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                : 'bg-rose-50 text-rose-800 border-rose-200'
            }`}
          >
            {feedback.text}
          </div>
        )}

        {tab === 'overview' && (
          <div>
            <div className="mb-6">
              <h1 className="text-2xl font-bold text-slate-900">Dashboard Overview</h1>
              <p className="text-sm text-slate-600 mt-1">
                Live operational counts from your current fleet, reservations, and payment ledger.
              </p>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 mb-8">
              {[
                { label: 'Total Vehicles', value: vehicles.length },
                { label: 'Total Customers', value: customers.length },
                { label: 'Total Bookings', value: bookings.length },
                { label: 'Pending Bookings', value: pendingCount },
                { label: 'Confirmed Bookings', value: confirmedCount },
                { label: 'Total Rental Revenue', value: formatINR(revenue) },
              ].map((stat) => (
                <div
                  key={stat.label}
                  className="bg-white border border-slate-200 rounded-lg p-5"
                >
                  <div className="text-xs font-medium text-slate-500">{stat.label}</div>
                  <div className="text-3xl font-bold text-slate-900 font-mono tabular-nums mt-2">
                    {stat.value}
                  </div>
                </div>
              ))}
            </div>

            <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
              <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
                <h2 className="text-base font-semibold text-slate-900">Recent Booking Requests</h2>
                <button
                  type="button"
                  onClick={() => setTab('bookings')}
                  className="text-sm font-medium text-orange-600 hover:text-orange-700 cursor-pointer"
                >
                  Manage all
                </button>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="bg-slate-50 text-slate-600 text-xs">
                    <tr>
                      <th className="px-5 py-3 text-left font-semibold">ID</th>
                      <th className="px-5 py-3 text-left font-semibold">Customer</th>
                      <th className="px-5 py-3 text-left font-semibold">Vehicle</th>
                      <th className="px-5 py-3 text-left font-semibold">Dates</th>
                      <th className="px-5 py-3 text-right font-semibold">Amount</th>
                      <th className="px-5 py-3 text-left font-semibold">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {bookings.slice(0, 5).map((b) => (
                      <tr key={b.bookingId} className="hover:bg-slate-50">
                        <td className="px-5 py-3 font-mono tabular-nums">#{b.bookingId}</td>
                        <td className="px-5 py-3 text-slate-900">{b.customerName}</td>
                        <td className="px-5 py-3 text-slate-700">{b.vehicleName}</td>
                        <td className="px-5 py-3 font-mono text-xs text-slate-600">
                          {b.pickupDate} → {b.returnDate}
                        </td>
                        <td className="px-5 py-3 text-right font-mono tabular-nums font-medium">
                          {formatINR(b.totalAmount)}
                        </td>
                        <td className={`px-5 py-3 text-xs font-semibold ${STATUS_COLOR[b.bookingStatus]}`}>
                          {b.bookingStatus}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {tab === 'vehicles' && (
          <div>
            <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
              <div>
                <h1 className="text-2xl font-bold text-slate-900">Vehicle Management</h1>
                <p className="text-sm text-slate-600 mt-1">
                  Add new rentals, toggle availability status, or remove unused entries.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowAddForm((prev) => !prev)}
                className="inline-flex items-center gap-2 px-4 py-2.5 bg-orange-600 hover:bg-orange-700 text-white text-sm font-semibold rounded-md whitespace-nowrap cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>{showAddForm ? 'Close Form' : 'Add Vehicle'}</span>
              </button>
            </div>

            {showAddForm && (
              <form
                onSubmit={handleVehicleSubmit}
                className="bg-white border border-slate-200 rounded-lg p-6 mb-6 grid grid-cols-1 md:grid-cols-3 gap-4"
              >
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1.5">Vehicle Name</label>
                  <input
                    required
                    value={form.vehicleName}
                    onChange={(e) => setForm({ ...form, vehicleName: e.target.value })}
                    placeholder="Hyundai i20 Asta"
                    className="w-full px-3 py-2 border border-slate-300 rounded-md text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1.5">Brand</label>
                  <input
                    required
                    value={form.brand}
                    onChange={(e) => setForm({ ...form, brand: e.target.value })}
                    placeholder="Hyundai"
                    className="w-full px-3 py-2 border border-slate-300 rounded-md text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1.5">Category</label>
                  <select
                    value={form.category}
                    onChange={(e) => setForm({ ...form, category: e.target.value as VehicleCategory })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-md text-sm bg-white"
                  >
                    <option>SUV</option>
                    <option>Hatchback</option>
                    <option>Sedan</option>
                    <option>Scooter</option>
                    <option>Cruiser Bike</option>
                    <option>Sports Bike</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1.5">Price Per Day (INR)</label>
                  <input
                    type="number"
                    min="1"
                    required
                    value={form.pricePerDay}
                    onChange={(e) => setForm({ ...form, pricePerDay: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-md text-sm font-mono"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1.5">Fuel Type</label>
                  <select
                    value={form.fuelType}
                    onChange={(e) => setForm({ ...form, fuelType: e.target.value as Vehicle['fuelType'] })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-md text-sm bg-white"
                  >
                    <option>Petrol</option>
                    <option>Diesel</option>
                    <option>Electric</option>
                    <option>CNG</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1.5">Transmission</label>
                  <select
                    value={form.transmission}
                    onChange={(e) => setForm({ ...form, transmission: e.target.value as Vehicle['transmission'] })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-md text-sm bg-white"
                  >
                    <option>Manual</option>
                    <option>Automatic</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1.5">Seating Capacity</label>
                  <input
                    type="number"
                    min="1"
                    required
                    value={form.seatingCapacity}
                    onChange={(e) => setForm({ ...form, seatingCapacity: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-md text-sm font-mono"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1.5">Image Asset</label>
                  <select
                    value={form.imageUrl}
                    onChange={(e) => setForm({ ...form, imageUrl: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-md text-sm bg-white"
                  >
                    {VEHICLE_IMAGE_OPTIONS.map((opt) => (
                      <option key={opt.path} value={opt.path}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1.5">Availability</label>
                  <select
                    value={form.availabilityStatus}
                    onChange={(e) =>
                      setForm({ ...form, availabilityStatus: e.target.value as AvailabilityStatus })
                    }
                    className="w-full px-3 py-2 border border-slate-300 rounded-md text-sm bg-white"
                  >
                    <option>AVAILABLE</option>
                    <option>MAINTENANCE</option>
                    <option>UNAVAILABLE</option>
                  </select>
                </div>
                <div className="md:col-span-3">
                  <label className="block text-xs font-semibold text-slate-600 mb-1.5">Description</label>
                  <input
                    value={form.description}
                    onChange={(e) => setForm({ ...form, description: e.target.value })}
                    placeholder="Short overview shown on the vehicle detail page."
                    className="w-full px-3 py-2 border border-slate-300 rounded-md text-sm"
                  />
                </div>
                <div className="md:col-span-3 flex gap-3">
                  <button
                    type="submit"
                    className="px-5 py-2.5 bg-slate-900 hover:bg-slate-800 text-white text-sm font-semibold rounded-md cursor-pointer"
                  >
                    Save Vehicle
                  </button>
                </div>
              </form>
            )}

            <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="bg-slate-50 text-slate-600 text-xs">
                    <tr>
                      <th className="px-5 py-3 text-left font-semibold">ID</th>
                      <th className="px-5 py-3 text-left font-semibold">Vehicle</th>
                      <th className="px-5 py-3 text-left font-semibold">Specs</th>
                      <th className="px-5 py-3 text-right font-semibold">Rate / Day</th>
                      <th className="px-5 py-3 text-left font-semibold">Availability</th>
                      <th className="px-5 py-3 text-right font-semibold">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {vehicles.map((v) => (
                      <tr key={v.vehicleId} className="hover:bg-slate-50">
                        <td className="px-5 py-3 font-mono tabular-nums">#{v.vehicleId}</td>
                        <td className="px-5 py-3">
                          <div className="font-semibold text-slate-900">{v.vehicleName}</div>
                          <div className="text-xs text-slate-500">
                            {v.brand} · {v.category}
                          </div>
                        </td>
                        <td className="px-5 py-3 text-xs text-slate-600">
                          {v.fuelType} · {v.transmission} · {v.seatingCapacity} seats
                        </td>
                        <td className="px-5 py-3 text-right font-mono tabular-nums font-medium">
                          {formatINR(v.pricePerDay)}
                        </td>
                        <td className="px-5 py-3">
                          <select
                            aria-label={`Availability for ${v.vehicleName}`}
                            value={v.availabilityStatus}
                            onChange={(e) =>
                              onUpdateVehicleStatus(v.vehicleId, e.target.value as AvailabilityStatus)
                            }
                            className={`text-xs font-semibold border border-slate-200 rounded px-2 py-1 bg-white ${STATUS_COLOR[v.availabilityStatus]}`}
                          >
                            <option value="AVAILABLE">AVAILABLE</option>
                            <option value="MAINTENANCE">MAINTENANCE</option>
                            <option value="UNAVAILABLE">UNAVAILABLE</option>
                          </select>
                        </td>
                        <td className="px-5 py-3 text-right">
                          <button
                            type="button"
                            onClick={() => {
                              const linked = bookings.some((b) => b.vehicleId === v.vehicleId);
                              if (linked) {
                                flash('Cannot delete vehicle referenced by existing bookings.', false);
                                return;
                              }
                              onDeleteVehicle(v.vehicleId);
                              flash(`${v.vehicleName} removed.`, true);
                            }}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-rose-700 border border-rose-200 rounded hover:bg-rose-50 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            <span>Delete</span>
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {tab === 'bookings' && (
          <div>
            <h1 className="text-2xl font-bold text-slate-900 mb-2">Booking Management</h1>
            <p className="text-sm text-slate-600 mb-6">
              Approve, reject, or cancel customer reservations. Overlap validation prevents double-booking.
            </p>
            <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="bg-slate-50 text-slate-600 text-xs">
                    <tr>
                      <th className="px-5 py-3 text-left font-semibold">ID</th>
                      <th className="px-5 py-3 text-left font-semibold">Customer</th>
                      <th className="px-5 py-3 text-left font-semibold">Vehicle</th>
                      <th className="px-5 py-3 text-left font-semibold">Dates</th>
                      <th className="px-5 py-3 text-right font-semibold">Total</th>
                      <th className="px-5 py-3 text-left font-semibold">Status</th>
                      <th className="px-5 py-3 text-right font-semibold">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {bookings.map((b) => (
                      <tr key={b.bookingId} className="hover:bg-slate-50">
                        <td className="px-5 py-3 font-mono tabular-nums">#{b.bookingId}</td>
                        <td className="px-5 py-3">
                          <div className="font-medium text-slate-900">{b.customerName}</div>
                          <div className="text-xs text-slate-500">{b.pickupLocation}</div>
                        </td>
                        <td className="px-5 py-3 text-slate-700">{b.vehicleName}</td>
                        <td className="px-5 py-3 font-mono text-xs text-slate-600 whitespace-nowrap">
                          {b.pickupDate} → {b.returnDate}
                        </td>
                        <td className="px-5 py-3 text-right font-mono tabular-nums font-medium">
                          {formatINR(b.totalAmount)}
                        </td>
                        <td className={`px-5 py-3 text-xs font-semibold ${STATUS_COLOR[b.bookingStatus]}`}>
                          {b.bookingStatus}
                        </td>
                        <td className="px-5 py-3 text-right whitespace-nowrap">
                          <div className="inline-flex gap-1.5">
                            {b.bookingStatus !== 'CONFIRMED' && b.bookingStatus !== 'CANCELLED' && (
                              <button
                                type="button"
                                onClick={() => handleBookingDecision(b, 'CONFIRMED')}
                                className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium bg-slate-900 text-white rounded hover:bg-slate-800 cursor-pointer"
                              >
                                <Check className="w-3.5 h-3.5" />
                                <span>Approve</span>
                              </button>
                            )}
                            {b.bookingStatus === 'PENDING' && (
                              <button
                                type="button"
                                onClick={() => handleBookingDecision(b, 'REJECTED')}
                                className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-rose-700 border border-rose-200 rounded hover:bg-rose-50 cursor-pointer"
                              >
                                <X className="w-3.5 h-3.5" />
                                <span>Reject</span>
                              </button>
                            )}
                            {b.bookingStatus === 'CONFIRMED' && (
                              <button
                                type="button"
                                onClick={() => handleBookingDecision(b, 'CANCELLED')}
                                className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-rose-700 border border-rose-200 rounded hover:bg-rose-50 cursor-pointer"
                              >
                                <span>Cancel</span>
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {tab === 'customers' && (
          <div>
            <h1 className="text-2xl font-bold text-slate-900 mb-2">Customer Directory</h1>
            <p className="text-sm text-slate-600 mb-6">
              Registered customers synced with bookings. Passwords are never exposed here.
            </p>
            <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="bg-slate-50 text-slate-600 text-xs">
                    <tr>
                      <th className="px-5 py-3 text-left font-semibold">ID</th>
                      <th className="px-5 py-3 text-left font-semibold">Full Name</th>
                      <th className="px-5 py-3 text-left font-semibold">Email</th>
                      <th className="px-5 py-3 text-left font-semibold">Phone</th>
                      <th className="px-5 py-3 text-left font-semibold">Joined</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {customers.map((c) => (
                      <tr key={c.userId} className="hover:bg-slate-50">
                        <td className="px-5 py-3 font-mono tabular-nums">#{c.userId}</td>
                        <td className="px-5 py-3 font-medium text-slate-900">{c.fullName}</td>
                        <td className="px-5 py-3 text-slate-700">{c.email}</td>
                        <td className="px-5 py-3 font-mono text-xs text-slate-600">{c.phone}</td>
                        <td className="px-5 py-3 font-mono text-xs text-slate-600">{c.createdAt}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {tab === 'payments' && (
          <div>
            <h1 className="text-2xl font-bold text-slate-900 mb-2">Payment Records</h1>
            <p className="text-sm text-slate-600 mb-6">
              Demonstration payment ledger supporting Cash, Pay on Pickup, and Demo Online Payment.
            </p>
            <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="bg-slate-50 text-slate-600 text-xs">
                    <tr>
                      <th className="px-5 py-3 text-left font-semibold">ID</th>
                      <th className="px-5 py-3 text-left font-semibold">Booking</th>
                      <th className="px-5 py-3 text-left font-semibold">Customer</th>
                      <th className="px-5 py-3 text-left font-semibold">Method</th>
                      <th className="px-5 py-3 text-right font-semibold">Amount</th>
                      <th className="px-5 py-3 text-left font-semibold">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {payments.map((p) => (
                      <tr key={p.paymentId} className="hover:bg-slate-50">
                        <td className="px-5 py-3 font-mono tabular-nums">#{p.paymentId}</td>
                        <td className="px-5 py-3 font-mono tabular-nums">#{p.bookingId}</td>
                        <td className="px-5 py-3">
                          <div className="font-medium text-slate-900">{p.customerName}</div>
                          <div className="text-xs text-slate-500">{p.vehicleName}</div>
                        </td>
                        <td className="px-5 py-3 text-slate-700">{p.paymentMethod}</td>
                        <td className="px-5 py-3 text-right font-mono tabular-nums font-medium">
                          {formatINR(p.amount)}
                        </td>
                        <td className="px-5 py-3">
                          <select
                            aria-label={`Payment status for #${p.paymentId}`}
                            value={p.paymentStatus}
                            onChange={(e) => {
                              onUpdatePaymentStatus(p.paymentId, e.target.value as PaymentStatus);
                              flash(`Payment #${p.paymentId} updated to ${e.target.value}.`, true);
                            }}
                            className={`text-xs font-semibold border border-slate-200 rounded px-2 py-1 bg-white ${STATUS_COLOR[p.paymentStatus]}`}
                          >
                            <option value="PENDING">PENDING</option>
                            <option value="PAID">PAID</option>
                            <option value="REFUNDED">REFUNDED</option>
                            <option value="FAILED">FAILED</option>
                          </select>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
