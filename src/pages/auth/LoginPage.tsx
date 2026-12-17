import React, { useState } from 'react';
import { ArrowLeft, Lock, Mail, CheckCircle2, AlertCircle, Sparkles, ArrowRight, UserCheck, Eye, EyeOff } from 'lucide-react';
import { motion } from 'motion/react';
import { authService, DEMO_CLIENT } from '../../services/authService';

interface LoginPageProps {
  onSuccess: () => void;
  onNavigateRegister: () => void;
  onNavigateForgotPassword: () => void;
  onBackToHome: () => void;
  onBackToRoles?: () => void;
  onSwitchToTrainerLogin?: () => void;
  returnUrl?: string;
}

export const LoginPage: React.FC<LoginPageProps> = ({
  onSuccess,
  onNavigateRegister,
  onNavigateForgotPassword,
  onBackToHome,
  onBackToRoles,
  onSwitchToTrainerLogin,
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
      // Enforce CLIENT role authentication
      await authService.login(email, password, 'CLIENT');
      onSuccess();
    } catch (err: unknown) {
      if (err instanceof Error) {
        setErrorMessage(err.message);
      } else {
        setErrorMessage('Authentication failed. Please check your credentials.');
      }
    } finally {
      setIsLoading(false);
    }
  };

  const handleDemoLogin = async () => {
    setEmail(DEMO_CLIENT.email);
    setPassword('Password123!');
    setErrorMessage(null);
    setIsLoading(true);

    try {
      await authService.login(DEMO_CLIENT.email, 'Password123!', 'CLIENT');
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
        <div className="absolute top-10 left-10 w-72 h-72 bg-amber-500/5 rounded-full blur-[100px]" />
      </div>

      {/* Top Header Bar */}
      <header className="relative z-10 max-w-5xl mx-auto w-full flex items-center justify-between gap-2 py-2">
        <div className="flex items-center gap-2 shrink-0">
          {onBackToRoles && (
            <button
              onClick={onBackToRoles}
              className="inline-flex items-center gap-1.5 text-[11px] sm:text-xs uppercase tracking-wider font-extrabold text-zinc-400 hover:text-white transition-colors cursor-pointer px-2.5 sm:px-3 py-1.5 rounded-full bg-white/5 hover:bg-white/10 border border-white/10 whitespace-nowrap"
            >
              <ArrowLeft className="w-3.5 h-3.5 shrink-0" />
              <span className="sm:hidden">Roles</span>
              <span className="hidden sm:inline">Change Role</span>
            </button>
          )}
          <button
            onClick={onBackToHome}
            className={`${onBackToRoles ? 'hidden sm:inline-flex' : 'inline-flex'} items-center gap-1.5 text-xs uppercase tracking-wider font-medium text-zinc-400 hover:text-white transition-colors cursor-pointer px-3 py-1.5 rounded-full bg-white/5 hover:bg-white/10 border border-white/10 whitespace-nowrap`}
          >
            <ArrowLeft className="w-3.5 h-3.5 sm:hidden" />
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
          <span className="text-[10px] font-black uppercase tracking-wider text-emerald-400 bg-emerald-500/10 px-2 sm:px-2.5 py-1 rounded-full border border-emerald-500/20 whitespace-nowrap shadow-sm">
            Member Portal
          </span>
        </div>
      </header>

      {/* Form Container */}
      <main className="relative z-10 max-w-md mx-auto w-full my-auto py-8">
        <motion.div
          initial={{ opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35 }}
          className="bg-[#121217] rounded-3xl p-7 sm:p-9 border border-white/10 shadow-2xl shadow-black/80 relative overflow-hidden"
        >
          {/* Top accent bar */}
          <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-orange-600 via-[#f97316] to-amber-500" />

          {/* Card Header */}
          <div className="text-center mb-6">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#f97316]/15 border border-[#f97316]/30 text-[#f97316] text-[11px] font-black uppercase tracking-wider mb-3">
              <Lock className="w-3 h-3" />
              <span>FitClub Member Access</span>
            </span>
            <h1 className="text-2xl sm:text-3xl font-black uppercase tracking-tight text-white mb-2 font-teko">
              Member Sign In
            </h1>
            <p className="text-xs sm:text-sm text-zinc-400">
              Access your workouts, membership status, progress metrics, and bookings.
            </p>
            {returnUrl && (
              <div className="mt-2 text-[11px] text-[#f97316] bg-[#f97316]/10 py-1 px-2.5 rounded-lg border border-[#f97316]/20 inline-block">
                Sign in to continue to your requested page
              </div>
            )}
          </div>

          {/* Quick Demo Login Preset Banner */}
          <div className="mb-6 p-4 rounded-2xl bg-gradient-to-br from-zinc-900 to-[#18181f] border border-[#f97316]/30 shadow-inner space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-zinc-200 flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-[#f97316]" />
                Fast Member Testing
              </span>
              <span className="text-[10px] font-extrabold uppercase tracking-wider text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded border border-emerald-500/20">
                Ready to Test
              </span>
            </div>

            <button
              type="button"
              onClick={handleDemoLogin}
              disabled={isLoading}
              className="w-full py-2.5 px-3.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 active:scale-[0.98] text-left transition-all duration-150 flex items-center justify-between cursor-pointer group disabled:opacity-50"
            >
              <div>
                <span className="text-[11px] font-black uppercase tracking-wider text-white group-hover:text-[#f97316] transition-colors flex items-center gap-1.5">
                  <UserCheck className="w-3.5 h-3.5 text-[#f97316]" /> 1-Click Demo Login
                </span>
                <span className="text-[10px] text-zinc-400 block">
                  Alex Morgan (Elite Member · FC-84920)
                </span>
              </div>
              <ArrowRight className="w-3.5 h-3.5 text-zinc-500 group-hover:text-white group-hover:translate-x-1 transition-all" />
            </button>
          </div>

          {/* Divider */}
          <div className="relative flex items-center justify-center mb-6">
            <div className="border-t border-white/10 w-full" />
            <span className="bg-[#121217] px-3 text-[11px] font-bold uppercase tracking-wider text-zinc-500 shrink-0">
              or enter credentials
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
                {errorMessage.includes('Trainer Portal') && onSwitchToTrainerLogin && (
                  <div className="mt-1.5">
                    <button
                      type="button"
                      onClick={onSwitchToTrainerLogin}
                      className="text-[#f97316] font-bold underline hover:text-white transition-colors"
                    >
                      Switch to Trainer Login →
                    </button>
                  </div>
                )}
              </div>
            </motion.div>
          )}

          {/* Standard Login Form */}
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label htmlFor="login-email" className="block text-xs font-bold uppercase tracking-wider text-zinc-300 mb-1.5">
                Email Address
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-zinc-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  id="login-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="alex.morgan@fitclub.com"
                  className="w-full pl-10 pr-4 py-3 bg-zinc-950/80 border border-white/10 focus:border-[#f97316] focus:ring-1 focus:ring-[#f97316] rounded-xl text-sm text-white placeholder-zinc-600 outline-none transition-colors"
                />
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label htmlFor="login-password" className="block text-xs font-bold uppercase tracking-wider text-zinc-300">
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
                  id="login-password"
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
              className="w-full py-3.5 mt-2 rounded-xl bg-white/10 hover:bg-[#f97316] text-white hover:text-black font-black text-xs uppercase tracking-wider transition-all duration-200 cursor-pointer disabled:opacity-50 flex items-center justify-center gap-2 border border-white/15 hover:border-transparent shadow-lg"
            >
              {isLoading ? (
                <span>Authenticating Member...</span>
              ) : (
                <>
                  <span>Sign In to Member Portal</span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </form>

          {/* Footer Link to Register */}
          <div className="mt-8 pt-6 border-t border-white/10 text-center">
            <p className="text-xs text-zinc-400">
              Need an account or have a gym membership?{' '}
              <button
                type="button"
                onClick={onNavigateRegister}
                className="text-[#f97316] font-bold hover:underline cursor-pointer ml-1"
              >
                Join or Activate Member Login
              </button>
            </p>
          </div>
        </motion.div>
      </main>

      {/* Footer Info */}
      <footer className="relative z-10 max-w-5xl mx-auto w-full text-center text-xs text-zinc-500 py-3">
        <div className="flex items-center justify-center gap-2 mb-1">
          <CheckCircle2 className="w-3.5 h-3.5 text-zinc-500" />
          <span>Encrypted 256-bit member session security</span>
        </div>
        <p>© {new Date().getFullYear()} FitClub Athletic Facilities. Client portal access only.</p>
      </footer>
    </div>
  );
};
