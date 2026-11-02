import React, { useState } from 'react';
import { motion } from 'motion/react';
import { User, Dumbbell, Building2, ArrowLeft, ArrowRight, Shield, Sparkles, CheckCircle2, LogOut } from 'lucide-react';
import { authService } from '../../services/authService';

interface RoleSelectionPageProps {
  onSelectClient: () => void;
  onSelectTrainer: () => void;
  onSelectOwner?: () => void;
  onBackToHome: () => void;
  onNavigateDirectWorkspace?: (path: string) => void;
  onOpenContact?: () => void;
}

export const RoleSelectionPage: React.FC<RoleSelectionPageProps> = ({
  onSelectClient,
  onSelectTrainer,
  onSelectOwner,
  onBackToHome,
  onNavigateDirectWorkspace,
  onOpenContact: _onOpenContact,
}) => {
  const [currentUser, setCurrentUser] = useState(() => authService.getCurrentUser());

  React.useEffect(() => {
    const unsubscribe = authService.subscribe((user) => {
      setCurrentUser(user);
    });
    return () => unsubscribe();
  }, []);

  const handleSignOut = () => {
    authService.logout();
  };

  return (
    <div className="min-h-screen bg-[#09090b] text-white flex flex-col justify-between py-8 px-4 sm:px-6 lg:px-8 relative selection:bg-[#f97316] selection:text-black">
      {/* Background ambient lighting */}
      <div className="fixed inset-0 overflow-hidden pointer-events-none z-0">
        <div className="absolute top-1/4 left-1/2 -translate-x-1/2 w-[700px] h-[350px] bg-[#f97316]/10 rounded-full blur-[140px]" />
        <div className="absolute bottom-10 left-10 w-80 h-80 bg-amber-500/5 rounded-full blur-[120px]" />
        <div className="absolute top-10 right-10 w-72 h-72 bg-orange-600/5 rounded-full blur-[100px]" />
      </div>

      {/* Top Header Bar */}
      <header className="relative z-10 max-w-6xl mx-auto w-full flex items-center justify-between py-2">
        <button
          onClick={onBackToHome}
          className="inline-flex items-center gap-2 text-xs uppercase tracking-wider font-extrabold text-zinc-400 hover:text-white transition-colors cursor-pointer px-3.5 py-1.5 rounded-full bg-white/5 hover:bg-white/10 border border-white/10"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Back to FitClub</span>
        </button>

        <div className="flex items-center gap-2 select-none">
          <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-[#f97316] via-[#ea580c] to-amber-600 flex items-center justify-center text-black font-black text-base shadow-md shadow-[#f97316]/25">
            FC
          </div>
          <span className="text-xl font-black tracking-wider text-white">
            FIT<span className="text-[#f97316]">CLUB</span>
          </span>
        </div>

        <div className="w-28 flex justify-end">
          <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-500 hidden sm:inline-block">
            Portal Gateway
          </span>
        </div>
      </header>

      {/* Main Role Selection Area */}
      <main className="relative z-10 max-w-5xl mx-auto w-full my-auto py-10">
        {/* Active Session Notice if already signed in */}
        {currentUser && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            className="mb-8 p-4 rounded-2xl bg-gradient-to-r from-[#181820] to-[#121217] border border-[#f97316]/30 flex flex-col sm:flex-row items-center justify-between gap-3 shadow-xl"
          >
            <div className="flex items-center gap-3 text-xs">
              <div className="w-9 h-9 rounded-xl bg-[#f97316]/20 border border-[#f97316]/40 flex items-center justify-center text-[#f97316] shrink-0">
                <CheckCircle2 className="w-4 h-4" />
              </div>
              <div>
                <span className="text-zinc-400">Currently signed in as </span>
                <strong className="text-white font-bold">{currentUser.name}</strong>
                <span className="text-zinc-400"> ({currentUser.role === 'TRAINER' ? 'Certified Coach' : 'Gym Member'})</span>
              </div>
            </div>

            <div className="flex items-center gap-2 w-full sm:w-auto justify-end">
              <button
                type="button"
                onClick={() => {
                  const target = currentUser.role === 'TRAINER' ? '/portal/trainer/dashboard' : '/portal/client/dashboard';
                  onNavigateDirectWorkspace ? onNavigateDirectWorkspace(target) : (window.location.href = target);
                }}
                className="px-4 py-2 rounded-xl bg-[#f97316] hover:bg-[#ea580c] text-black font-black text-xs uppercase tracking-wider transition-all cursor-pointer flex items-center gap-1.5"
              >
                <span>Enter Workspace</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={handleSignOut}
                className="px-3 py-2 rounded-xl bg-white/5 hover:bg-white/10 text-zinc-400 hover:text-white text-xs font-bold transition-all cursor-pointer flex items-center gap-1"
                title="Sign out of current account"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Switch</span>
              </button>
            </div>
          </motion.div>
        )}

        {/* Page Headings */}
        <motion.div
          initial={{ opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3 }}
          className="text-center mb-10 space-y-2"
        >
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/5 border border-white/10 text-[10px] font-black uppercase tracking-widest text-[#f97316] mb-1">
            <Sparkles className="w-3 h-3" /> Central Role Authentication
          </div>
          <h1 className="text-4xl sm:text-6xl font-black font-teko uppercase tracking-tight text-white">
            WELCOME TO FITCLUB
          </h1>
          <p className="text-sm sm:text-base text-zinc-400 max-w-md mx-auto">
            Choose your portal to continue.
          </p>
        </motion.div>

        {/* Three Prominent Role Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-stretch">
          {/* Card 1 — Client Portal */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35, delay: 0.05 }}
            whileHover={{ y: -4 }}
            className="bg-[#121217] hover:bg-[#181820] border border-white/10 hover:border-[#f97316]/50 rounded-3xl p-6 sm:p-7 flex flex-col justify-between transition-all duration-300 shadow-xl hover:shadow-2xl hover:shadow-[#f97316]/10 group relative overflow-hidden"
          >
            <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-transparent via-[#f97316]/40 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />

            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div className="w-13 h-13 rounded-2xl bg-[#f97316]/15 border border-[#f97316]/30 flex items-center justify-center text-[#f97316] group-hover:scale-105 group-hover:bg-[#f97316] group-hover:text-black transition-all duration-300">
                  <User className="w-6 h-6" />
                </div>
                <span className="text-[10px] font-black uppercase tracking-wider text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded border border-emerald-500/20">
                  Members
                </span>
              </div>

              <div>
                <h2 className="text-2xl font-black font-teko uppercase tracking-wide text-white group-hover:text-[#f97316] transition-colors">
                  Client Login
                </h2>
                <p className="text-xs text-zinc-400 leading-relaxed mt-1">
                  Access your workouts, membership, fitness progress, bookings and personal account.
                </p>
              </div>

              <div className="pt-3 border-t border-white/5 space-y-2 text-[11px] text-zinc-400">
                <div className="flex items-center gap-2 text-zinc-300">
                  <div className="w-1.5 h-1.5 rounded-full bg-[#f97316]" />
                  <span>Prescribed trainer sessions & active log</span>
                </div>
                <div className="flex items-center gap-2 text-zinc-300">
                  <div className="w-1.5 h-1.5 rounded-full bg-[#f97316]" />
                  <span>Class bookings & recovery suite access</span>
                </div>
                <div className="flex items-center gap-2 text-zinc-300">
                  <div className="w-1.5 h-1.5 rounded-full bg-[#f97316]" />
                  <span>Membership tier & biometric telemetry</span>
                </div>
              </div>
            </div>

            <div className="pt-6 mt-6 border-t border-white/5 space-y-2">
              <button
                type="button"
                onClick={onSelectClient}
                className="w-full py-3.5 px-4 rounded-xl bg-white/10 hover:bg-[#f97316] text-white hover:text-black font-black uppercase text-xs tracking-wider transition-all duration-200 cursor-pointer flex items-center justify-center gap-2 group-hover:bg-[#f97316] group-hover:text-black shadow-lg"
              >
                <span>Continue as Client</span>
                <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform" />
              </button>
            </div>
          </motion.div>

          {/* Card 2 — Trainer Portal */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35, delay: 0.1 }}
            whileHover={{ y: -4 }}
            className="bg-[#121217] hover:bg-[#181820] border border-white/10 hover:border-[#f97316]/50 rounded-3xl p-6 sm:p-7 flex flex-col justify-between transition-all duration-300 shadow-xl hover:shadow-2xl hover:shadow-[#f97316]/10 group relative overflow-hidden"
          >
            <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-transparent via-[#f97316]/60 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />

            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div className="w-13 h-13 rounded-2xl bg-amber-500/15 border border-amber-500/30 flex items-center justify-center text-[#f97316] group-hover:scale-105 group-hover:bg-[#f97316] group-hover:text-black transition-all duration-300">
                  <Dumbbell className="w-6 h-6" />
                </div>
                <span className="text-[10px] font-black uppercase tracking-wider text-[#f97316] bg-[#f97316]/10 px-2 py-0.5 rounded border border-[#f97316]/20">
                  Certified Staff
                </span>
              </div>

              <div>
                <h2 className="text-2xl font-black font-teko uppercase tracking-wide text-white group-hover:text-[#f97316] transition-colors">
                  Trainer Login
                </h2>
                <p className="text-xs text-zinc-400 leading-relaxed mt-1">
                  Manage assigned clients, training schedules, workout plans, fitness assessments and client progress.
                </p>
              </div>

              <div className="pt-3 border-t border-white/5 space-y-2 text-[11px] text-zinc-400">
                <div className="flex items-center gap-2 text-zinc-300">
                  <div className="w-1.5 h-1.5 rounded-full bg-[#f97316]" />
                  <span>Authoritative workout prescription & splits</span>
                </div>
                <div className="flex items-center gap-2 text-zinc-300">
                  <div className="w-1.5 h-1.5 rounded-full bg-[#f97316]" />
                  <span>Roster calendar, attendance & reminders</span>
                </div>
                <div className="flex items-center gap-2 text-zinc-300">
                  <div className="w-1.5 h-1.5 rounded-full bg-[#f97316]" />
                  <span>Physical assessments & biometric tracking</span>
                </div>
              </div>
            </div>

            <div className="pt-6 mt-6 border-t border-white/5 space-y-2">
              <button
                type="button"
                onClick={onSelectTrainer}
                className="w-full py-3.5 px-4 rounded-xl bg-white/10 hover:bg-[#f97316] text-white hover:text-black font-black uppercase text-xs tracking-wider transition-all duration-200 cursor-pointer flex items-center justify-center gap-2 group-hover:bg-[#f97316] group-hover:text-black shadow-lg"
              >
                <span>Continue as Trainer</span>
                <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform" />
              </button>
            </div>
          </motion.div>

          {/* Card 3 — Gym Owner Portal */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35, delay: 0.15 }}
            whileHover={{ y: -4 }}
            className="bg-[#121217] hover:bg-[#181820] border border-white/10 hover:border-amber-500/50 rounded-3xl p-6 sm:p-7 flex flex-col justify-between transition-all duration-300 shadow-xl hover:shadow-2xl hover:shadow-amber-500/10 group relative overflow-hidden"
          >
            <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-transparent via-amber-500/60 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />

            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div className="w-13 h-13 rounded-2xl bg-amber-500/15 border border-amber-500/30 flex items-center justify-center text-amber-400 group-hover:scale-105 group-hover:bg-amber-500 group-hover:text-black transition-all duration-300">
                  <Building2 className="w-6 h-6" />
                </div>
              </div>

              <div>
                <h2 className="text-2xl font-black font-teko uppercase tracking-wide text-white group-hover:text-amber-400 transition-colors">
                  Gym Owner Login
                </h2>
                <p className="text-xs text-zinc-400 leading-relaxed mt-1">
                  Manage gym operations, members, trainers, branches, finances and business performance.
                </p>
              </div>

              <div className="pt-3 border-t border-white/5 space-y-2 text-[11px] text-zinc-400">
                <div className="flex items-center gap-2 text-zinc-300">
                  <div className="w-1.5 h-1.5 rounded-full bg-amber-400" />
                  <span>Multi-branch real-time revenue analytics</span>
                </div>
                <div className="flex items-center gap-2 text-zinc-300">
                  <div className="w-1.5 h-1.5 rounded-full bg-amber-400" />
                  <span>Automated staff payroll & trainer splits</span>
                </div>
                <div className="flex items-center gap-2 text-zinc-300">
                  <div className="w-1.5 h-1.5 rounded-full bg-amber-400" />
                  <span>Facility telemetry & turnstile access</span>
                </div>
              </div>
            </div>

            <div className="pt-6 mt-6 border-t border-white/5 space-y-2">
              <button
                type="button"
                onClick={onSelectOwner}
                className="w-full py-3.5 px-4 rounded-xl bg-white/10 hover:bg-amber-500 text-white hover:text-black font-black uppercase text-xs tracking-wider transition-all duration-200 cursor-pointer flex items-center justify-center gap-2 group-hover:bg-amber-500 group-hover:text-black shadow-lg"
              >
                <span>Continue as Owner</span>
                <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform" />
              </button>
            </div>
          </motion.div>
        </div>
      </main>

      {/* Footer Support Info */}
      <footer className="relative z-10 max-w-5xl mx-auto w-full text-center text-xs text-zinc-500 py-3">
        <div className="flex flex-wrap items-center justify-center gap-3 mb-1">
          <span className="flex items-center gap-1.5 text-zinc-400">
            <Shield className="w-3.5 h-3.5 text-[#f97316]" />
            Unified 256-Bit Role Access Security
          </span>
          <span>•</span>
          <span>Trainer access requires active gym staff authorization</span>
        </div>
        <p>© {new Date().getFullYear()} FitClub Athletic Facilities. All rights reserved.</p>
      </footer>
    </div>
  );
};

