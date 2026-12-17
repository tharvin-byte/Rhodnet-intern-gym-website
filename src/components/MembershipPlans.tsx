import React, { useState } from 'react';
import { Check, ArrowRight, Sparkles, AlertCircle, Dumbbell, Shield, HeartPulse, Award, Bot, MessageSquare } from 'lucide-react';
import { motion } from 'motion/react';
import { PLANS_DATA, SPECIALIZED_PLANS_DATA } from '../data/gymData';
import type { PlanItem } from '../types';
import { useReducedMotion } from '../hooks/useReducedMotion';

interface MembershipPlansProps {
  onViewPlan: (plan: PlanItem) => void;
  onComparePlans: () => void;
  onJoinFitClub?: (planInterest?: string) => void;
  onOpenChatbot?: () => void;
}

export const MembershipPlans: React.FC<MembershipPlansProps> = ({
  onViewPlan,
  onComparePlans,
  onJoinFitClub,
  onOpenChatbot,
}) => {
  const prefersReducedMotion = useReducedMotion();
  const [activeTab, setActiveTab] = useState<'membership' | 'specialized'>('membership');

  const specialtyIcons: Record<string, React.ComponentType<{ className?: string }>> = {
    'prenatal-postnatal': HeartPulse,
    'calisthenics': Dumbbell,
    'active-aging': Shield,
    'competition-prep': Award,
  };

  return (
    <section
      id="plans"
      className="py-20 md:py-32 bg-[#09090b] relative scroll-mt-24"
      aria-labelledby="plans-heading"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">

        {/* Section Heading & Copy */}
        <motion.div
          initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.5 }}
          className="text-center max-w-3xl mx-auto mb-10"
        >
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/5 border border-white/10 text-xs font-bold uppercase tracking-widest text-[#f97316] mb-4">
            <Sparkles className="w-3.5 h-3.5" />
            <span>MEMBERSHIP PLANS &amp; COACHING</span>
          </div>

          <h2
            id="plans-heading"
            className="text-4xl sm:text-5xl md:text-6xl font-black uppercase tracking-tight text-white leading-[1.02] mb-4"
          >
            CHOOSE THE PLAN THAT FITS YOUR GOALS
          </h2>

          <p className="text-base sm:text-lg text-zinc-300 font-normal">
            Flexible memberships and certified specialist coaching programs for every life stage.
          </p>
        </motion.div>

        {/* Chatbot Advisor Callout */}
        <div className="mb-8 max-w-2xl mx-auto flex items-center justify-between p-3.5 rounded-2xl bg-zinc-900/80 border border-[#f97316]/25 shadow-lg">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-xl bg-[#f97316]/20 border border-[#f97316]/30 flex items-center justify-center text-[#f97316] shrink-0">
              <Bot className="w-4 h-4" />
            </div>
            <div>
              <span className="text-xs font-bold text-white block">
                Not sure which plan matches your routine?
              </span>
              <span className="text-[11px] text-zinc-400">
                Ask our Plan Advisor chatbot on the bottom-left for instant advice, plan comparisons, and trial visit bookings.
              </span>
            </div>
          </div>
          {onOpenChatbot && (
            <button
              type="button"
              onClick={onOpenChatbot}
              className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-black bg-[#f97316] hover:bg-[#ea580c] px-3.5 py-1.5 rounded-xl transition-all cursor-pointer shrink-0 shadow-md shadow-[#f97316]/20 ml-2"
            >
              <MessageSquare className="w-3.5 h-3.5" />
              <span>Ask AI</span>
            </button>
          )}
        </div>

        {/* Athletic Pill Tab Switcher */}
        <div className="flex justify-center mb-12">
          <div
            role="tablist"
            aria-label="Plan category switcher"
            className="flex max-w-full overflow-x-auto no-scrollbar p-1 sm:p-1.5 rounded-full bg-[#121217] border border-white/10 backdrop-blur-md shadow-xl"
          >
            <button
              role="tab"
              aria-selected={activeTab === 'membership'}
              onClick={() => setActiveTab('membership')}
              className={`relative px-3.5 sm:px-7 py-2 sm:py-2.5 rounded-full text-[11px] sm:text-sm font-extrabold uppercase tracking-wider transition-colors duration-200 cursor-pointer isolate flex items-center gap-1.5 sm:gap-2 whitespace-nowrap shrink-0 ${
                activeTab === 'membership' ? 'text-black' : 'text-zinc-400 hover:text-white'
              }`}
            >
              {activeTab === 'membership' && (
                <motion.div
                  layoutId={prefersReducedMotion ? undefined : 'planTabIndicator'}
                  className="absolute inset-0 bg-[#f97316] rounded-full shadow-lg shadow-[#f97316]/30 z-0"
                  transition={{ type: 'spring', stiffness: 450, damping: 32 }}
                />
              )}
              <span className="relative z-10">Standard Memberships</span>
              <span className={`hidden sm:inline relative z-10 text-[10px] px-1.5 py-0.5 rounded font-black ${
                activeTab === 'membership' ? 'bg-black/20 text-black' : 'bg-white/10 text-zinc-400'
              }`}>
                3 Tiers
              </span>
            </button>

            <button
              role="tab"
              aria-selected={activeTab === 'specialized'}
              onClick={() => setActiveTab('specialized')}
              className={`relative px-3.5 sm:px-7 py-2 sm:py-2.5 rounded-full text-[11px] sm:text-sm font-extrabold uppercase tracking-wider transition-colors duration-200 cursor-pointer isolate flex items-center gap-1.5 sm:gap-2 whitespace-nowrap shrink-0 ${
                activeTab === 'specialized' ? 'text-black' : 'text-zinc-400 hover:text-white'
              }`}
            >
              {activeTab === 'specialized' && (
                <motion.div
                  layoutId={prefersReducedMotion ? undefined : 'planTabIndicator'}
                  className="absolute inset-0 bg-[#f97316] rounded-full shadow-lg shadow-[#f97316]/30 z-0"
                  transition={{ type: 'spring', stiffness: 450, damping: 32 }}
                />
              )}
              <span className="relative z-10">Specialized Coaching</span>
              <span className={`hidden sm:inline relative z-10 text-[10px] px-1.5 py-0.5 rounded font-black ${
                activeTab === 'specialized' ? 'bg-black/20 text-black' : 'bg-white/10 text-zinc-400'
              }`}>
                4 Programs
              </span>
            </button>
          </div>
        </div>

        {/* Tab 1: Standard Membership Tier Cards */}
        {activeTab === 'membership' && (
          <motion.div
            initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3 }}
          >
            <div className="grid grid-cols-1 md:grid-cols-3 gap-8 items-stretch mb-12">
              {PLANS_DATA.map((plan, idx) => {
                const isPopular = plan.isPopular;

                return (
                  <motion.div
                    key={plan.id}
                    initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: 20 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true }}
                    transition={{ duration: 0.4, delay: prefersReducedMotion ? 0 : idx * 0.1 }}
                    whileHover={prefersReducedMotion ? {} : { y: -6 }}
                    className={`relative rounded-3xl p-8 flex flex-col justify-between transition-all duration-300 ${isPopular
                      ? 'bg-gradient-to-b from-[#181822] via-[#14141c] to-[#101015] border-2 border-[#f97316]/70 shadow-2xl shadow-[#f97316]/15'
                      : 'bg-[#121217] border border-white/10 hover:border-white/25 shadow-xl shadow-black/60'
                      }`}
                  >
                    {/* Restrained 'MOST POPULAR' Badge */}
                    {isPopular && (
                      <div className="absolute -top-3.5 left-1/2 -translate-x-1/2 bg-[#f97316] text-black text-xs font-black uppercase tracking-widest px-4 py-1 rounded-full shadow-lg shadow-[#f97316]/30">
                        MOST POPULAR
                      </div>
                    )}

                    {/* Card Top: Plan Name & Tagline */}
                    <div>
                      <div className="flex items-center justify-between mb-2">
                        <h3 className="text-2xl font-black uppercase tracking-tight text-white font-display">
                          {plan.name}
                        </h3>
                      </div>

                      <p className="text-xs sm:text-sm text-zinc-400 mb-6 min-h-[40px]">
                        {plan.tagline}
                      </p>

                      {/* Pricing Placeholder Notice */}
                      <div className="p-3.5 rounded-xl bg-zinc-950/80 border border-white/5 mb-8">
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-semibold text-zinc-300">Custom Intake Rate</span>
                          <span className="text-[11px] font-bold uppercase tracking-wider text-[#f97316] bg-[#f97316]/15 px-2 py-0.5 rounded">
                            Tiered
                          </span>
                        </div>
                        <p className="text-[11px] text-zinc-400 mt-1 leading-snug">
                          Contact team for active semester/annual rates and seasonal specials.
                        </p>
                      </div>

                      {/* Feature Bullets — strictly aligned with brief */}
                      <div className="space-y-3.5 mb-8">
                        <span className="text-[11px] font-bold uppercase tracking-wider text-zinc-400 block mb-2">
                          Included with this plan:
                        </span>
                        {plan.features.map((feature) => (
                          <div key={feature} className="flex items-center gap-3">
                            <div className={`w-5 h-5 rounded-full flex items-center justify-center shrink-0 ${isPopular ? 'bg-[#f97316] text-black shadow-sm' : 'bg-white/10 text-[#f97316]'
                              }`}>
                              <Check className="w-3.5 h-3.5 stroke-[3]" />
                            </div>
                            <span className="text-sm font-semibold text-zinc-200">{feature}</span>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Card Bottom: CTA Button */}
                    <div className="pt-6 border-t border-white/5">
                      <motion.button
                        whileTap={prefersReducedMotion ? {} : { scale: 0.97 }}
                        whileHover={prefersReducedMotion ? {} : { scale: 1.02 }}
                        onClick={() => onViewPlan(plan)}
                        className={`w-full py-4 rounded-xl font-extrabold text-sm uppercase tracking-wider transition-all duration-200 flex items-center justify-center gap-2 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#f97316] ${isPopular
                          ? 'bg-[#f97316] hover:bg-[#fb923c] text-black shadow-lg shadow-[#f97316]/25'
                          : 'bg-white/10 hover:bg-white/20 text-white border border-white/10 hover:border-white/20'
                          }`}
                        aria-label={`View details for ${plan.name}`}
                      >
                        <span>{plan.ctaText}</span>
                        <ArrowRight className="w-4 h-4" />
                      </motion.button>

                      <span className="block text-[11px] text-zinc-400 text-center mt-3">
                        {plan.recommendedFor}
                      </span>
                    </div>
                  </motion.div>
                );
              })}
            </div>

            {/* Compare Membership Plans & Join FitClub CTA */}
            <div className="flex flex-col sm:flex-row items-center justify-center gap-4 pt-4">
              <motion.button
                whileHover={prefersReducedMotion ? {} : { scale: 1.03 }}
                whileTap={prefersReducedMotion ? {} : { scale: 0.97 }}
                onClick={() => onJoinFitClub?.('Elite Athletic All-Access')}
                className="inline-flex items-center gap-2 text-xs uppercase tracking-wider font-extrabold bg-[#f97316] hover:bg-[#ea580c] text-black px-6 py-3 rounded-full transition-all duration-200 cursor-pointer shadow-lg shadow-[#f97316]/25"
                aria-label="Join FitClub as a member"
              >
                <span>Join FitClub / Get Started</span>
                <ArrowRight className="w-4 h-4" />
              </motion.button>

              <motion.button
                whileHover={prefersReducedMotion ? {} : { scale: 1.03 }}
                whileTap={prefersReducedMotion ? {} : { scale: 0.97 }}
                onClick={onComparePlans}
                className="group inline-flex items-center gap-2 text-xs sm:text-sm font-bold uppercase tracking-wider text-zinc-300 hover:text-white transition-colors cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#f97316] rounded-full px-5 py-2.5 bg-white/5 hover:bg-white/10 border border-white/10"
                aria-label="Compare all membership plans side-by-side"
              >
                <span>Compare Membership Plans</span>
                <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform" />
              </motion.button>
            </div>
          </motion.div>
        )}

        {/* Tab 2: Specialized Coaching Programs (Women's Health, Calisthenics, Longevity, Competition) */}
        {activeTab === 'specialized' && (
          <motion.div
            initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3 }}
          >
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 items-stretch mb-12">
              {SPECIALIZED_PLANS_DATA.map((plan, idx) => {
                const IconComponent = specialtyIcons[plan.id] || Dumbbell;

                return (
                  <motion.div
                    key={plan.id}
                    initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: 20 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true }}
                    transition={{ duration: 0.4, delay: prefersReducedMotion ? 0 : idx * 0.08 }}
                    whileHover={prefersReducedMotion ? {} : { y: -6 }}
                    className="relative rounded-3xl p-6 sm:p-7 bg-[#121217] border border-white/10 hover:border-[#f97316]/50 shadow-xl shadow-black/60 transition-all duration-300 flex flex-col justify-between group"
                  >
                    <div>
                      {/* Specialty Badge & Icon */}
                      <div className="flex items-center justify-between mb-4">
                        <span className="text-[10px] font-black uppercase tracking-wider px-2.5 py-1 rounded-full bg-[#f97316]/15 border border-[#f97316]/30 text-[#f97316]">
                          {plan.specialtyBadge}
                        </span>
                        <div className="w-8 h-8 rounded-lg bg-white/5 text-[#f97316] flex items-center justify-center">
                          <IconComponent className="w-4 h-4" />
                        </div>
                      </div>

                      {/* Program Title */}
                      <h3 className="text-xl font-black uppercase tracking-tight text-white mb-2 leading-tight group-hover:text-[#f97316] transition-colors">
                        {plan.name}
                      </h3>

                      {/* Tagline */}
                      <p className="text-xs text-zinc-400 mb-6 min-h-[36px] leading-relaxed">
                        {plan.tagline}
                      </p>

                      {/* Specialist Intake Tag */}
                      <div className="p-3 rounded-xl bg-zinc-950/80 border border-white/5 mb-6 flex items-center justify-between text-[11px]">
                        <span className="text-zinc-300 font-semibold">Specialist 1-on-1</span>
                        <span className="text-[#f97316] font-bold uppercase tracking-wider bg-[#f97316]/10 px-2 py-0.5 rounded">
                          Certified
                        </span>
                      </div>

                      {/* Feature Bullets */}
                      <div className="space-y-3 mb-6">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-400 block mb-1">
                          Curriculum &amp; Care:
                        </span>
                        {plan.features.map((feature) => (
                          <div key={feature} className="flex items-center gap-2.5">
                            <div className="w-4 h-4 rounded-full bg-[#f97316]/20 text-[#f97316] flex items-center justify-center shrink-0">
                              <Check className="w-3 h-3 stroke-[3]" />
                            </div>
                            <span className="text-xs font-semibold text-zinc-200">{feature}</span>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Bottom Action */}
                    <div className="pt-5 border-t border-white/5">
                      <motion.button
                        whileTap={prefersReducedMotion ? {} : { scale: 0.97 }}
                        whileHover={prefersReducedMotion ? {} : { scale: 1.02 }}
                        onClick={() => onViewPlan(plan)}
                        className="w-full py-3.5 rounded-xl font-extrabold text-xs uppercase tracking-wider bg-white/10 hover:bg-[#f97316] text-white hover:text-black border border-white/10 hover:border-[#f97316] transition-all duration-200 flex items-center justify-center gap-2 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#f97316]"
                        aria-label={`View details for ${plan.name}`}
                      >
                        <span>{plan.ctaText}</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </motion.button>

                      <span className="block text-[10px] text-zinc-400 text-center mt-2.5 leading-snug">
                        {plan.recommendedFor}
                      </span>
                    </div>
                  </motion.div>
                );
              })}
            </div>
          </motion.div>
        )}

        {/* Integrity Notice banner */}
        <div className="mt-8 max-w-xl mx-auto flex items-center justify-center gap-2 text-[11px] text-zinc-400 text-center">
          <AlertCircle className="w-3.5 h-3.5 text-zinc-400 shrink-0" />
          <span>Membership fees and specialist coaching rates are transparently confirmed during enrollment without undisclosed lock-in fees.</span>
        </div>

      </div>
    </section>
  );
};
