import React, { useState } from 'react';
import { ArrowRight, CheckCircle2, AlertTriangle, Mail, MapPin, Clock } from 'lucide-react';
import { motion } from 'motion/react';
import type { ContactFormData } from '../types';
import { useReducedMotion } from '../hooks/useReducedMotion';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { apiClient } from '../services/apiClient';

export const ContactCTA: React.FC = () => {
  const prefersReducedMotion = useReducedMotion();

  const [formData, setFormData] = useState<ContactFormData>({
    fullName: '',
    email: '',
    phone: '',
    goal: 'Weight Loss & Conditioning',
    preferredPlan: 'Premium Plan (Most Popular)',
    message: '',
  });

  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSubmitted, setIsSubmitted] = useState(false);

  const validate = () => {
    const newErrors: Record<string, string> = {};

    if (!formData.fullName.trim()) {
      newErrors.fullName = 'Please enter your full name';
    }

    if (!formData.email.trim()) {
      newErrors.email = 'Please enter your email address';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email.trim())) {
      newErrors.email = 'Please enter a valid email address';
    }

    if (!formData.message.trim()) {
      newErrors.message = 'Please let us know how we can help you';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;

    setIsSubmitting(true);
    try {
      await apiClient.post('/api/public/leads', formData, { skipAuth: true });
      setIsSubmitted(true);
    } catch (err) {
      setErrors((prev) => ({
        ...prev,
        message: err instanceof Error ? err.message : 'Unable to send inquiry right now.',
      }));
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleReset = () => {
    setFormData({
      fullName: '',
      email: '',
      phone: '',
      goal: 'Weight Loss & Conditioning',
      preferredPlan: 'Premium Plan (Most Popular)',
      message: '',
    });
    setErrors({});
    setIsSubmitted(false);
  };

  return (
    <section
      id="contact"
      className="py-20 md:py-32 bg-gradient-to-b from-[#0c0c0f] to-[#09090b] border-t border-white/10 relative overflow-hidden scroll-mt-24"
      aria-labelledby="contact-heading"
    >
      {/* Subtle ambient spotlight */}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[750px] h-[380px] bg-[#f97316]/12 blur-[150px] pointer-events-none rounded-full" />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
        
        {/* Headings */}
        <motion.div
          initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.5 }}
          className="text-center max-w-3xl mx-auto mb-16"
        >
          <h2
            id="contact-heading"
            className="text-4xl sm:text-6xl md:text-7xl font-black uppercase tracking-tight text-white leading-[0.95] mb-4"
          >
            <span className="block text-zinc-400">READY TO START?</span>
            <span className="block text-white">YOUR FITNESS JOURNEY STARTS HERE.</span>
          </h2>

          <p className="text-base sm:text-xl text-zinc-300 font-normal max-w-2xl mx-auto leading-relaxed">
            Have questions about membership or training? Talk to our team to find the right starting point.
          </p>
        </motion.div>

        {/* Two Column Layout: Gym Desk Info & Functional Form */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start max-w-6xl mx-auto">
          
          {/* Left Column: Direct Consultation Perks & Operational Notice */}
          <motion.div
            initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, x: -20 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.5 }}
            className="lg:col-span-5 bg-[#121217] border border-white/10 p-8 rounded-3xl flex flex-col justify-between shadow-xl"
          >
            <div>
              <span className="text-xs font-bold uppercase tracking-widest text-[#f97316] block mb-2">
                Personalized Intake
              </span>
              <h3 className="text-2xl font-bold uppercase text-white tracking-tight mb-4">
                What to Expect at FitClub
              </h3>
              <p className="text-sm text-zinc-300 leading-relaxed mb-6">
                When you connect with our coaches, we do not push generic templates. We assess your joint mobility, training history, and lifestyle schedule to recommend the best plan for you.
              </p>

              <div className="space-y-4 mb-8">
                <div className="flex items-start gap-3">
                  <div className="w-8 h-8 rounded-lg bg-[#f97316]/15 border border-[#f97316]/30 flex items-center justify-center shrink-0 mt-0.5">
                    <CheckCircle2 className="w-4 h-4 text-[#f97316]" />
                  </div>
                  <div>
                    <h4 className="text-sm font-bold text-white uppercase">Movement & Goals Assessment</h4>
                    <p className="text-xs text-zinc-400">A 20-minute movement screen to safeguard joints before heavy load.</p>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <div className="w-8 h-8 rounded-lg bg-[#f97316]/15 border border-[#f97316]/30 flex items-center justify-center shrink-0 mt-0.5">
                    <CheckCircle2 className="w-4 h-4 text-[#f97316]" />
                  </div>
                  <div>
                    <h4 className="text-sm font-bold text-white uppercase">Facility Tour & Equipment Test</h4>
                    <p className="text-xs text-zinc-400">Walk the floor, test our competition barbells and meet coaches.</p>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <div className="w-8 h-8 rounded-lg bg-[#f97316]/15 border border-[#f97316]/30 flex items-center justify-center shrink-0 mt-0.5">
                    <CheckCircle2 className="w-4 h-4 text-[#f97316]" />
                  </div>
                  <div>
                    <h4 className="text-sm font-bold text-white uppercase">Transparent Rate Confirmation</h4>
                    <p className="text-xs text-zinc-400">Exact monthly and multi-month options with zero hidden activation fees.</p>
                  </div>
                </div>
              </div>
            </div>

            {/* Gym Operational Placeholders */}
            <div className="p-4 rounded-2xl bg-zinc-950/80 border border-white/5 space-y-2 text-xs text-zinc-400">
              <div className="flex items-center gap-2 text-zinc-300 font-semibold">
                <MapPin className="w-4 h-4 text-[#f97316] shrink-0" />
                <span>FitClub Central Facility [Configuration Placeholder]</span>
              </div>
              <div className="flex items-center gap-2">
                <Clock className="w-4 h-4 text-zinc-400 shrink-0" />
                <span>Operating Hours: 5:00 AM – 11:00 PM Daily (24/7 Keycard Member Access)</span>
              </div>
              <div className="flex items-center gap-2">
                <Mail className="w-4 h-4 text-zinc-400 shrink-0" />
                <span>Front Desk: desk@fitclubgym.com [Pending Verification]</span>
              </div>
            </div>
          </motion.div>

          {/* Right Column: Functional Contact / Enquiry Form */}
          <motion.div
            initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, x: 20 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.5 }}
            className="lg:col-span-7 bg-[#141419] border border-white/10 p-8 sm:p-10 rounded-3xl shadow-2xl shadow-black/80"
          >
            {isSubmitted ? (
              <div className="text-center py-12 px-4 animate-in fade-in duration-300" role="status" aria-live="polite">
                <div className="w-16 h-16 rounded-full bg-[#f97316]/20 border border-[#f97316] text-[#f97316] flex items-center justify-center mx-auto mb-6">
                  <CheckCircle2 className="w-8 h-8" />
                </div>
                <h3 className="text-2xl sm:text-3xl font-black uppercase text-white mb-2">
                  Enquiry Received!
                </h3>
                <p className="text-zinc-300 max-w-md mx-auto text-sm leading-relaxed mb-8">
                  Thank you, <strong className="text-white">{formData.fullName}</strong>. Your message regarding the{' '}
                  <strong className="text-[#f97316]">{formData.preferredPlan}</strong> has been logged. Our coaching team will reach out to you within 24 hours.
                </p>
                <motion.button
                  whileHover={prefersReducedMotion ? {} : { scale: 1.02 }}
                  whileTap={prefersReducedMotion ? {} : { scale: 0.98 }}
                  onClick={handleReset}
                  className="px-6 py-3 rounded-xl bg-white/10 hover:bg-white/20 text-white font-bold text-xs uppercase tracking-wider transition-colors cursor-pointer"
                >
                  Submit Another Inquiry
                </motion.button>
              </div>
            ) : (
              <form onSubmit={handleSubmit} noValidate className="space-y-5">
                <div className="border-b border-white/10 pb-4 mb-2">
                  <span className="text-xs font-bold uppercase tracking-widest text-[#f97316] block">
                    Direct Inquiry Form
                  </span>
                  <h3 className="text-xl sm:text-2xl font-black uppercase text-white tracking-tight">
                    Contact Our Team
                  </h3>
                </div>

                {/* Name */}
                <div>
                  <Label htmlFor="fullName" className="text-xs font-bold uppercase tracking-wider text-zinc-300 mb-1.5 block">
                    Full Name <span className="text-[#f97316]">*</span>
                  </Label>
                  <Input
                    id="fullName"
                    type="text"
                    value={formData.fullName}
                    onChange={(e) => setFormData({ ...formData, fullName: e.target.value })}
                    placeholder="e.g. Alex Morgan"
                    className={`bg-zinc-950/80 border-white/10 text-white placeholder:text-zinc-500 focus-visible:ring-[#f97316] focus-visible:border-[#f97316]/50 rounded-xl h-12 ${
                      errors.fullName ? 'border-red-500/80 aria-[invalid]:ring-red-500/30' : ''
                    }`}
                    aria-invalid={!!errors.fullName}
                    aria-describedby={errors.fullName ? 'name-error' : undefined}
                  />
                  {errors.fullName && (
                    <p id="name-error" className="text-xs text-red-400 mt-1 flex items-center gap-1">
                      <AlertTriangle className="w-3.5 h-3.5" />
                      {errors.fullName}
                    </p>
                  )}
                </div>

                {/* Email & Phone Grid */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="email" className="text-xs font-bold uppercase tracking-wider text-zinc-300 mb-1.5 block">
                      Email Address <span className="text-[#f97316]">*</span>
                    </Label>
                    <Input
                      id="email"
                      type="email"
                      value={formData.email}
                      onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                      placeholder="alex@example.com"
                      className={`bg-zinc-950/80 border-white/10 text-white placeholder:text-zinc-500 focus-visible:ring-[#f97316] focus-visible:border-[#f97316]/50 rounded-xl h-12 ${
                        errors.email ? 'border-red-500/80' : ''
                      }`}
                      aria-invalid={!!errors.email}
                      aria-describedby={errors.email ? 'email-error' : undefined}
                    />
                    {errors.email && (
                      <p id="email-error" className="text-xs text-red-400 mt-1 flex items-center gap-1">
                        <AlertTriangle className="w-3.5 h-3.5" />
                        {errors.email}
                      </p>
                    )}
                  </div>

                  <div>
                    <Label htmlFor="phone" className="text-xs font-bold uppercase tracking-wider text-zinc-300 mb-1.5 block">
                      Phone Number (Optional)
                    </Label>
                    <Input
                      id="phone"
                      type="tel"
                      value={formData.phone}
                      onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                      placeholder="+1 (555) 000-0000"
                      className="bg-zinc-950/80 border-white/10 text-white placeholder:text-zinc-500 focus-visible:ring-[#f97316] focus-visible:border-[#f97316]/50 rounded-xl h-12"
                    />
                  </div>
                </div>

                {/* Goal & Plan Choice Grid — native selects styled to match */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="goal" className="text-xs font-bold uppercase tracking-wider text-zinc-300 mb-1.5 block">
                      Primary Fitness Goal
                    </Label>
                    <select
                      id="goal"
                      value={formData.goal}
                      onChange={(e) => setFormData({ ...formData, goal: e.target.value })}
                      className="w-full px-4 py-3 rounded-xl bg-zinc-950/80 border border-white/10 text-white text-sm focus:outline-none focus:ring-2 focus:ring-[#f97316] transition-all"
                    >
                      <option value="Weight Loss & Conditioning">Weight Loss &amp; Conditioning</option>
                      <option value="Hypertrophy & Muscle Gain">Hypertrophy &amp; Muscle Gain</option>
                      <option value="Strength & Powerlifting">Strength &amp; Powerlifting</option>
                      <option value="Cardiovascular & Athletic Fitness">Athletic Performance &amp; Longevity</option>
                      <option value="General Health / Starting Out">General Health / Starting Out</option>
                    </select>
                  </div>

                  <div>
                    <Label htmlFor="plan" className="text-xs font-bold uppercase tracking-wider text-zinc-300 mb-1.5 block">
                      Plan of Interest
                    </Label>
                    <select
                      id="plan"
                      value={formData.preferredPlan}
                      onChange={(e) => setFormData({ ...formData, preferredPlan: e.target.value })}
                      className="w-full px-4 py-3 rounded-xl bg-zinc-950/80 border border-white/10 text-white text-sm focus:outline-none focus:ring-2 focus:ring-[#f97316] transition-all"
                    >
                      <optgroup label="Standard Memberships" className="bg-[#121217] text-[#f97316] font-bold">
                        <option value="Basic Plan" className="text-white font-normal">Basic Plan (Equipment Access)</option>
                        <option value="Premium Plan (Most Popular)" className="text-white font-normal">Premium Plan (Most Popular)</option>
                        <option value="Elite Plan" className="text-white font-normal">Elite Plan (Dedicated Coach)</option>
                      </optgroup>
                      <optgroup label="Specialized Coaching Programs" className="bg-[#121217] text-[#f97316] font-bold">
                        <option value="Prenatal & Postnatal Coaching" className="text-white font-normal">Prenatal &amp; Postnatal Coaching</option>
                        <option value="Calisthenics & Bodyweight Mastery" className="text-white font-normal">Calisthenics &amp; Bodyweight Mastery</option>
                        <option value="Active Aging & Longevity (50+)" className="text-white font-normal">Active Aging &amp; Longevity (50+)</option>
                        <option value="Competition & Athlete Peaking" className="text-white font-normal">Competition &amp; Athlete Peaking</option>
                      </optgroup>
                      <option value="Need Advice" className="text-zinc-300">Not Sure Yet — Need Guidance</option>
                    </select>
                  </div>
                </div>

                {/* Message */}
                <div>
                  <Label htmlFor="message" className="text-xs font-bold uppercase tracking-wider text-zinc-300 mb-1.5 block">
                    Your Questions or Schedule Notes <span className="text-[#f97316]">*</span>
                  </Label>
                  <Textarea
                    id="message"
                    rows={3}
                    value={formData.message}
                    onChange={(e) => setFormData({ ...formData, message: e.target.value })}
                    placeholder="Tell us about your routine, any previous injuries, or preferred time for a consultation."
                    className={`bg-zinc-950/80 border-white/10 text-white placeholder:text-zinc-500 focus-visible:ring-[#f97316] focus-visible:border-[#f97316]/50 rounded-xl resize-none ${
                      errors.message ? 'border-red-500/80' : ''
                    }`}
                    aria-invalid={!!errors.message}
                    aria-describedby={errors.message ? 'message-error' : undefined}
                  />
                  {errors.message && (
                    <p id="message-error" className="text-xs text-red-400 mt-1 flex items-center gap-1">
                      <AlertTriangle className="w-3.5 h-3.5" />
                      {errors.message}
                    </p>
                  )}
                </div>

                {/* Submit Button */}
                <Button
                  type="submit"
                  disabled={isSubmitting}
                  className="w-full h-14 rounded-xl bg-[#f97316] hover:bg-[#fb923c] text-black font-extrabold text-sm uppercase tracking-wider transition-all duration-200 flex items-center justify-center gap-2 shadow-lg shadow-[#f97316]/25 disabled:opacity-50 cursor-pointer"
                  aria-label="Submit message to FitClub team"
                >
                  {isSubmitting ? (
                    <span>Transmitting inquiry...</span>
                  ) : (
                    <>
                      <span>Contact Our Team</span>
                      <ArrowRight className="w-4 h-4" />
                    </>
                  )}
                </Button>
              </form>
            )}
          </motion.div>

        </div>

      </div>
    </section>
  );
};
