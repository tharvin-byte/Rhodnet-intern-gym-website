import React, { useState } from 'react';
import { ArrowLeft, Mail, KeyRound, CheckCircle2, ArrowRight } from 'lucide-react';
import { motion } from 'motion/react';
import { authService } from '../../services/authService';

interface ForgotPasswordPageProps {
  onNavigateLogin: () => void;
  onNavigateResetPassword: () => void;
  onBackToHome: () => void;
}

export const ForgotPasswordPage: React.FC<ForgotPasswordPageProps> = ({
  onNavigateLogin,
  onNavigateResetPassword,
  onBackToHome,
}) => {
  const [email, setEmail] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);

    try {
      await authService.requestPasswordReset(email);
      setSubmitted(true);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#09090b] text-white flex flex-col justify-between py-8 px-4 sm:px-6 lg:px-8 relative selection:bg-[#f97316] selection:text-black">
      {/* Background glow effects */}
      <div className="fixed inset-0 overflow-hidden pointer-events-none z-0">
        <div className="absolute top-1/4 left-1/2 -translate-x-1/2 w-[500px] h-[300px] bg-[#f97316]/10 rounded-full blur-[140px]" />
      </div>

      <header className="relative z-10 max-w-5xl mx-auto w-full flex items-center justify-between py-2">
        <button
          onClick={onBackToHome}
          className="inline-flex items-center gap-2 text-xs uppercase tracking-wider font-extrabold text-zinc-400 hover:text-white transition-colors cursor-pointer px-3 py-1.5 rounded-full bg-white/5 hover:bg-white/10 border border-white/10"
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

        <div className="w-24" />
      </header>

      <main className="relative z-10 max-w-md mx-auto w-full my-auto py-8">
        <motion.div
          initial={{ opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35 }}
          className="bg-[#121217] rounded-3xl p-7 sm:p-9 border border-white/10 shadow-2xl shadow-black/80"
        >
          <div className="text-center mb-8">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#f97316]/15 border border-[#f97316]/30 text-[#f97316] text-[11px] font-black uppercase tracking-wider mb-3">
              <KeyRound className="w-3 h-3" />
              <span>Password Recovery</span>
            </span>
            <h1 className="text-2xl sm:text-3xl font-black uppercase tracking-tight text-white mb-2">
              Forgot Password
            </h1>
            <p className="text-xs sm:text-sm text-zinc-400">
              Enter your registered client email to receive a single-use secure reset link.
            </p>
          </div>

          {!submitted ? (
            <form onSubmit={handleSubmit} className="space-y-5">
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-zinc-300 mb-1.5">
                  Email Address
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-zinc-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="name@example.com"
                    className="w-full pl-10 pr-4 py-3 bg-zinc-950/80 border border-white/10 focus:border-[#f97316] rounded-xl text-sm text-white placeholder-zinc-600 outline-none"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={isLoading}
                className="w-full py-3.5 rounded-xl bg-[#f97316] hover:bg-[#ea580c] text-black font-black text-xs uppercase tracking-wider transition-all duration-200 cursor-pointer disabled:opacity-50 flex items-center justify-center gap-2 shadow-md shadow-[#f97316]/20"
              >
                {isLoading ? (
                  <span>Dispatching Link...</span>
                ) : (
                  <>
                    <span>Send Reset Instructions</span>
                    <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </button>
            </form>
          ) : (
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              className="space-y-5 text-center"
            >
              <div className="w-12 h-12 rounded-full bg-emerald-500/20 text-emerald-400 mx-auto flex items-center justify-center border border-emerald-500/30">
                <CheckCircle2 className="w-6 h-6" />
              </div>
              <div>
                <h3 className="text-base font-bold text-white mb-2">Instructions Dispatched</h3>
                <p className="text-xs text-zinc-400 leading-relaxed">
                  If an account exists for <span className="text-white font-semibold">{email}</span>, a secure recovery link has been dispatched.
                </p>
              </div>

              {/* Demo environment shortcut */}
              <div className="p-4 rounded-2xl bg-zinc-900 border border-white/10 text-left">
                <span className="text-[10px] font-black uppercase tracking-wider text-[#f97316] block mb-1">
                  Local Demo Environment
                </span>
                <p className="text-xs text-zinc-400 mb-3">
                  In this local test sandbox, you can simulate clicking the email link directly:
                </p>
                <button
                  type="button"
                  onClick={onNavigateResetPassword}
                  className="w-full py-2 px-3 rounded-lg bg-white/10 hover:bg-[#f97316] text-white hover:text-black font-bold text-xs uppercase tracking-wider transition-colors flex items-center justify-center gap-2"
                >
                  <span>Simulate Open Reset Link</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </motion.div>
          )}

          <div className="mt-8 pt-6 border-t border-white/10 text-center">
            <button
              type="button"
              onClick={onNavigateLogin}
              className="text-xs text-zinc-400 hover:text-white transition-colors cursor-pointer"
            >
              ← Back to Member Sign In
            </button>
          </div>
        </motion.div>
      </main>

      <footer className="relative z-10 max-w-5xl mx-auto w-full text-center text-xs text-zinc-500 py-3">
        <p>© {new Date().getFullYear()} FitClub Athletic Facilities.</p>
      </footer>
    </div>
  );
};
