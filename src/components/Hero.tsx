import React, { useRef, useState, useEffect } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  Shield,
  Dumbbell,
  Award,
  Flame,
  Play,
  Pause,
  Star,
  ChevronRight,
} from 'lucide-react';
import {
  motion,
  useMotionTemplate,
  useMotionValue,
  useSpring,
  useTransform,
  type Variants,
} from 'motion/react';
import { HERO_DATA } from '../data/gymData';
import { useReducedMotion } from '../hooks/useReducedMotion';

interface HeroProps {
  onContactClick: () => void;
  onExplorePlans: () => void;
}

const EDITORIAL_PILLARS = [
  { code: '01', label: 'Personal Coaching' },
  { code: '02', label: 'Group Classes & Booking' },
  { code: '03', label: 'Health Assessments' },
  { code: '04', label: 'Member Portal & AI Advisor' },
];

const EMBER_PARTICLES = [
  { left: '8%', top: '76%', size: 5, dur: '7.5s', delay: '0s' },
  { left: '24%', top: '84%', size: 4, dur: '9.2s', delay: '1.6s' },
  { left: '44%', top: '72%', size: 6, dur: '8.4s', delay: '3.1s' },
  { left: '62%', top: '82%', size: 4, dur: '7.8s', delay: '0.9s' },
  { left: '84%', top: '78%', size: 5, dur: '8.8s', delay: '2.4s' },
  { left: '92%', top: '64%', size: 3, dur: '6.9s', delay: '4.0s' },
];

const HeroMetricCounter: React.FC<{ value: string; disabled: boolean }> = ({ value, disabled }) => {
  const match = value.match(/^(\d+)(%|\+|\/7)$/);
  const target = match ? Number(match[1]) : null;
  const suffix = match ? match[2] : '';

  const [displayNum, setDisplayNum] = useState<number>(() =>
    disabled || target === null ? (target ?? 0) : 0
  );

  useEffect(() => {
    if (disabled || target === null) return;
    const duration = 900;
    let intervalId = 0;

    const delayTimer = window.setTimeout(() => {
      const startTime = performance.now();
      intervalId = window.setInterval(() => {
        const progress = Math.min((performance.now() - startTime) / duration, 1);
        const eased = 1 - Math.pow(1 - progress, 3);
        setDisplayNum(Math.round(eased * target));
        if (progress >= 1) {
          window.clearInterval(intervalId);
        }
      }, 16);
    }, 100);

    return () => {
      window.clearTimeout(delayTimer);
      window.clearInterval(intervalId);
    };
  }, [target, disabled]);

  if (target === null) {
    return <>{value}</>;
  }

  return (
    <>
      {disabled ? target : displayNum}
      {suffix}
    </>
  );
};

export const Hero: React.FC<HeroProps> = ({ onContactClick, onExplorePlans }) => {
  const prefersReducedMotion = useReducedMotion();
  const sectionRef = useRef<HTMLElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [isVideoReady, setIsVideoReady] = useState(false);
  const [isVideoPlaying, setIsVideoPlaying] = useState(!prefersReducedMotion);
  const [activePillar, setActivePillar] = useState(0);

  // Smooth cursor-tracking ambient spotlight across the Hero stage
  const pointerX = useMotionValue(50);
  const pointerY = useMotionValue(35);
  const smoothPointerX = useSpring(pointerX, { stiffness: 120, damping: 24, mass: 0.5 });
  const smoothPointerY = useSpring(pointerY, { stiffness: 120, damping: 24, mass: 0.5 });
  const cursorSpotlightBg = useMotionTemplate`radial-gradient(520px circle at ${smoothPointerX}% ${smoothPointerY}%, rgba(249, 115, 22, 0.14), rgba(251, 146, 60, 0.04) 42%, transparent 72%)`;

  // Smooth 3D spring tilt on the Double-Bezel video showcase
  const cardTiltX = useMotionValue(0);
  const cardTiltY = useMotionValue(0);
  const smoothRotateX = useSpring(useTransform(cardTiltY, [-0.5, 0.5], [5, -5]), {
    stiffness: 180,
    damping: 22,
  });
  const smoothRotateY = useSpring(useTransform(cardTiltX, [-0.5, 0.5], [-6, 6]), {
    stiffness: 180,
    damping: 22,
  });

  const trustIcons = [Award, Dumbbell, CheckCircle2];

  useEffect(() => {
    const vid = videoRef.current;
    if (!vid) return;
    if (prefersReducedMotion) {
      vid.pause();
      return;
    }
    vid.muted = true;
    void vid
      .play()
      .then(() => setIsVideoPlaying(true))
      .catch(() => setIsVideoPlaying(false));
  }, [prefersReducedMotion]);

  // Continuous cycling ember highlight across bottom editorial pillars (01 -> 04)
  useEffect(() => {
    if (prefersReducedMotion) return;
    const interval = window.setInterval(() => {
      setActivePillar((prev) => (prev + 1) % EDITORIAL_PILLARS.length);
    }, 2600);
    return () => window.clearInterval(interval);
  }, [prefersReducedMotion]);

  const handleStageMouseMove = (e: React.MouseEvent<HTMLElement>) => {
    if (prefersReducedMotion || !sectionRef.current) return;
    const rect = sectionRef.current.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return;
    pointerX.set(((e.clientX - rect.left) / rect.width) * 100);
    pointerY.set(((e.clientY - rect.top) / rect.height) * 100);
  };

  const handleCardMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (prefersReducedMotion) return;
    const rect = e.currentTarget.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return;
    cardTiltX.set((e.clientX - rect.left) / rect.width - 0.5);
    cardTiltY.set((e.clientY - rect.top) / rect.height - 0.5);
  };

  const handleCardMouseLeave = () => {
    cardTiltX.set(0);
    cardTiltY.set(0);
  };

  const handleTogglePlayback = () => {
    const vid = videoRef.current;
    if (!vid) return;
    if (vid.paused) {
      vid.muted = true;
      void vid
        .play()
        .then(() => setIsVideoPlaying(true))
        .catch(() => undefined);
    } else {
      vid.pause();
      setIsVideoPlaying(false);
    }
  };

  const containerVariants: Variants = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: {
        staggerChildren: prefersReducedMotion ? 0 : 0.09,
        delayChildren: 0.05,
      },
    },
  };

  const itemVariants: Variants = {
    hidden: {
      opacity: prefersReducedMotion ? 1 : 0,
      y: prefersReducedMotion ? 0 : 22,
    },
    visible: {
      opacity: 1,
      y: 0,
      transition: { duration: 0.65, ease: [0.16, 1, 0.3, 1] },
    },
  };

  const headlineLineVariants: Variants = {
    hidden: {
      y: prefersReducedMotion ? '0%' : '110%',
      opacity: prefersReducedMotion ? 1 : 0,
      rotate: prefersReducedMotion ? 0 : 1.5,
    },
    visible: (custom: number) => ({
      y: '0%',
      opacity: 1,
      rotate: 0,
      transition: {
        duration: 0.78,
        delay: prefersReducedMotion ? 0 : 0.08 + custom * 0.14,
        ease: [0.16, 1, 0.3, 1],
      },
    }),
  };

  return (
    <section
      ref={sectionRef}
      id="home"
      onMouseMove={handleStageMouseMove}
      className="hero-stage flex flex-col justify-between pt-24 pb-6 sm:pt-28 sm:pb-8 lg:pt-[4.5rem] lg:pb-3.5 overflow-hidden scroll-mt-24"
      aria-label="FitClub Gym Hero"
    >
      {/* Hero-scoped atmosphere layers (pointer-events-none so text selection is never blocked) */}
      <div className="hero-grid" aria-hidden="true" />
      <div className="hero-grain" aria-hidden="true" />
      <div className="hero-spotlight" aria-hidden="true" />

      {/* Interactive Cursor-Tracking Warm Spotlight */}
      {!prefersReducedMotion && (
        <motion.div
          className="absolute inset-0 pointer-events-none z-0"
          style={{ background: cursorSpotlightBg }}
          aria-hidden="true"
        />
      )}

      {/* Subtle Rising Ambient Ember Sparks */}
      {!prefersReducedMotion && (
        <div className="absolute inset-0 overflow-hidden pointer-events-none z-0" aria-hidden="true">
          {EMBER_PARTICLES.map((p, index) => (
            <span
              key={index}
              className="hero-ember-particle"
              style={
                {
                  left: p.left,
                  top: p.top,
                  width: `${p.size}px`,
                  height: `${p.size}px`,
                  '--dur': p.dur,
                  '--delay': p.delay,
                } as React.CSSProperties
              }
            />
          ))}
        </div>
      )}

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 w-full relative z-10 flex-1 flex items-center">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 lg:gap-10 items-center w-full">
          {/* =================================================================
              LEFT COLUMN: LUXURY ATHLETIC TYPOGRAPHY, ISLAND CTAs & TRUST RAIL
             ================================================================= */}
          <motion.div
            variants={containerVariants}
            initial="hidden"
            animate="visible"
            className="lg:col-span-7 flex flex-col justify-center"
          >
            {/* Eyebrow & Live Athlete Rating Pill */}
            <motion.div variants={itemVariants} className="flex flex-wrap items-center gap-2 mb-3.5 lg:mb-4">
              <motion.div
                whileHover={prefersReducedMotion ? {} : { scale: 1.03 }}
                transition={{ type: 'spring', stiffness: 400, damping: 24 }}
                className="hero-font-tech inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#f97316]/12 border border-[#f97316]/30 backdrop-blur-md"
              >
                <motion.span
                  animate={prefersReducedMotion ? {} : { scale: [1, 1.18, 1], rotate: [0, -8, 6, 0] }}
                  transition={{ duration: 2.6, repeat: Infinity, ease: 'easeInOut' }}
                  className="inline-flex"
                >
                  <Flame className="w-3.5 h-3.5 text-[#f97316] shrink-0" />
                </motion.span>
                <span className="text-[10px] sm:text-[11px] font-bold uppercase tracking-[0.18em] text-[#fb923c]">
                  {HERO_DATA.eyebrow}
                </span>
              </motion.div>

              <motion.div
                whileHover={prefersReducedMotion ? {} : { scale: 1.03 }}
                transition={{ type: 'spring', stiffness: 400, damping: 24 }}
                className="hero-font-tech inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/[0.04] border border-white/10 text-[10px] sm:text-[11px] font-medium text-zinc-300"
              >
                <Star className="w-3 h-3 text-amber-400 fill-amber-400 shrink-0" />
                <span className="font-bold text-white">4.9</span>
                <span className="text-zinc-400">· 1,240+ Athletes</span>
              </motion.div>
            </motion.div>

            {/* Sculptural Syne Display Headline with Masked Kinetic Reveal */}
            <h1 className="hero-font-display uppercase text-[#f4f4f6] mb-3 lg:mb-3.5">
              <span className="block overflow-hidden">
                <motion.span
                  custom={0}
                  variants={headlineLineVariants}
                  initial="hidden"
                  animate="visible"
                  className="block text-[#f4f4f6] drop-shadow-[0_10px_32px_rgba(0,0,0,0.65)] origin-left"
                >
                  {HERO_DATA.headlineLine1}
                </motion.span>
              </span>
              <span className="block overflow-hidden">
                <motion.span
                  custom={1}
                  variants={headlineLineVariants}
                  initial="hidden"
                  animate="visible"
                  className="block hero-headline-accent origin-left"
                >
                  {HERO_DATA.headlineLine2}
                </motion.span>
              </span>
            </h1>

            {/* Refined Editorial Supporting Copy */}
            <motion.div variants={itemVariants}>
              <p className="text-sm sm:text-base lg:text-[1.02rem] text-zinc-300/95 max-w-[50ch] font-normal leading-[1.6] mb-5 lg:mb-6">
                {HERO_DATA.supportingCopy}
              </p>
            </motion.div>

            {/* Button-in-Button Island Primary CTA + Sculpted Ghost Secondary CTA */}
            <motion.div variants={itemVariants}>
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 sm:gap-3.5 mb-5 lg:mb-6">
                <motion.button
                  whileHover={prefersReducedMotion ? {} : { y: -3, scale: 1.015 }}
                  whileTap={prefersReducedMotion ? {} : { scale: 0.97 }}
                  transition={{ type: 'spring', stiffness: 420, damping: 24 }}
                  onClick={onContactClick}
                  className="hero-cta-island hero-font-tech group inline-flex items-center justify-between sm:justify-center gap-3.5 text-black font-bold text-xs sm:text-sm uppercase tracking-[0.08em] pl-6 pr-2 py-2 min-h-[48px] sm:min-h-[50px] rounded-full cursor-pointer w-full sm:w-auto"
                  aria-label="Contact Us to start your fitness journey"
                >
                  <span>{HERO_DATA.primaryCtaText}</span>
                  <span className="w-8 h-8 rounded-full bg-black/15 flex items-center justify-center shrink-0 transition-transform duration-300 ease-[cubic-bezier(0.32,0.72,0,1)] group-hover:translate-x-1 group-hover:scale-105">
                    <ArrowRight className="w-4 h-4 text-black" />
                  </span>
                </motion.button>

                <motion.button
                  whileHover={prefersReducedMotion ? {} : { y: -3, scale: 1.015 }}
                  whileTap={prefersReducedMotion ? {} : { scale: 0.97 }}
                  transition={{ type: 'spring', stiffness: 420, damping: 24 }}
                  onClick={onExplorePlans}
                  className="hero-cta-ghost hero-font-tech group inline-flex items-center justify-center gap-2 text-zinc-100 hover:text-white font-semibold text-xs sm:text-sm uppercase tracking-[0.08em] px-6 py-2.5 min-h-[48px] sm:min-h-[50px] rounded-full cursor-pointer w-full sm:w-auto"
                  aria-label="View membership plans"
                >
                  <span>Explore Plans</span>
                  <ChevronRight className="w-4 h-4 text-[#f97316] transition-transform duration-300 group-hover:translate-x-1.5" />
                </motion.button>
              </div>
            </motion.div>

            {/* Compact Tabular Athletic Metrics Strip with Animated Count-Up */}
            <motion.div variants={itemVariants}>
              <div className="grid grid-cols-3 gap-2.5 sm:gap-3.5 mb-4 lg:mb-5">
                {HERO_DATA.stats.map((stat, idx) => (
                  <motion.div
                    key={stat.label}
                    initial={prefersReducedMotion ? false : { opacity: 0, y: 16, scale: 0.96 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    transition={{
                      duration: 0.55,
                      delay: prefersReducedMotion ? 0 : 0.34 + idx * 0.08,
                      ease: [0.16, 1, 0.3, 1],
                    }}
                    whileHover={prefersReducedMotion ? {} : { y: -3, borderColor: 'rgba(249, 115, 22, 0.35)' }}
                    className="relative overflow-hidden rounded-xl bg-white/[0.03] border border-white/[0.08] px-3 py-2 sm:px-3.5 sm:py-2.5 transition-colors group"
                  >
                    <span
                      className="absolute inset-x-0 top-0 h-[1.5px] bg-gradient-to-r from-transparent via-[#f97316]/60 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none"
                      aria-hidden="true"
                    />
                    <span className="hero-font-tech block text-lg sm:text-xl font-bold text-white tracking-tight leading-none">
                      <HeroMetricCounter value={stat.value} disabled={prefersReducedMotion} />
                    </span>
                    <span className="block text-[10px] sm:text-[11px] text-zinc-400 font-medium mt-1 leading-tight">
                      {stat.label}
                    </span>
                  </motion.div>
                ))}
              </div>
            </motion.div>

            {/* Three Trust / Benefit Pillars with Spring Stagger & Tactile Icon Hover */}
            <motion.div variants={itemVariants}>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 pt-4 border-t border-white/10">
                {HERO_DATA.trustPoints.map((point, idx) => {
                  const IconComponent = trustIcons[idx] || Shield;
                  return (
                    <motion.div
                      key={point.title}
                      initial={prefersReducedMotion ? false : { opacity: 0, y: 16 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{
                        duration: 0.55,
                        delay: prefersReducedMotion ? 0 : 0.48 + idx * 0.09,
                        ease: [0.16, 1, 0.3, 1],
                      }}
                      whileHover={prefersReducedMotion ? {} : { y: -4 }}
                      className="flex items-start gap-2.5 p-2.5 rounded-xl bg-white/[0.02] border border-white/[0.06] hover:border-[#f97316]/35 hover:bg-white/[0.045] transition-colors duration-300 group"
                    >
                      <div className="w-8 h-8 rounded-lg bg-[#f97316]/12 border border-[#f97316]/30 flex items-center justify-center shrink-0 mt-0.5 group-hover:bg-[#f97316] group-hover:scale-110 group-hover:-rotate-6 transition-all duration-300">
                        <IconComponent className="w-3.5 h-3.5 text-[#f97316] group-hover:text-black transition-colors" />
                      </div>
                      <div className="min-w-0">
                        <h2 className="hero-font-tech text-[11px] sm:text-xs font-bold uppercase tracking-[0.07em] text-white leading-tight">
                          {point.title}
                        </h2>
                        <p className="text-[11px] text-zinc-400 leading-snug mt-0.5">{point.desc}</p>
                      </div>
                    </motion.div>
                  );
                })}
              </div>
            </motion.div>
          </motion.div>

          {/* =================================================================
              RIGHT COLUMN: DOUBLE-BEZEL 3D-TILT VIDEO SHOWCASE WITH LIVE HUD
             ================================================================= */}
          <motion.div
            initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: 26, scale: 0.94 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ duration: 0.85, delay: 0.14, ease: [0.16, 1, 0.3, 1] }}
            className="lg:col-span-5 relative [perspective:1200px]"
          >
            <motion.div
              onMouseMove={handleCardMouseMove}
              onMouseLeave={handleCardMouseLeave}
              style={
                prefersReducedMotion
                  ? undefined
                  : {
                      rotateX: smoothRotateX,
                      rotateY: smoothRotateY,
                      transformStyle: 'preserve-3d',
                    }
              }
              className="relative mx-auto max-w-md lg:max-w-none"
            >
              {/* Double-Bezel Outer Shell + Animated Conic Ember Rim Beam */}
              <div className="hero-double-bezel">
                <div className="hero-bezel-beam" aria-hidden="true" />

                {/* Inner Core Media Enclosure (scales smoothly to viewport height on desktop so Hero fits above the fold) */}
                <div className="relative rounded-[1.5rem] overflow-hidden bg-zinc-950 aspect-[4/3] sm:aspect-[16/11] lg:aspect-auto lg:h-[clamp(330px,54vh,510px)] group">
                  {/* Instant First-Paint Poster Layer (Generated via Nano Banana) */}
                  <img
                    src="/images/hero-gym-poster.jpg"
                    alt="FitClub performance strength training bay with Olympic barbell and dramatic lighting"
                    className="absolute inset-0 w-full h-full object-cover object-center group-hover:scale-[1.04] transition-transform duration-700 ease-out"
                    loading="eager"
                    fetchPriority="high"
                  />

                  {/* Smooth Looping Professional Gym Cinema Video */}
                  <video
                    ref={videoRef}
                    src="/videos/hero-gym.mp4"
                    poster="/images/hero-gym-poster.jpg"
                    autoPlay={!prefersReducedMotion}
                    muted
                    loop
                    playsInline
                    preload="auto"
                    onCanPlay={() => setIsVideoReady(true)}
                    onPlaying={() => {
                      setIsVideoReady(true);
                      setIsVideoPlaying(true);
                    }}
                    onPause={() => setIsVideoPlaying(false)}
                    aria-label="Athlete performing barbell strength training inside FitClub"
                    className={`relative z-[1] w-full h-full object-cover object-center brightness-[0.93] contrast-[1.06] saturate-[1.05] group-hover:scale-[1.04] transition-[opacity,transform] duration-700 ease-out ${
                      isVideoReady ? 'opacity-100' : 'opacity-0'
                    }`}
                  />

                  {/* Cinematic Vignette & Subtle Ember Rim Grade */}
                  <div className="absolute inset-0 z-[2] bg-gradient-to-t from-[#09090b] via-[#09090b]/25 to-black/20 pointer-events-none" />
                  <div className="absolute inset-0 z-[2] bg-gradient-to-tr from-[#f97316]/16 via-transparent to-transparent pointer-events-none" />

                  {/* Top Floating Glass Bar with Gentle Breathing Float */}
                  <motion.div
                    initial={prefersReducedMotion ? false : { opacity: 0, y: -12 }}
                    animate={
                      prefersReducedMotion
                        ? { opacity: 1 }
                        : { opacity: 1, y: [0, -3, 0] }
                    }
                    transition={
                      prefersReducedMotion
                        ? { duration: 0.2 }
                        : {
                            opacity: { duration: 0.55, delay: 0.4 },
                            y: { duration: 4.5, repeat: Infinity, ease: 'easeInOut', delay: 0.6 },
                          }
                    }
                    className="absolute top-3 left-3 right-3 sm:top-4 sm:left-4 sm:right-4 z-10 flex items-center justify-between gap-1.5 sm:gap-2"
                  >
                    <div className="hero-glass-surface hero-font-tech px-2.5 sm:px-3 py-1 sm:py-1.5 rounded-full flex items-center gap-1.5 sm:gap-2 shrink-0">
                      {/* Animated 3-Bar Live Telemetry Equalizer */}
                      <span className="inline-flex items-end gap-[2px] h-3 shrink-0" aria-hidden="true">
                        <span className="hero-eq-bar h-2" style={{ animationDelay: '0s' }} />
                        <span className="hero-eq-bar h-3" style={{ animationDelay: '0.25s' }} />
                        <span className="hero-eq-bar h-2.5" style={{ animationDelay: '0.5s' }} />
                      </span>
                      <span className="text-[9px] sm:text-[11px] font-bold uppercase tracking-[0.08em] sm:tracking-[0.14em] text-zinc-200 whitespace-nowrap">
                        3 Branches Live
                      </span>
                    </div>

                    <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
                      <div className="hero-glass-surface hero-font-tech px-2.5 sm:px-3 py-1 sm:py-1.5 rounded-full flex items-center gap-1.5 sm:gap-2 shrink-0">
                        <span className="relative flex h-2 w-2 shrink-0">
                          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                          <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-400" />
                        </span>
                        <span className="text-[9px] sm:text-[11px] font-bold uppercase tracking-[0.08em] sm:tracking-[0.14em] text-white whitespace-nowrap">
                          Facility Open
                        </span>
                      </div>

                      <motion.button
                        type="button"
                        whileHover={prefersReducedMotion ? {} : { scale: 1.1 }}
                        whileTap={prefersReducedMotion ? {} : { scale: 0.92 }}
                        onClick={handleTogglePlayback}
                        className="hero-glass-surface w-7 h-7 sm:w-8 sm:h-8 rounded-full flex items-center justify-center text-zinc-200 hover:text-[#f97316] hover:border-[#f97316]/45 transition-colors cursor-pointer shrink-0"
                        aria-label={isVideoPlaying ? 'Pause hero video' : 'Play hero video'}
                        title={isVideoPlaying ? 'Pause video' : 'Play video'}
                      >
                        {isVideoPlaying ? (
                          <Pause className="w-3.5 h-3.5" />
                        ) : (
                          <Play className="w-3.5 h-3.5 ml-0.5" />
                        )}
                      </motion.button>
                    </div>
                  </motion.div>

                  {/* Bottom Floating Metric Glass Panel with Offset Levitation */}
                  <motion.div
                    initial={prefersReducedMotion ? false : { opacity: 0, y: 18 }}
                    animate={
                      prefersReducedMotion
                        ? { opacity: 1 }
                        : { opacity: 1, y: [0, -3.5, 0] }
                    }
                    transition={
                      prefersReducedMotion
                        ? { duration: 0.2 }
                        : {
                            opacity: { duration: 0.65, delay: 0.48 },
                            y: { duration: 5.2, repeat: Infinity, ease: 'easeInOut', delay: 1.1 },
                          }
                    }
                    className="absolute bottom-3 left-3 right-3 sm:bottom-3.5 sm:left-3.5 sm:right-3.5 z-10 hero-glass-surface p-3 sm:p-3.5 rounded-2xl flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <span className="hero-font-tech text-[10px] font-bold uppercase tracking-[0.15em] text-[#f97316] block">
                        Member Result Baseline
                      </span>
                      <p className="text-white font-bold text-xs sm:text-sm mt-0.5 truncate">
                        Coaching + Nutrition + Consistency
                      </p>
                    </div>
                    <div className="text-right shrink-0 pl-3 border-l border-white/10">
                      <span className="hero-font-tech text-lg sm:text-xl font-bold text-white leading-none block">
                        <HeroMetricCounter value="100%" disabled={prefersReducedMotion} />
                      </span>
                      <span className="hero-font-tech block text-[9px] text-zinc-400 uppercase tracking-[0.14em] mt-0.5">
                        Accountability
                      </span>
                    </div>
                  </motion.div>
                </div>
              </div>

              {/* Breathing Directional Glow Anchor */}
              <div
                className="hero-glow-breathe hidden sm:block absolute -bottom-5 -right-5 -z-10 w-44 h-44 bg-[#f97316]/30 rounded-full blur-3xl pointer-events-none"
                aria-hidden="true"
              />
            </motion.div>
          </motion.div>
        </div>
      </div>

      {/* Understated Editorial Discipline Proof Bar with Cycling Kinetic Highlight */}
      <motion.div
        initial={prefersReducedMotion ? false : { opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.65, delay: prefersReducedMotion ? 0 : 0.62, ease: [0.16, 1, 0.3, 1] }}
        className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 w-full mt-3 pt-3 border-t border-white/[0.07]"
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-2 sm:gap-4 md:gap-6">
          {EDITORIAL_PILLARS.map((item, idx) => {
            const isActive = !prefersReducedMotion && activePillar === idx;
            return (
              <div
                key={item.code}
                onMouseEnter={() => setActivePillar(idx)}
                className="hero-font-tech relative flex items-center gap-2.5 text-xs pb-1 transition-colors"
              >
                <span
                  className={`font-bold tracking-wider transition-colors duration-300 ${
                    isActive ? 'text-[#fb923c]' : 'text-[#f97316]/75'
                  }`}
                >
                  {item.code}
                </span>
                <span
                  className={`h-px shrink-0 transition-all duration-300 ${
                    isActive ? 'w-6 bg-[#f97316]' : 'w-4 bg-white/15'
                  }`}
                  aria-hidden="true"
                />
                <span
                  className={`font-medium uppercase tracking-[0.12em] text-[10px] sm:text-[11px] truncate transition-colors duration-300 ${
                    isActive ? 'text-white' : 'text-zinc-400'
                  }`}
                >
                  {item.label}
                </span>
                {isActive && (
                  <motion.span
                    layoutId="hero-pillar-indicator"
                    transition={{ type: 'spring', stiffness: 320, damping: 28 }}
                    className="absolute bottom-0 left-0 right-4 h-[1.5px] rounded-full bg-gradient-to-r from-[#f97316] via-[#fb923c] to-transparent pointer-events-none"
                    aria-hidden="true"
                  />
                )}
              </div>
            );
          })}
        </div>
      </motion.div>
    </section>
  );
};
