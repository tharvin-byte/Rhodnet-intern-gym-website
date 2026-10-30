import React from 'react';
import { Award, ShieldCheck, Sparkles } from 'lucide-react';
import { motion } from 'motion/react';
import { CELEBRITIES_DATA } from '../data/gymData';
import { useReducedMotion } from '../hooks/useReducedMotion';

export const CelebrityAthletes: React.FC = () => {
  const prefersReducedMotion = useReducedMotion();

  const containerVariants = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: {
        staggerChildren: prefersReducedMotion ? 0 : 0.1,
      },
    },
  };

  const itemVariants = {
    hidden: prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: 20 },
    visible: {
      opacity: 1,
      y: 0,
      transition: { duration: 0.5 },
    },
  };

  return (
    <section
      id="athletes"
      className="py-20 md:py-28 bg-[#0a0a0d] border-b border-white/5 relative overflow-hidden scroll-mt-24"
      aria-labelledby="athletes-heading"
    >
      {/* Ambient background glow */}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[300px] bg-[#f97316]/5 blur-[120px] rounded-full pointer-events-none -z-0" />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
        
        {/* Section Header */}
        <motion.div
          initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: '-60px' }}
          transition={{ duration: 0.5 }}
          className="max-w-3xl mb-14"
        >
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/5 border border-white/10 text-xs font-bold uppercase tracking-widest text-[#f97316] mb-4">
            <Award className="w-3.5 h-3.5" />
            <span>TRAINED AT FITCLUB</span>
          </div>

          <h2
            id="athletes-heading"
            className="text-3xl sm:text-4xl md:text-5xl font-black uppercase tracking-tight text-white leading-[1.05] mb-4"
          >
            NOTABLE ATHLETES & PROS WHO TRAIN HERE
          </h2>

          <p className="text-base sm:text-lg text-zinc-300 font-normal leading-relaxed">
            From championship powerlifters and track sprinters to professional stunt performers, our training floor is trusted by those whose careers depend on peak physical performance.
          </p>
        </motion.div>

        {/* Athletes Grid */}
        <motion.div
          variants={containerVariants}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, margin: '-60px' }}
          className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6"
        >
          {CELEBRITIES_DATA.map((celeb) => (
            <motion.div
              key={celeb.id}
              variants={itemVariants}
              whileHover={prefersReducedMotion ? {} : { y: -6 }}
              className="group relative rounded-2xl overflow-hidden bg-zinc-950/90 border border-white/10 hover:border-[#f97316]/50 transition-all duration-300 shadow-xl hover:shadow-2xl hover:shadow-[#f97316]/10 flex flex-col justify-end"
            >
              {/* Photo & Overlays */}
              <div className="aspect-[4/5] w-full relative overflow-hidden bg-zinc-900">
                <img
                  src={celeb.image}
                  alt={`${celeb.name} — ${celeb.profession}`}
                  loading="lazy"
                  className="w-full h-full object-cover object-top transition-transform duration-500 group-hover:scale-105 filter grayscale contrast-110 group-hover:grayscale-0"
                />

                {/* Top Badge */}
                <div className="absolute top-3 right-3 px-2.5 py-1 rounded-full bg-black/75 backdrop-blur-md border border-white/10 text-[10px] font-bold uppercase tracking-wider text-[#f97316] flex items-center gap-1.5 shadow-md">
                  <Sparkles className="w-3 h-3 text-[#f97316]" />
                  <span>Pro Roster</span>
                </div>

                {/* Gradient vignette */}
                <div className="absolute inset-0 bg-gradient-to-t from-zinc-950 via-zinc-950/40 to-transparent pointer-events-none" />

                {/* Info Overlay */}
                <div className="absolute bottom-0 inset-x-0 p-5">
                  <span className="text-[11px] font-extrabold uppercase tracking-widest text-[#fb923c] block mb-1">
                    {celeb.profession}
                  </span>
                  
                  <h3 className="text-xl font-black uppercase text-white tracking-tight group-hover:text-[#f97316] transition-colors mb-2">
                    {celeb.name}
                  </h3>

                  <div className="flex items-center gap-1.5 text-[10px] text-zinc-400 font-medium pt-2 border-t border-white/10">
                    <ShieldCheck className="w-3.5 h-3.5 text-[#f97316] shrink-0" />
                    <span className="truncate">Verified Training Floor Record</span>
                  </div>
                </div>
              </div>
            </motion.div>
          ))}
        </motion.div>

        {/* Affirmation Banner */}
        <div className="mt-12 flex items-center justify-center gap-2 text-xs text-zinc-400 text-center">
          <ShieldCheck className="w-4 h-4 text-[#f97316] shrink-0" />
          <span>Athlete roster features competitive athletes and performers with active or documented conditioning logs at FitClub.</span>
        </div>

      </div>
    </section>
  );
};

