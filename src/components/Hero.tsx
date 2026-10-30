import React from 'react';
import { ArrowRight, CheckCircle2, Shield, Dumbbell, Award, Flame } from 'lucide-react';
import { motion, type Variants } from 'motion/react';
import { HERO_DATA } from '../data/gymData';
import { useReducedMotion } from '../hooks/useReducedMotion';

interface HeroProps {
  onContactClick: () => void;
  onExplorePlans: () => void;
}

export const Hero: React.FC<HeroProps> = ({ onContactClick, onExplorePlans }) => {
  const prefersReducedMotion = useReducedMotion();

  const trustIcons = [Award, Dumbbell, CheckCircle2];

  const containerVariants: Variants = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: {
        staggerChildren: prefersReducedMotion ? 0 : 0.12,
        delayChildren: 0.1,
      },
    },
  };

  const itemVariants: Variants = {
    hidden: { opacity: prefersReducedMotion ? 1 : 0, y: prefersReducedMotion ? 0 : 20 },
    visible: {
      opacity: 1,
      y: 0,
      transition: { duration: 0.5, ease: 'easeOut' },
    },
  };

  return (
    <section
      id="home"
      className="relative min-h-[92vh] flex items-center pt-28 pb-16 md:pt-36 md:pb-24 overflow-hidden scroll-mt-24"
      aria-label="FitClub Gym Hero"
    >
      {/* Background ambient lighting */}
      <div className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[650px] h-[380px] bg-[#f97316]/12 blur-[140px] pointer-events-none rounded-full" />
      <div className="absolute -bottom-24 -left-20 w-80 h-80 bg-zinc-800/30 blur-[110px] pointer-events-none rounded-full" />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 w-full relative z-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-8 items-center">
          
          {/* Left Column: Copy & Actions */}
          <motion.div
            variants={containerVariants}
            initial="hidden"
            animate="visible"
            className="lg:col-span-7 flex flex-col justify-center"
          >
            {/* Eyebrow */}
            <motion.div variants={itemVariants}>
              <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/5 border border-white/10 w-fit mb-6 backdrop-blur-md shadow-sm">
                <Flame className="w-4 h-4 text-[#f97316]" />
                <span className="text-xs sm:text-sm font-black uppercase tracking-widest text-[#f97316]">
                  {HERO_DATA.eyebrow}
                </span>
              </div>
            </motion.div>

            {/* Split Headline */}
            <motion.div variants={itemVariants}>
              <h1 className="text-5xl sm:text-7xl lg:text-8xl font-black uppercase tracking-tight text-white leading-[0.92] mb-6">
                <span className="block text-white drop-shadow-md">{HERO_DATA.headlineLine1}</span>
                <span className="block text-transparent bg-clip-text bg-gradient-to-r from-[#f97316] via-[#fb923c] to-amber-200">
                  {HERO_DATA.headlineLine2}
                </span>
              </h1>
            </motion.div>

            {/* Supporting Copy */}
            <motion.div variants={itemVariants}>
              <p className="text-lg sm:text-xl text-zinc-300 max-w-xl font-normal leading-relaxed mb-8">
                {HERO_DATA.supportingCopy}
              </p>
            </motion.div>

            {/* Actions */}
            <motion.div variants={itemVariants}>
              <div className="flex flex-wrap items-center gap-4 mb-12">
                <motion.button
                  whileHover={prefersReducedMotion ? {} : { scale: 1.03 }}
                  whileTap={prefersReducedMotion ? {} : { scale: 0.97 }}
                  onClick={onContactClick}
                  className="group inline-flex items-center gap-3 bg-[#f97316] hover:bg-[#fb923c] text-black font-extrabold text-base px-8 py-4 rounded-xl shadow-lg shadow-[#f97316]/25 hover:shadow-[#f97316]/40 transition-all duration-200 cursor-pointer"
                  aria-label="Contact Us to start your fitness journey"
                >
                  <span>{HERO_DATA.primaryCtaText}</span>
                  <ArrowRight className="w-5 h-5 group-hover:translate-x-1.5 transition-transform" />
                </motion.button>

                <motion.button
                  whileHover={prefersReducedMotion ? {} : { scale: 1.02 }}
                  whileTap={prefersReducedMotion ? {} : { scale: 0.98 }}
                  onClick={onExplorePlans}
                  className="inline-flex items-center gap-2 bg-zinc-900/80 hover:bg-zinc-800 text-zinc-200 hover:text-white font-bold text-base px-6 py-4 rounded-xl border border-white/10 hover:border-white/25 transition-all duration-200 cursor-pointer"
                  aria-label="View membership plans"
                >
                  <span>Explore Plans</span>
                </motion.button>
              </div>
            </motion.div>

            {/* Three Concise Trust / Benefit Points */}
            <motion.div variants={itemVariants}>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-8 border-t border-white/10">
                {HERO_DATA.trustPoints.map((point, idx) => {
                  const IconComponent = trustIcons[idx] || Shield;
                  return (
                    <div key={point.title} className="flex items-start gap-3 group">
                      <div className="w-8 h-8 rounded-lg bg-[#f97316]/15 border border-[#f97316]/30 flex items-center justify-center shrink-0 mt-0.5 group-hover:bg-[#f97316] group-hover:text-black transition-colors">
                        <IconComponent className="w-4 h-4 text-[#f97316] group-hover:text-black transition-colors" />
                      </div>
                      <div>
                        <h2 className="text-sm font-bold uppercase tracking-wide text-white">{point.title}</h2>
                        <p className="text-xs text-zinc-400 leading-snug mt-0.5">{point.desc}</p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </motion.div>
          </motion.div>

          {/* Right Column: Impactful Gym Media Showcase with Motion Reveal */}
          <motion.div
            initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.7, delay: 0.2, ease: [0.22, 1, 0.36, 1] }}
            className="lg:col-span-5 relative"
          >
            <div className="relative mx-auto max-w-md lg:max-w-none">
              
              {/* Outer decorative card frame */}
              <div className="relative rounded-3xl overflow-hidden border border-white/15 bg-zinc-900 shadow-2xl shadow-black/90 aspect-[4/5] group">
                
                {/* Gym Photography */}
                <img
                  src="https://images.unsplash.com/photo-1534438327276-14e5300c3a48?auto=format&fit=crop&w=1200&q=85"
                  alt="High intensity coaching and modern lifting equipment in FitClub facility"
                  className="w-full h-full object-cover object-center group-hover:scale-105 transition-transform duration-700 ease-out"
                  loading="eager"
                  fetchPriority="high"
                />

                {/* Subtle dark gradient overlay to ensure UI elements contrast */}
                <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/25 to-transparent pointer-events-none" />

                {/* Live Facility Badge floating over visual */}
                <div className="absolute top-4 right-4 bg-black/80 backdrop-blur-md border border-white/15 px-3 py-1.5 rounded-full flex items-center gap-2 shadow-lg">
                  <span className="w-2 h-2 rounded-full bg-[#f97316] animate-pulse"></span>
                  <span className="text-xs font-bold uppercase tracking-wider text-zinc-200">Facility Open</span>
                </div>

                {/* Floating Metric Card at bottom */}
                <div className="absolute bottom-4 left-4 right-4 bg-zinc-950/85 backdrop-blur-md border border-white/15 p-4 rounded-2xl flex items-center justify-between shadow-xl">
                  <div>
                    <span className="text-[11px] font-bold uppercase tracking-wider text-[#f97316]">Member Result Baseline</span>
                    <p className="text-white font-extrabold text-sm sm:text-base">Coaching + Nutrition + Consistency</p>
                  </div>
                  <div className="text-right">
                    <span className="text-xl sm:text-2xl font-black text-white font-display">100%</span>
                    <span className="block text-[10px] text-zinc-400 uppercase tracking-wider">Accountability</span>
                  </div>
                </div>

              </div>

              {/* Decorative background glow behind image */}
              <div className="absolute -bottom-6 -right-6 -z-10 w-48 h-48 bg-[#f97316]/20 rounded-3xl blur-3xl pointer-events-none" />
            </div>
          </motion.div>

        </div>
      </div>
    </section>
  );
};
