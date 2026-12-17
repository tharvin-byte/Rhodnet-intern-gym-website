import React, { useState } from 'react';
import { ArrowLeft, Lock, Mail, CheckCircle2, AlertCircle, Sparkles, ArrowRight, Shield, Dumbbell, Eye, EyeOff } from 'lucide-react';
import { motion } from 'motion/react';
import { authService, DEMO_TRAINER } from '../../services/authService';

interface TrainerLoginPageProps {
  onSuccess: () => void;
  onNavigateForgotPassword: () => void;
  onBackToRoles: () => void;
  onBackToHome: () => void;
  onSwitchToClientLogin: () => void;
  returnUrl?: string;
}

export const TrainerLoginPage: React.FC<TrainerLoginPageProps> = ({
  onSuccess,
  onNavigateForgotPassword,
  onBackToRoles,
  onBackToHome,
  onSwitchToClientLogin,
  returnUrl,
}) => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setIsLoading(true);

    try {
      // Strictly enforce TRAINER role authentication
      await authService.login(email, password, 'TRAINER');
      onSuccess();
    } catch (err: unknown) {
      if (err instanceof Error) {
        setErrorMessage(err.message);
      } else {
        setErrorMessage('Trainer authentication failed. Please verify staff credentials.');
      }
    } finally {
      setIsLoading(false);
    }
  };

  const handleTrainerDemoLogin = async () => {
    setEmail(DEMO_TRAINER.email);
    setPassword('Password123!');
    setErrorMessage(null);
    setIsLoading(true);

    try {
      await authService.login(DEMO_TRAINER.email, 'Password123!', 'TRAINER');
      onSuccess();
    } catch (err: unknown) {
      if (err instanceof Error) {
        setErrorMessage(err.message);
      }
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#09090b] text-white flex flex-col justify-between py-6 sm:py-8 px-4 sm:px-6 lg:px-8 relative selection:bg-[#f97316] selection:text-black overflow-x-clip">
      {/* Background glow effects */}
      <div className="fixed inset-0 overflow-hidden pointer-events-none z-0">
        <div className="absolute top-1/4 left-1/2 -translate-x-1/2 w-[min(600px,95vw)] h-[350px] bg-[#f97316]/10 rounded-full blur-[140px]" />
        <div className="absolute top-10 right-10 w-72 h-72 bg-amber-500/5 rounded-full blur-[100px]" />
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
          <span className="text-[10px] font-black uppercase tracking-wider text-[#f97316] bg-[#f97316]/10 px-2 sm:px-2.5 py-1 rounded-full border border-[#f97316]/20 whitespace-nowrap shadow-sm">
            Staff Portal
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
          {/* Top orange accent bar */}
          <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-amber-500 via-[#f97316] to-orange-600" />

          <div className="text-center mb-6">
            <div className="w-12 h-12 rounded-2xl bg-[#f97316]/15 border border-[#f97316]/30 flex items-center justify-center text-[#f97316] mx-auto mb-3 shadow-md">
              <Dumbbell className="w-6 h-6" />
            </div>
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#f97316]/10 border border-[#f97316]/25 text-[10px] font-black uppercase tracking-widest text-[#f97316] mb-1">
              Certified Staff Workspace
            </span>
            <h1 className="text-2xl sm:text-3xl font-black uppercase tracking-tight text-white mt-1 mb-1 font-teko">
              Trainer Sign In
            </h1>
            <p className="text-xs text-zinc-400">
              Access coaching prescriptions, athlete rosters, assessments and scheduling.
            </p>
            {returnUrl && (
              <div className="mt-2 text-[11px] text-[#f97316] bg-[#f97316]/10 py-1 px-2.5 rounded-lg border border-[#f97316]/20 inline-block">
                Sign in to continue to your requested trainer page
              </div>
            )}
          </div>

          {/* Quick Demo Login Preset Banner */}
          <div className="mb-6 p-4 rounded-2xl bg-gradient-to-br from-zinc-900 to-[#18181f] border border-[#f97316]/30 shadow-inner space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-zinc-200 flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-[#f97316]" />
                Fast Staff Testing
              </span>
              <span className="text-[10px] font-extrabold uppercase tracking-wider text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded border border-emerald-500/20">
                Ready to Test
              </span>
            </div>

            <button
              type="button"
              onClick={handleTrainerDemoLogin}
              disabled={isLoading}
              className="w-full py-2.5 px-3.5 rounded-xl bg-[#f97316]/15 hover:bg-[#f97316]/25 border border-[#f97316]/40 active:scale-[0.98] text-left transition-all duration-150 flex items-center justify-between cursor-pointer group disabled:opacity-50"
            >
              <div>
                <span className="text-[11px] font-black uppercase tracking-wider text-[#f97316] flex items-center gap-1.5">
                  <Shield className="w-3.5 h-3.5 text-[#f97316]" /> Coach Demo
                </span>
                <span className="text-[10px] text-zinc-300 block">
                  Coach Marcus Vance (Head Performance Coach)
                </span>
              </div>
              <ArrowRight className="w-3.5 h-3.5 text-[#f97316] group-hover:translate-x-1 transition-transform" />
            </button>
          </div>

          {/* Divider */}
          <div className="relative flex items-center justify-center mb-6">
            <div className="border-t border-white/10 w-full" />
            <span className="bg-[#121217] px-3 text-[11px] font-bold uppercase tracking-wider text-zinc-500 shrink-0">
              or enter staff credentials
            </span>
            <div className="border-t border-white/10 w-full" />
          </div>

          {/* Error Alert */}
          {errorMessage && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              className="mb-5 p-3.5 rounded-xl bg-red-950/60 border border-red-500/40 text-red-300 text-xs flex items-start gap-2.5"
            >
              <AlertCircle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
              <div className="leading-relaxed flex-1">
                {errorMessage}
                {errorMessage.includes('Client Portal') && (
                  <div className="mt-1.5">
                    <button
                      type="button"
                      onClick={onSwitchToClientLogin}
                      className="text-[#f97316] font-bold underline hover:text-white transition-colors"
                    >
                      Switch to Client Login →
                    </button>
                  </div>
                )}
              </div>
            </motion.div>
          )}

          {/* Trainer Login Form */}
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label htmlFor="trainer-login-email" className="block text-xs font-bold uppercase tracking-wider text-zinc-300 mb-1.5">
                Staff Email or Username
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-zinc-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  id="trainer-login-email"
                  type="text"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="marcus.vance@fitclub.com"
                  className="w-full pl-10 pr-4 py-3 bg-zinc-950/80 border border-white/10 focus:border-[#f97316] focus:ring-1 focus:ring-[#f97316] rounded-xl text-sm text-white placeholder-zinc-600 outline-none transition-colors"
                />
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label htmlFor="trainer-login-password" className="block text-xs font-bold uppercase tracking-wider text-zinc-300">
                  Password
                </label>
                <button
                  type="button"
                  onClick={onNavigateForgotPassword}
                  className="text-xs text-[#f97316] hover:text-[#ea580c] transition-colors cursor-pointer font-medium"
                >
                  Forgot password?
                </button>
              </div>
              <div className="relative">
                <Lock className="w-4 h-4 text-zinc-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  id="trainer-login-password"
                  type={showPassword ? 'text' : 'password'}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••••••"
                  className="w-full pl-10 pr-10 py-3 bg-zinc-950/80 border border-white/10 focus:border-[#f97316] focus:ring-1 focus:ring-[#f97316] rounded-xl text-sm text-white placeholder-zinc-600 outline-none transition-colors"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 text-zinc-500 hover:text-zinc-300 cursor-pointer"
                  title={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {/* Remember Me Option */}
            <div className="flex items-center justify-between text-xs pt-1">
              <label className="flex items-center gap-2 text-zinc-400 select-none cursor-pointer">
                <input
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                  className="rounded border-white/20 bg-black text-[#f97316] focus:ring-0"
                />
                <span>Remember this terminal</span>
              </label>
            </div>

            <button
              type="submit"
              disabled={isLoading}
              className="w-full py-3.5 mt-2 rounded-xl bg-[#f97316] hover:bg-[#ea580c] text-black font-black text-xs uppercase tracking-wider transition-all duration-200 cursor-pointer disabled:opacity-50 flex items-center justify-center gap-2 shadow-lg shadow-[#f97316]/20"
            >
              {isLoading ? (
                <span>Authenticating Staff...</span>
              ) : (
                <>
                  <span>Sign In to Trainer Workspace</span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </form>

          {/* Admin Notice */}
          <div className="mt-8 pt-5 border-t border-white/10 text-center">
            <p className="text-[11px] text-zinc-500 leading-relaxed">
              Trainer and coach credentials are authorized by gym administration. Need access? Contact your facility management.
            </p>
          </div>
        </motion.div>
      </main>

      {/* Footer Info */}
      <footer className="relative z-10 max-w-5xl mx-auto w-full text-center text-xs text-zinc-500 py-3">
        <div className="flex items-center justify-center gap-2 mb-1">
          <CheckCircle2 className="w-3.5 h-3.5 text-zinc-500" />
          <span>Staff session encryption active · Certified coaching access</span>
        </div>
        <p>© {new Date().getFullYear()} FitClub Athletic Facilities. Trainer portal access only.</p>
      </footer>
    </div>
  );
};

