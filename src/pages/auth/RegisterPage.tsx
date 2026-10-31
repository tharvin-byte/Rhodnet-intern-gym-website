import React, { useState } from 'react';
import { ArrowLeft, UserCheck, UserPlus, Mail, Lock, Phone, User, Hash, AlertCircle, CheckCircle2, ArrowRight } from 'lucide-react';
import { motion } from 'motion/react';
import { authService } from '../../services/authService';

interface RegisterPageProps {
  onSuccess: () => void;
  onNavigateLogin: () => void;
  onBackToHome: () => void;
  initialPlanInterest?: string;
}

export const RegisterPage: React.FC<RegisterPageProps> = ({
  onSuccess,
  onNavigateLogin,
  onBackToHome,
  initialPlanInterest,
}) => {
  const [tab, setTab] = useState<'new_visitor' | 'activate_member'>('new_visitor');

  // Form State - New Visitor
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [phone, setPhone] = useState('');
  const [planInterest, setPlanInterest] = useState(initialPlanInterest || 'Elite Athletic All-Access');
  const [agreedTerms, setAgreedTerms] = useState(false);

  // Form State - Existing Member Activation
  const [memberNumber, setMemberNumber] = useState('');
  const [activationEmail, setActivationEmail] = useState('');

  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  // Handle New Visitor Registration
  const handleRegisterVisitor = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    if (!agreedTerms) {
      setErrorMessage('Please accept the membership terms and conditions to proceed.');
      return;
    }
    if (password.length < 6) {
      setErrorMessage('Password must be at least 6 characters long.');
      return;
    }

    setIsLoading(true);
    try {
      const res = await authService.register({
        name,
        email,
        password,
        phone,
        preferredPlan: planInterest,
      });
      setSuccessMessage(res.message);
      setTimeout(() => {
        onSuccess();
      }, 700);
    } catch (err: unknown) {
      if (err instanceof Error) {
        setErrorMessage(err.message);
      } else {
        setErrorMessage('Failed to register account. Please check your inputs.');
      }
    } finally {
      setIsLoading(false);
    }
  };

  // Handle Existing Member Online Activation
  const handleActivateMember = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    if (!memberNumber.trim() || !activationEmail.trim()) {
      setErrorMessage('Please enter both your member ID and the email associated with your gym record.');
      return;
    }

    setIsLoading(true);
    try {
      const res = await authService.activateExistingMember(memberNumber, activationEmail);
      setSuccessMessage(res.message);
      setTimeout(() => {
        onSuccess();
      }, 700);
    } catch (err: unknown) {
      if (err instanceof Error) {
        setErrorMessage(err.message);
      } else {
        setErrorMessage('Failed to link membership record.');
      }
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#09090b] text-white flex flex-col justify-between py-8 px-4 sm:px-6 lg:px-8 relative selection:bg-[#f97316] selection:text-black">
      {/* Background glow effects */}
      <div className="fixed inset-0 overflow-hidden pointer-events-none z-0">
        <div className="absolute top-1/4 left-1/2 -translate-x-1/2 w-[600px] h-[350px] bg-[#f97316]/10 rounded-full blur-[140px]" />
        <div className="absolute top-10 right-10 w-72 h-72 bg-amber-500/5 rounded-full blur-[100px]" />
      </div>

      {/* Top Header Bar */}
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

      {/* Container */}
      <main className="relative z-10 max-w-lg mx-auto w-full my-auto py-6">
        <motion.div
          initial={{ opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35 }}
          className="bg-[#121217] rounded-3xl p-7 sm:p-9 border border-white/10 shadow-2xl shadow-black/80"
        >
          {/* Header Title */}
          <div className="text-center mb-6">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#f97316]/15 border border-[#f97316]/30 text-[#f97316] text-[11px] font-black uppercase tracking-wider mb-2">
              <UserCheck className="w-3 h-3" />
              <span>Client Enrollment</span>
            </span>
            <h1 className="text-2xl sm:text-3xl font-black uppercase tracking-tight text-white mb-2">
              Join FitClub
            </h1>
            <p className="text-xs sm:text-sm text-zinc-400">
              Create your online member profile or link an existing gym membership ID.
            </p>
          </div>

          {/* Mode Switcher Tabs */}
          <div className="grid grid-cols-2 gap-1.5 p-1 bg-zinc-950/80 rounded-2xl border border-white/10 mb-6">
            <button
              type="button"
              onClick={() => {
                setTab('new_visitor');
                setErrorMessage(null);
                setSuccessMessage(null);
              }}
              className={`py-2.5 px-3 rounded-xl text-xs font-black uppercase tracking-wider transition-all flex items-center justify-center gap-2 cursor-pointer ${
                tab === 'new_visitor'
                  ? 'bg-[#f97316] text-black shadow-md shadow-[#f97316]/20'
                  : 'text-zinc-400 hover:text-white'
              }`}
            >
              <UserPlus className="w-3.5 h-3.5" />
              <span>New Visitor</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setTab('activate_member');
                setErrorMessage(null);
                setSuccessMessage(null);
              }}
              className={`py-2.5 px-3 rounded-xl text-xs font-black uppercase tracking-wider transition-all flex items-center justify-center gap-2 cursor-pointer ${
                tab === 'activate_member'
                  ? 'bg-[#f97316] text-black shadow-md shadow-[#f97316]/20'
                  : 'text-zinc-400 hover:text-white'
              }`}
            >
              <UserCheck className="w-3.5 h-3.5" />
              <span>Activate Member ID</span>
            </button>
          </div>

          {/* Error & Success Alerts */}
          {errorMessage && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              className="mb-5 p-3.5 rounded-xl bg-red-950/60 border border-red-500/40 text-red-300 text-xs flex items-start gap-2.5"
            >
              <AlertCircle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
              <div className="leading-relaxed">{errorMessage}</div>
            </motion.div>
          )}

          {successMessage && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              className="mb-5 p-3.5 rounded-xl bg-emerald-950/60 border border-emerald-500/40 text-emerald-300 text-xs flex items-start gap-2.5"
            >
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
              <div className="leading-relaxed">{successMessage}</div>
            </motion.div>
          )}

          {/* Tab 1: New Visitor Registration */}
          {tab === 'new_visitor' && (
            <form onSubmit={handleRegisterVisitor} className="space-y-4">
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-zinc-300 mb-1">
                  Full Name
                </label>
                <div className="relative">
                  <User className="w-4 h-4 text-zinc-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g. Jordan Miller"
                    className="w-full pl-10 pr-4 py-2.5 bg-zinc-950/80 border border-white/10 focus:border-[#f97316] rounded-xl text-sm text-white placeholder-zinc-600 outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-zinc-300 mb-1">
                  Email Address
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-zinc-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="jordan@example.com"
                    className="w-full pl-10 pr-4 py-2.5 bg-zinc-950/80 border border-white/10 focus:border-[#f97316] rounded-xl text-sm text-white placeholder-zinc-600 outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-zinc-300 mb-1">
                    Password
                  </label>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-zinc-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="password"
                      required
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Min 6 chars"
                      className="w-full pl-10 pr-4 py-2.5 bg-zinc-950/80 border border-white/10 focus:border-[#f97316] rounded-xl text-sm text-white placeholder-zinc-600 outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-zinc-300 mb-1">
                    Phone (Optional)
                  </label>
                  <div className="relative">
                    <Phone className="w-4 h-4 text-zinc-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="tel"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="+1 (555) 000-0000"
                      className="w-full pl-10 pr-4 py-2.5 bg-zinc-950/80 border border-white/10 focus:border-[#f97316] rounded-xl text-sm text-white placeholder-zinc-600 outline-none"
                    />
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-zinc-300 mb-1">
                  Membership Tier Interest
                </label>
                <select
                  value={planInterest}
                  onChange={(e) => setPlanInterest(e.target.value)}
                  className="w-full px-3 py-2.5 bg-zinc-950/80 border border-white/10 focus:border-[#f97316] rounded-xl text-xs text-white outline-none"
                >
                  <option value="Basic Independent Access">Basic Independent Access</option>
                  <option value="Premium Guided Progression">Premium Guided Progression</option>
                  <option value="Elite Athletic All-Access">Elite Athletic All-Access</option>
                  <option value="Specialized: Prenatal & Postnatal">Specialized: Prenatal &amp; Postnatal</option>
                  <option value="Specialized: Calisthenics Strength">Specialized: Calisthenics Strength</option>
                  <option value="Specialized: Active Aging & Joint Longevity">Specialized: Active Aging &amp; Joint Longevity</option>
                  <option value="Specialized: Competitive Athlete Prep">Specialized: Competitive Athlete Prep</option>
                </select>
              </div>

              <div className="pt-1">
                <label className="flex items-start gap-2.5 cursor-pointer text-xs text-zinc-400 select-none">
                  <input
                    type="checkbox"
                    checked={agreedTerms}
                    onChange={(e) => setAgreedTerms(e.target.checked)}
                    className="mt-0.5 rounded accent-[#f97316]"
                  />
                  <span>
                    I agree to FitClub facility safety protocols, membership terms, and privacy notice. Public registration grants client access.
                  </span>
                </label>
              </div>

              <button
                type="submit"
                disabled={isLoading}
                className="w-full py-3.5 mt-3 rounded-xl bg-[#f97316] hover:bg-[#ea580c] text-black font-black text-xs uppercase tracking-wider transition-all duration-200 cursor-pointer disabled:opacity-50 flex items-center justify-center gap-2 shadow-md shadow-[#f97316]/25"
              >
                {isLoading ? (
                  <span>Enrolling...</span>
                ) : (
                  <>
                    <span>Create Client Account</span>
                    <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </button>
            </form>
          )}

          {/* Tab 2: Existing Member Activation */}
          {tab === 'activate_member' && (
            <form onSubmit={handleActivateMember} className="space-y-4">
              <div className="p-3.5 rounded-2xl bg-zinc-950/90 border border-white/5 text-xs text-zinc-400 leading-relaxed mb-4">
                <p className="font-bold text-zinc-200 mb-1 flex items-center gap-1.5">
                  <Hash className="w-3.5 h-3.5 text-[#f97316]" />
                  Already a FitClub Gym Member?
                </p>
                Enter your physical Member Card ID and the primary email registered at the front desk to activate your client portal login without creating a duplicate record.
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-zinc-300 mb-1">
                  Member ID Number
                </label>
                <div className="relative">
                  <Hash className="w-4 h-4 text-zinc-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    required
                    value={memberNumber}
                    onChange={(e) => setMemberNumber(e.target.value)}
                    placeholder="e.g. FC-10244 or FC-99120"
                    className="w-full pl-10 pr-4 py-2.5 bg-zinc-950/80 border border-white/10 focus:border-[#f97316] rounded-xl text-sm text-white placeholder-zinc-600 outline-none uppercase"
                  />
                </div>
                <div className="flex items-center gap-2 mt-1.5 text-[11px] text-zinc-500">
                  <span>Demo Unactivated IDs:</span>
                  <button
                    type="button"
                    onClick={() => {
                      setMemberNumber('FC-10244');
                      setActivationEmail('sarah.j@example.com');
                    }}
                    className="text-[#f97316] underline hover:text-[#ea580c] cursor-pointer"
                  >
                    FC-10244 (Sarah J.)
                  </button>
                  <span>•</span>
                  <button
                    type="button"
                    onClick={() => {
                      setMemberNumber('FC-99120');
                      setActivationEmail('david.miller@example.com');
                    }}
                    className="text-[#f97316] underline hover:text-[#ea580c] cursor-pointer"
                  >
                    FC-99120 (David M.)
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-zinc-300 mb-1">
                  Registered Email Address
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-zinc-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="email"
                    required
                    value={activationEmail}
                    onChange={(e) => setActivationEmail(e.target.value)}
                    placeholder="sarah.j@example.com"
                    className="w-full pl-10 pr-4 py-2.5 bg-zinc-950/80 border border-white/10 focus:border-[#f97316] rounded-xl text-sm text-white placeholder-zinc-600 outline-none"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={isLoading}
                className="w-full py-3.5 mt-3 rounded-xl bg-white/10 hover:bg-[#f97316] text-white hover:text-black font-black text-xs uppercase tracking-wider transition-all duration-200 cursor-pointer disabled:opacity-50 flex items-center justify-center gap-2 border border-white/15 hover:border-transparent"
              >
                {isLoading ? (
                  <span>Verifying Membership...</span>
                ) : (
                  <>
                    <span>Verify &amp; Activate Portal</span>
                    <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </button>
            </form>
          )}

          {/* Footer Back to Login */}
          <div className="mt-8 pt-6 border-t border-white/10 text-center">
            <p className="text-xs text-zinc-400">
              Already have an active login?{' '}
              <button
                type="button"
                onClick={onNavigateLogin}
                className="text-[#f97316] font-bold hover:underline cursor-pointer ml-1"
              >
                Member Sign In
              </button>
            </p>
          </div>
        </motion.div>
      </main>

      {/* Footer Info */}
      <footer className="relative z-10 max-w-5xl mx-auto w-full text-center text-xs text-zinc-500 py-3">
        <p>© {new Date().getFullYear()} FitClub Athletic Facilities. Client role authorization strictly enforced.</p>
      </footer>
    </div>
  );
};