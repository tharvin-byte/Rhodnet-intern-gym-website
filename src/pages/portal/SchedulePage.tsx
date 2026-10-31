import React, { useState, useEffect } from 'react';
import {
  Calendar,
  Clock,
  MapPin,
  User,
  CheckCircle2,
  X,
  Filter,
  ArrowRight,
  ShieldAlert,
  Sparkles,
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import type { Booking, ClassSession, AttendanceRecord } from '../../types/portal';
import { portalDataService } from '../../services/portalDataService';

export const SchedulePage: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'upcoming' | 'explore' | 'attendance'>('upcoming');

  const [bookings, setBookings] = useState<Booking[]>([]);
  const [classes, setClasses] = useState<ClassSession[]>([]);
  const [attendance, setAttendance] = useState<AttendanceRecord[]>([]);

  // Filter state for explore classes
  const [classFilter, setClassFilter] = useState<string>('All');

  // Cancel booking modal state
  const [bookingToCancel, setBookingToCancel] = useState<Booking | null>(null);
  const [actionFeedback, setActionFeedback] = useState<string | null>(null);

  const refreshData = () => {
    setBookings(portalDataService.getBookings());
    setClasses(portalDataService.getAvailableClasses());
    setAttendance(portalDataService.getAttendanceHistory());
  };

  useEffect(() => {
    refreshData();
  }, []);

  const handleBookClass = (classItem: ClassSession) => {
    try {
      portalDataService.bookClass(classItem.id);
      refreshData();
      setActionFeedback(`Successfully booked spot for ${classItem.title}!`);
      setTimeout(() => setActionFeedback(null), 3000);
    } catch (err: unknown) {
      if (err instanceof Error) {
        setActionFeedback(err.message);
        setTimeout(() => setActionFeedback(null), 3000);
      }
    }
  };

  const handleConfirmCancelBooking = () => {
    if (!bookingToCancel) return;
    portalDataService.cancelBooking(bookingToCancel.id);
    refreshData();
    setActionFeedback(`Booking for ${bookingToCancel.sessionTitle} was cancelled.`);
    setBookingToCancel(null);
    setTimeout(() => setActionFeedback(null), 3000);
  };

  const filteredClasses = classFilter === 'All'
    ? classes
    : classes.filter(c => c.type.toLowerCase().includes(classFilter.toLowerCase()));

  const upcomingConfirmed = bookings.filter(b => b.status === 'Confirmed');
  const nearestBooking = upcomingConfirmed[0] || null;

  return (
    <div className="space-y-8 animate-fadeIn">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-2 border-b border-white/5">
        <div>
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#f97316] mb-1.5">
            <Calendar className="w-3.5 h-3.5" />
            <span>Facility Schedule &amp; Bookings</span>
          </div>
          <h1 className="text-3xl sm:text-4xl font-black uppercase tracking-tight text-white leading-tight">
            Schedule &amp; Activity
          </h1>
          <p className="text-xs sm:text-sm text-zinc-400 mt-1">
            Manage your personal training reservations, browse group clinics, and review check-in history.
          </p>
        </div>

        {/* Athletic 3-Tab Switcher */}
        <div className="flex p-1 bg-zinc-950/80 rounded-2xl border border-white/10 shrink-0">
          {[
            { id: 'upcoming' as const, label: 'Upcoming Sessions' },
            { id: 'explore' as const, label: 'Explore Classes' },
            { id: 'attendance' as const, label: 'Attendance History' },
          ].map((tab) => {
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`py-2 px-3.5 rounded-xl text-xs font-black uppercase tracking-wider transition-all cursor-pointer ${
                  isActive
                    ? 'bg-[#f97316] text-black shadow-md shadow-[#f97316]/20'
                    : 'text-zinc-400 hover:text-white'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Global Action Feedback Alert */}
      {actionFeedback && (
        <motion.div
          initial={{ opacity: 0, y: -8 }}
          animate={{ opacity: 1, y: 0 }}
          className="p-3.5 rounded-2xl bg-zinc-900 border border-[#f97316]/40 text-[#f97316] text-xs font-bold flex items-center gap-2.5 shadow-lg"
        >
          <Sparkles className="w-4 h-4 shrink-0" />
          <span>{actionFeedback}</span>
        </motion.div>
      )}

      {/* =========================================================================
          TAB 1: UPCOMING SESSIONS (Default)
         ========================================================================= */}
      {activeTab === 'upcoming' && (
        <div className="space-y-6">
          {/* Nearest Highlight Booking Hero Card */}
          {nearestBooking && (
            <div className="bg-gradient-to-br from-[#16161f] via-[#121217] to-zinc-950 rounded-3xl p-6 sm:p-8 border border-white/15 shadow-2xl">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
                <span className="text-[10px] font-black uppercase tracking-widest text-[#f97316] bg-[#f97316]/10 px-3 py-1 rounded-full">
                  Nearest Confirmed Session
                </span>
                <span className="text-xs font-bold text-emerald-400 bg-emerald-500/10 px-2.5 py-1 rounded-full border border-emerald-500/20">
                  Confirmed
                </span>
              </div>

              <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
                <div>
                  <h3 className="text-2xl sm:text-3xl font-black uppercase tracking-tight text-white mb-2">
                    {nearestBooking.sessionTitle}
                  </h3>
                  <div className="flex flex-wrap items-center gap-4 text-xs text-zinc-300">
                    <span className="flex items-center gap-1.5 font-bold text-white">
                      <Clock className="w-4 h-4 text-[#f97316]" />
                      {nearestBooking.date} • {nearestBooking.startTime} – {nearestBooking.endTime}
                    </span>
                    <span className="flex items-center gap-1.5">
                      <User className="w-4 h-4 text-[#f97316]" />
                      {nearestBooking.trainerName}
                    </span>
                    <span className="flex items-center gap-1.5">
                      <MapPin className="w-4 h-4 text-[#f97316]" />
                      {nearestBooking.location}
                    </span>
                  </div>
                </div>

                <div className="shrink-0 flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => setBookingToCancel(nearestBooking)}
                    className="py-2.5 px-4 rounded-xl bg-white/5 hover:bg-red-500/10 text-zinc-400 hover:text-red-400 font-bold text-xs uppercase tracking-wider border border-white/10 hover:border-red-500/30 transition-colors cursor-pointer"
                  >
                    Cancel Booking
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* List of All Upcoming Sessions */}
          <div className="bg-[#121217] rounded-3xl p-6 sm:p-7 border border-white/10 shadow-xl">
            <h3 className="text-xl font-black uppercase tracking-tight text-white mb-1">
              All Scheduled Sessions
            </h3>
            <p className="text-xs text-zinc-400 mb-6">
              Confirmed appointments and group fitness class reservations.
            </p>

            <div className="divide-y divide-white/5">
              {bookings.length === 0 ? (
                <div className="py-8 text-center text-xs text-zinc-500">
                  No scheduled bookings found. Explore available classes to reserve a spot.
                </div>
              ) : (
                bookings.map((booking) => (
                  <div key={booking.id} className="py-4.5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div>
                      <div className="flex items-center gap-2 mb-1.5">
                        <span className="text-sm font-bold text-white">{booking.sessionTitle}</span>
                        <span className={`text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded ${
                          booking.status === 'Confirmed'
                            ? 'text-emerald-400 bg-emerald-500/10 border border-emerald-500/20'
                            : 'text-zinc-500 bg-zinc-800'
                        }`}>
                          {booking.status}
                        </span>
                      </div>
                      <div className="flex flex-wrap items-center gap-3 text-xs text-zinc-400">
                        <span>{booking.date}</span>
                        <span>•</span>
                        <span>{booking.startTime} – {booking.endTime}</span>
                        <span>•</span>
                        <span>{booking.trainerName}</span>
                        <span>•</span>
                        <span>{booking.location}</span>
                      </div>
                    </div>

                    {booking.status === 'Confirmed' && booking.canCancel && (
                      <button
                        type="button"
                        onClick={() => setBookingToCancel(booking)}
                        className="text-xs text-zinc-400 hover:text-red-400 font-bold transition-colors cursor-pointer self-start sm:self-auto"
                      >
                        Cancel Reservation
                      </button>
                    )}
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* =========================================================================
          TAB 2: EXPLORE CLASSES & CLINICS
         ========================================================================= */}
      {activeTab === 'explore' && (
        <div className="space-y-6">
          {/* Class Filters */}
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-bold uppercase tracking-wider text-zinc-500 flex items-center gap-1.5 mr-2">
              <Filter className="w-3.5 h-3.5 text-[#f97316]" />
              Filter By Type:
            </span>
            {['All', 'Strength', 'Conditioning', 'Recovery'].map((filter) => (
              <button
                key={filter}
                type="button"
                onClick={() => setClassFilter(filter)}
                className={`py-1.5 px-3 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                  classFilter === filter
                    ? 'bg-[#f97316] text-black font-extrabold'
                    : 'bg-white/5 text-zinc-400 hover:text-white'
                }`}
              >
                {filter}
              </button>
            ))}
          </div>

          {/* Classes Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {filteredClasses.map((cls) => (
              <div
                key={cls.id}
                className="bg-[#121217] rounded-3xl p-6 border border-white/10 hover:border-white/20 transition-all flex flex-col justify-between shadow-xl group"
              >
                <div>
                  <div className="flex items-center justify-between mb-3">
                    <span className="text-[10px] font-black uppercase tracking-wider text-[#f97316] bg-[#f97316]/10 px-2.5 py-1 rounded-full">
                      {cls.type}
                    </span>
                    <span className="text-[11px] font-mono font-bold text-zinc-400">
                      {cls.spotsRemaining} spots left
                    </span>
                  </div>

                  <h4 className="text-lg font-black uppercase tracking-tight text-white mb-1.5 group-hover:text-[#f97316] transition-colors">
                    {cls.title}
                  </h4>
                  <p className="text-xs text-zinc-400 mb-4 leading-relaxed">
                    {cls.description}
                  </p>

                  <div className="space-y-2 text-xs text-zinc-300 p-3.5 rounded-2xl bg-zinc-950/70 border border-white/5 mb-6">
                    <div className="flex items-center gap-2">
                      <Clock className="w-3.5 h-3.5 text-[#f97316]" />
                      <span>{cls.date} • {cls.startTime} – {cls.endTime}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <User className="w-3.5 h-3.5 text-[#f97316]" />
                      <span>Led by {cls.trainerName}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <MapPin className="w-3.5 h-3.5 text-[#f97316]" />
                      <span>{cls.location}</span>
                    </div>
                  </div>
                </div>

                {cls.isBooked ? (
                  <div className="w-full py-3 rounded-xl bg-emerald-950/60 border border-emerald-500/30 text-emerald-400 font-bold text-xs uppercase tracking-wider text-center flex items-center justify-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4" />
                    <span>Spot Reserved</span>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => handleBookClass(cls)}
                    className="w-full py-3 rounded-xl bg-white/10 hover:bg-[#f97316] text-white hover:text-black font-black text-xs uppercase tracking-wider transition-all cursor-pointer border border-white/15 hover:border-transparent flex items-center justify-center gap-2"
                  >
                    <span>Reserve Spot</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* =========================================================================
          TAB 3: ATTENDANCE HISTORY
         ========================================================================= */}
      {activeTab === 'attendance' && (
        <div className="bg-[#121217] rounded-3xl p-6 sm:p-7 border border-white/10 shadow-xl">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-6">
            <div>
              <h3 className="text-xl font-black uppercase tracking-tight text-white mb-1">
                Verified Check-In Log
              </h3>
              <p className="text-xs text-zinc-400">
                Turnstile scans and verified class attendances. (Future reservations are excluded).
              </p>
            </div>
            <div className="text-xs font-mono text-zinc-400">
              Total Logged Visits: <strong className="text-white">{attendance.length}</strong>
            </div>
          </div>

          <div className="divide-y divide-white/5">
            {attendance.map((rec) => (
              <div key={rec.id} className="py-3.5 flex items-center justify-between text-xs">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-white">{rec.type}</span>
                    <span className="text-[10px] font-black uppercase text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded">
                      {rec.status}
                    </span>
                  </div>
                  <span className="text-zinc-500 text-[11px] mt-0.5 block">{rec.location}</span>
                </div>

                <div className="text-right">
                  <span className="font-mono text-zinc-300 block">{rec.date}</span>
                  <span className="text-zinc-500 text-[11px] block">{rec.time}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* =========================================================================
          CANCEL BOOKING CONFIRMATION MODAL
         ========================================================================= */}
      <AnimatePresence>
        {bookingToCancel && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-[#121217] rounded-3xl p-6 sm:p-8 border border-white/15 max-w-md w-full relative shadow-2xl"
            >
              <button
                onClick={() => setBookingToCancel(null)}
                className="absolute top-4 right-4 p-2 rounded-full text-zinc-400 hover:text-white bg-white/5 hover:bg-white/10"
              >
                <X className="w-4 h-4" />
              </button>

              <div className="w-12 h-12 rounded-full bg-red-500/20 text-red-400 mx-auto flex items-center justify-center border border-red-500/30 mb-4">
                <ShieldAlert className="w-6 h-6" />
              </div>

              <h3 className="text-xl font-black uppercase tracking-tight text-white text-center mb-2">
                Cancel Reservation?
              </h3>
              <p className="text-xs text-zinc-400 text-center mb-6">
                Are you sure you want to cancel your spot for <strong className="text-white">{bookingToCancel.sessionTitle}</strong> on {bookingToCancel.date}?
              </p>

              <div className="p-3.5 rounded-2xl bg-zinc-950 border border-white/5 text-xs text-zinc-400 mb-6">
                <span className="font-bold text-zinc-300 block mb-1">FitClub Booking Policy:</span>
                Cancellations made at least 2 hours before session start release your slot to waiting members with zero penalty.
              </div>

              <div className="flex gap-3">
                <button
                  type="button"
                  onClick={() => setBookingToCancel(null)}
                  className="flex-1 py-3 rounded-xl bg-white/5 hover:bg-white/10 text-zinc-300 font-bold text-xs uppercase tracking-wider transition-colors"
                >
                  Keep Reservation
                </button>
                <button
                  type="button"
                  onClick={handleConfirmCancelBooking}
                  className="flex-1 py-3 rounded-xl bg-red-600 hover:bg-red-700 text-white font-black text-xs uppercase tracking-wider transition-colors shadow-lg shadow-red-600/25"
                >
                  Confirm Cancel
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};