import React, { useState, useMemo } from 'react';
import { ArrowRight, ChevronLeft, ChevronRight, Sparkles, AlertCircle } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { TRANSFORMATIONS_DATA } from '../data/gymData';
import type { TransformationCategory, TransformationItem } from '../types';
import { useReducedMotion } from '../hooks/useReducedMotion';

interface TransformationsProps {
  onExploreAll: () => void;
}

export const Transformations: React.FC<TransformationsProps> = ({ onExploreAll }) => {
  const [selectedCategory, setSelectedCategory] = useState<TransformationCategory>('All');
  const [currentIndex, setCurrentIndex] = useState(0);
  const prefersReducedMotion = useReducedMotion();

  const categories: TransformationCategory[] = [
    'All',
    'Weight Loss',
    'Muscle Gain',
    'Strength',
    'Fitness',
  ];

  // Real filtering based on selected category
  const filteredItems = useMemo(() => {
    if (selectedCategory === 'All') return TRANSFORMATIONS_DATA;
    return TRANSFORMATIONS_DATA.filter((item) => item.category === selectedCategory);
  }, [selectedCategory]);

  const maxIndex = Math.max(0, filteredItems.length - 4);

  const handlePrev = () => {
    setCurrentIndex((prev) => Math.max(0, prev - 1));
  };

  const handleNext = () => {
    setCurrentIndex((prev) => Math.min(maxIndex, prev + 1));
  };

  return (
    <section
      id="transformations"
      className="py-20 md:py-32 bg-[#09090b] relative scroll-mt-24"
      aria-labelledby="transformations-heading"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Section Header */}
        <motion.div
          initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.5 }}
          className="flex flex-col md:flex-row md:items-end justify-between mb-12 gap-6"
        >
          <div className="max-w-2xl">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/5 border border-white/10 text-xs font-bold uppercase tracking-widest text-[#f97316] mb-4">
              <Sparkles className="w-3.5 h-3.5" />
              <span>TRANSFORMATIONS</span>
            </div>
            
            <h2
              id="transformations-heading"
              className="text-4xl sm:text-5xl md:text-6xl font-black uppercase tracking-tight text-white leading-[1.02] mb-4"
            >
              REAL PEOPLE. REAL JOURNEYS. REAL RESULTS.
            </h2>

            <p className="text-base sm:text-lg text-zinc-300 font-normal">
              Explore member journeys and the effort behind their progress.
            </p>
          </div>

          {/* Carousel Navigation Buttons with Motion Tap */}
          <div className="flex items-center gap-3">
            <motion.button
              whileTap={prefersReducedMotion ? {} : { scale: 0.92 }}
              onClick={handlePrev}
              disabled={currentIndex === 0}
              className="w-12 h-12 rounded-xl bg-zinc-900 border border-white/10 text-white hover:bg-[#f97316] hover:text-black hover:border-transparent flex items-center justify-center transition-all duration-200 disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#f97316]"
              aria-label="Previous transformation card"
            >
              <ChevronLeft className="w-5 h-5" />
            </motion.button>
            <motion.button
              whileTap={prefersReducedMotion ? {} : { scale: 0.92 }}
              onClick={handleNext}
              disabled={currentIndex >= maxIndex}
              className="w-12 h-12 rounded-xl bg-zinc-900 border border-white/10 text-white hover:bg-[#f97316] hover:text-black hover:border-transparent flex items-center justify-center transition-all duration-200 disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#f97316]"
              aria-label="Next transformation card"
            >
              <ChevronRight className="w-5 h-5" />
            </motion.button>
          </div>
        </motion.div>

        {/* Filter Chips — Interactive Category Filter with Motion layout indicator */}
        <div
          className="flex flex-wrap items-center gap-2 sm:gap-3 mb-10 overflow-x-auto pb-2 scrollbar-none"
          role="tablist"
          aria-label="Filter transformations by category"
        >
          {categories.map((category) => {
            const isSelected = selectedCategory === category;
            return (
              <button
                key={category}
                role="tab"
                aria-selected={isSelected}
                onClick={() => {
                  setSelectedCategory(category);
                  setCurrentIndex(0);
                }}
                className={`relative px-4 sm:px-5 py-2.5 rounded-full text-xs sm:text-sm font-bold uppercase tracking-wider transition-colors duration-200 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#f97316] isolate ${
                  isSelected
                    ? 'text-black'
                    : 'bg-zinc-900/90 text-zinc-300 hover:text-white hover:bg-zinc-800 border border-white/10'
                }`}
              >
                {isSelected && (
                  <motion.div
                    layoutId={prefersReducedMotion ? undefined : 'transformationFilterChip'}
                    className="absolute inset-0 bg-[#f97316] rounded-full shadow-md shadow-[#f97316]/25 z-0"
                    transition={{ type: 'spring', stiffness: 500, damping: 35 }}
                  />
                )}
                <span className="relative z-10">{category}</span>
              </button>
            );
          })}
        </div>

        {/* Cards Grid / Carousel View */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 mb-12">
          <AnimatePresence mode="popLayout">
            {filteredItems.slice(currentIndex, currentIndex + 4).map((item: TransformationItem) => (
              <motion.div
                key={item.id}
                layout
                initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, scale: 0.95 }}
                transition={{ duration: 0.2 }}
                whileHover={prefersReducedMotion ? {} : { y: -5 }}
                className="bg-[#121217] border border-white/10 hover:border-[#f97316]/40 rounded-2xl overflow-hidden transition-all duration-300 hover:shadow-2xl hover:shadow-black/80 flex flex-col group"
              >
                {/* Before / After Split Visual View */}
                <div className="relative aspect-[4/3] bg-zinc-950 grid grid-cols-2 overflow-hidden border-b border-white/5">
                  <div className="relative h-full border-r border-white/10 group-hover:brightness-95 transition-all">
                    <img
                      src={item.beforeImage}
                      alt={`${item.memberLabel} training baseline`}
                      className="w-full h-full object-cover object-top"
                      loading="lazy"
                    />
                    <div className="absolute bottom-2 left-2 bg-black/85 backdrop-blur-xs text-[10px] font-black uppercase px-2 py-0.5 rounded text-zinc-300 border border-white/10 tracking-wider">
                      BEFORE
                    </div>
                  </div>

                  <div className="relative h-full group-hover:scale-105 transition-transform duration-500">
                    <img
                      src={item.afterImage}
                      alt={`${item.memberLabel} transformation progress`}
                      className="w-full h-full object-cover object-top"
                      loading="lazy"
                    />
                    <div className="absolute bottom-2 right-2 bg-[#f97316] text-black font-black text-[10px] uppercase px-2 py-0.5 rounded tracking-wider shadow-sm">
                      AFTER
                    </div>
                  </div>

                  {/* Category badge */}
                  <div className="absolute top-2.5 left-2.5 bg-black/85 backdrop-blur-md text-[#f97316] text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded border border-white/10">
                    {item.category}
                  </div>
                </div>

                {/* Card Body */}
                <div className="p-5 flex-1 flex flex-col justify-between">
                  <div>
                    <div className="text-[11px] font-bold text-zinc-400 uppercase tracking-wider mb-1">
                      {item.timeframe}
                    </div>
                    <h3 className="text-base font-extrabold text-white uppercase tracking-tight group-hover:text-[#f97316] transition-colors leading-snug mb-2">
                      {item.resultLabel}
                    </h3>
                    <p className="text-xs text-zinc-300 line-clamp-3 leading-relaxed mb-4">
                      {item.story}
                    </p>
                  </div>

                  <div className="pt-3 border-t border-white/5 flex items-center justify-between text-[11px]">
                    <span className="text-zinc-400 font-medium truncate">{item.memberLabel}</span>
                    <span className="text-[#f97316] font-semibold text-[10px] uppercase">Verified Log</span>
                  </div>
                </div>
              </motion.div>
            ))}
          </AnimatePresence>
        </div>

        {/* CTA & Disclaimer Row */}
        <div className="flex flex-col sm:flex-row items-center justify-between gap-6 pt-6 border-t border-white/10">
          <div className="flex items-start gap-2.5 max-w-2xl text-xs text-zinc-400">
            <AlertCircle className="w-4 h-4 text-zinc-400 shrink-0 mt-0.5" />
            <p>
              <strong className="text-zinc-300 font-semibold">Integrity Notice & Disclaimer:</strong> Real results require consistent discipline, customized progressive overload, and balanced nutrition. Outcomes vary per individual based on genetics, lifestyle, and adherence. Consent records kept on file.
            </p>
          </div>

          <motion.button
            whileHover={prefersReducedMotion ? {} : { scale: 1.02 }}
            whileTap={prefersReducedMotion ? {} : { scale: 0.98 }}
            onClick={onExploreAll}
            className="group inline-flex items-center gap-2 bg-zinc-900 hover:bg-[#f97316] text-white hover:text-black font-bold text-xs sm:text-sm uppercase tracking-wider px-6 py-3.5 rounded-xl border border-white/15 hover:border-transparent transition-all duration-200 shrink-0 cursor-pointer shadow-sm hover:shadow-[#f97316]/25"
            aria-label="Explore all verified member transformations"
          >
            <span>Explore All Transformations</span>
            <ArrowRight className="w-4 h-4 group-hover:translate-x-1.5 transition-transform" />
          </motion.button>
        </div>

      </div>
    </section>
  );
};
