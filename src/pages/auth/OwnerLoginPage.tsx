import React, { useState } from 'react';
import { ArrowLeft, Lock, Mail, Building2, AlertCircle, Sparkles, ArrowRight, Eye, EyeOff, Loader2 } from 'lucide-react';
import { motion } from 'motion/react';
import { authService, DEMO_OWNER } from '../../services/authService';

interface OwnerLoginPageProps {
  onSuccess?: () => void;
  onBackToRoles: () => void;
  onBackToHome: () => void;
  onSwitchToClientLogin: () => void;
  onSwitchToTrainerLogin: () => void;
  onNavigateForgotPassword?: () => void;
  returnUrl?: string;
}

export const OwnerLoginPage: React.FC<OwnerLoginPageProps> = ({
  onSuccess,
  onBackToRoles,
  onBackToHome,
  onSwitchToClientLogin,
  onSwitchToTrainerLogin,
  onNavigateForgotPassword,
  returnUrl,
}) => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !password) return;
    setIsLoading(true);
    setErrorMessage(null);

    try {
      await authService.login(email, password, 'OWNER');
      onSuccess?.();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Invalid credentials. Please verify your credentials.';
      setErrorMessage(msg);
    } finally {
      setIsLoading(false);
    }
  };

  const handleDemoLogin = async () => {
    setIsLoading(true);
    setErrorMessage(null);
    try {
      await authService.login(DEMO_OWNER.email, 'demo', 'OWNER');
      onSuccess?.();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Demo sign-in failed.';
      setErrorMessage(msg);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#09090b] text-white flex flex-col justify-between py-6 sm:py-8 px-4 sm:px-6 lg:px-8 relative selection:bg-[#f97316] selection:text-black overflow-x-clip">
      {/* Background glow effects */}
      <div className="fixed inset-0 overflow-hidden pointer-events-none z-0">
        <div className="absolute top-1/4 left-1/2 -translate-x-1/2 w-[min(600px,95vw)] h-[350px] bg-amber-500/10 rounded-full blur-[140px]" />
        <div className="absolute top-10 right-10 w-72 h-72 bg-[#f97316]/5 rounded-full blur-[100px]" />
      </div>

      {/* Top Header Bar */}
      <header className="relative z-10 max-w-5xl mx-auto w-full flex items-center justify-between gap-2 py-2">
        <div className="flex items-center gap-2 shrink-0">
          <button
            onClick={onBackToRoles}
            className="inline-flex items-center gap-1.5 text-[11px] sm:text-xs uppercase tracking-wider font-extrabold text-zinc-400 hover:text-white transition-colors cursor-pointer px-2.5 sm:px-3 py-1.5 rounded-full bg-white/5 hover:bg-white/10 border border-white/10 whitespace-nowrap"
          >
            <ArrowLeft className="w-3.5 h-3.5 shrink-0" />
            <span className="sm:hidden">Roles</span>
            <span className="hidden sm:inline">Change Role</span>
          </button>
          <button
            onClick={onBackToHome}
            className="hidden sm:inline-flex items-center gap-1.5 text-xs uppercase tracking-wider font-medium text-zinc-500 hover:text-zinc-300 transition-colors cursor-pointer px-2.5 py-1"
          >
            <span>Home</span>
          </button>
        </div>

        <div className="flex items-center gap-1.5 sm:gap-2 select-none shrink-0">
          <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-lg bg-gradient-to-br from-[#f97316] via-[#ea580c] to-amber-600 flex items-center justify-center text-black font-black text-sm sm:text-base shadow-md shadow-[#f97316]/25">
            FC
          </div>
          <span className="text-base sm:text-xl font-black tracking-wider text-white">
            FIT<span className="text-[#f97316]">CLUB</span>
          </span>
        </div>

        <div className="flex items-center justify-end shrink-0">
          <span className="text-[10px] font-black uppercase tracking-wider text-amber-400 bg-amber-500/10 px-2 sm:px-2.5 py-1 rounded-full border border-amber-500/20 whitespace-nowrap shadow-sm">
            Owner Portal
          </span>
        </div>
      </header>

      {/* Form Container */}
      <main className="relative z-10 max-w-md mx-auto w-full my-auto py-8">
        <motion.div
          initial={{ opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3 }}
          className="bg-[#121217] border border-white/10 rounded-3xl p-6 sm:p-8 shadow-2xl relative overflow-hidden"
        >
          {/* Top amber accent bar */}
          <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-amber-600 via-amber-500 to-[#f97316]" />

          <div className="text-center mb-6">
            <div className="w-12 h-12 rounded-2xl bg-amber-500/15 border border-amber-500/30 flex items-center justify-center text-amber-400 mx-auto mb-3 shadow-md">
              <Building2 className="w-6 h-6" />
            </div>
            <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-amber-500/10 border border-amber-500/20 text-[10px] font-black uppercase tracking-widest text-amber-400 mb-1">
              <Sparkles className="w-2.5 h-2.5" /> Executive Portal • Live Operations
            </div>
            <h1 className="text-2xl sm:text-3xl font-black uppercase tracking-tight text-white mt-1 mb-1 font-teko">
              Gym Owner Login
            </h1>
            <p className="text-xs text-zinc-400">
              Multi-branch operations, real-time revenue analytics, staff payroll & facility telemetry.
            </p>
            {returnUrl && (
              <div className="mt-2 text-[11px] text-amber-400 bg-amber-500/10 py-1 px-2.5 rounded-lg border border-amber-500/20 inline-block">
                Sign in to continue to owner workspace
              </div>
            )}
          </div>

          {/* Quick Demo Login Option */}
          <div className="mb-5 p-3.5 rounded-2xl bg-gradient-to-br from-amber-500/10 via-amber-950/20 to-zinc-900 border border-amber-500/30 shadow-inner">
            <div className="flex items-center justify-between mb-2">
              <span className="text-[11px] font-black uppercase tracking-wider text-amber-400 flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-amber-400" /> Executive Quick Demo
              </span>
              <span className="text-[9px] font-bold text-zinc-400 bg-white/5 px-2 py-0.5 rounded border border-white/10">
                Elena Rostova
              </span>
            </div>
            <p className="text-xs text-zinc-300 mb-3">
              1-Click authenticated sign-in as Gym Owner to inspect multi-branch operations, finances, and staff.
            </p>
            <button
              type="button"
              disabled={isLoading}
              onClick={handleDemoLogin}
              className="w-full py-2.5 px-3 rounded-xl bg-amber-500 hover:bg-amber-400 text-black font-extrabold uppercase text-xs tracking-wider transition-all duration-150 flex items-center justify-center gap-2 cursor-pointer shadow-md shadow-amber-500/25 active:scale-[0.98] disabled:opacity-50"
            >
              {isLoading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin text-black" />
                  <span>Verifying Executive Session...</span>
                </>
              ) : (
                <>
                  <span>1-Click Executive Demo Login</span>
                  <ArrowRight className="w-4 h-4 text-black" />
                </>
              )}
            </button>
          </div>

          {/* Error Alert if triggered */}
          {errorMessage && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              className="mb-5 p-3.5 rounded-xl bg-red-950/60 border border-red-500/40 text-red-300 text-xs flex items-start gap-2.5"
            >
              <AlertCircle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
              <div className="leading-relaxed flex-1">
                {errorMessage}
              </div>
            </motion.div>
          )}

          {/* Owner Login Form */}
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label htmlFor="owner-login-email" className="block text-xs font-bold uppercase tracking-wider text-zinc-300 mb-1.5">
                Executive Email or Facility ID
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-zinc-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  id="owner-login-email"
                  type="text"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="owner@fitclub.com"
                  className="w-full pl-10 pr-4 py-3 bg-zinc-950/80 border border-white/10 focus:border-amber-400 focus:ring-1 focus:ring-amber-400 rounded-xl text-sm text-white placeholder-zinc-600 outline-none transition-colors"
                />
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label htmlFor="owner-login-password" className="text-xs font-bold uppercase tracking-wider text-zinc-300">
                  Password
                </label>
                <button
                  type="button"
                  onClick={onNavigateForgotPassword || onBackToHome}
                  className="text-xs text-amber-400 hover:text-amber-300 font-semibold transition-colors cursor-pointer"
                >
                  Forgot password?
                </button>
              </div>
              <div className="relative">
                <Lock className="w-4 h-4 text-zinc-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  id="owner-login-password"
                  type={showPassword ? 'text' : 'password'}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••••••"
                  className="w-full pl-10 pr-11 py-3 bg-zinc-950/80 border border-white/10 focus:border-amber-400 focus:ring-1 focus:ring-amber-400 rounded-xl text-sm text-white placeholder-zinc-600 outline-none transition-colors"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-white transition-colors cursor-pointer"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <div className="flex items-center justify-between pt-1">
              <label className="flex items-center gap-2 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                  className="w-4 h-4 rounded bg-zinc-950 border-white/20 text-amber-500 focus:ring-amber-500 focus:ring-offset-0 focus:ring-1"
                />
                <span className="text-xs text-zinc-400">Remember session</span>
              </label>

              <span className="text-[11px] text-zinc-500">Hardware 2FA active</span>
            </div>

            <button
              type="submit"
              disabled={isLoading}
              className="w-full py-3.5 px-4 rounded-xl bg-amber-500 hover:bg-amber-400 text-black font-black uppercase text-xs tracking-wider transition-all duration-200 cursor-pointer flex items-center justify-center gap-2 shadow-lg shadow-amber-500/20 mt-2 active:scale-[0.99] disabled:opacity-50"
            >
              {isLoading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin text-black" />
                  <span>Signing In...</span>
                </>
              ) : (
                <>
                  <span>Sign In as Gym Owner</span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </form>

          {/* Cross Role Links */}
          <div className="mt-6 pt-5 border-t border-white/10 space-y-2 text-center text-xs text-zinc-400">
            <div>
              Looking for client workouts?{' '}
              <button
                type="button"
                onClick={onSwitchToClientLogin}
                className="text-[#f97316] font-bold hover:underline transition-colors cursor-pointer"
              >
                Continue as Client →
              </button>
            </div>
            <div>
              Staff coaching portal?{' '}
              <button
                type="button"
                onClick={onSwitchToTrainerLogin}
                className="text-amber-400 font-bold hover:underline transition-colors cursor-pointer"
              >
                Continue as Trainer →
              </button>
            </div>
          </div>
        </motion.div>
      </main>

      {/* Footer Support Info */}
      <footer className="relative z-10 max-w-5xl mx-auto w-full text-center text-xs text-zinc-500 py-2">
        <p>FitClub Executive Operations Management • Multi-Branch Governance Platform</p>
      </footer>
    </div>
  );
};
