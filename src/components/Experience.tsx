import React, { useState, useMemo } from 'react';
import { Play, ChevronLeft, ChevronRight, Sparkles, Image as ImageIcon, BookOpen, Video, ShieldCheck, ArrowRight, Star } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { EXPERIENCE_DATA } from '../data/gymData';
import type { ExperienceCategory, ExperienceItem } from '../types';
import { useReducedMotion } from '../hooks/useReducedMotion';

interface ExperienceProps {
  onSelectMedia: (item: ExperienceItem) => void;
  onExploreAll?: () => void;
}

export const Experience: React.FC<ExperienceProps> = ({ onSelectMedia, onExploreAll }) => {
  const [selectedTab, setSelectedTab] = useState<ExperienceCategory>('All');
  const [carouselOffset, setCarouselOffset] = useState(0);
  const prefersReducedMotion = useReducedMotion();

  const tabs: ExperienceCategory[] = ['All', 'Videos', 'Images', 'Member Stories'];

  // Real filtering based on selected category tab
  const filteredItems = useMemo(() => {
    if (selectedTab === 'All') return EXPERIENCE_DATA;
    return EXPERIENCE_DATA.filter((item) => item.type === selectedTab);
  }, [selectedTab]);

  const maxOffset = Math.max(0, filteredItems.length - 4);

  const handlePrev = () => {
    setCarouselOffset((prev) => Math.max(0, prev - 1));
  };

  const handleNext = () => {
    setCarouselOffset((prev) => Math.min(maxOffset, prev + 1));
  };

  const getCategoryIcon = (type: string) => {
    switch (type) {
      case 'Videos':
        return <Video className="w-3.5 h-3.5" />;
      case 'Images':
        return <ImageIcon className="w-3.5 h-3.5" />;
      case 'Member Stories':
        return <BookOpen className="w-3.5 h-3.5" />;
      default:
        return <Sparkles className="w-3.5 h-3.5" />;
    }
  };

  return (
    <section
      id="experience"
      className="py-20 md:py-32 bg-[#0c0c0f] border-t border-b border-white/5 relative scroll-mt-24"
      aria-labelledby="experience-heading"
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
              <span>MEMBER EXPERIENCES & REVIEWS</span>
            </div>
            
            <h2
              id="experience-heading"
              className="text-4xl sm:text-5xl md:text-6xl font-black uppercase tracking-tight text-white leading-[1.02] mb-4"
            >
              WHAT OUR MEMBERS SAY
            </h2>

            <p className="text-base sm:text-lg text-zinc-300 font-normal">
              Real feedback, verified ratings, and unfiltered member reviews on our personal coaching, facility floor, and gym community.
            </p>
          </div>

          {/* Carousel Controls */}
          <div className="flex items-center gap-2">
            <motion.button
              whileTap={prefersReducedMotion ? {} : { scale: 0.92 }}
              onClick={handlePrev}
              disabled={carouselOffset === 0}
              className="w-12 h-12 rounded-xl bg-zinc-900 border border-white/10 text-white hover:bg-[#f97316] hover:text-black hover:border-transparent flex items-center justify-center transition-all duration-200 disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#f97316]"
              aria-label="Previous experience cards"
            >
              <ChevronLeft className="w-5 h-5" />
            </motion.button>
            <motion.button
              whileTap={prefersReducedMotion ? {} : { scale: 0.92 }}
              onClick={handleNext}
              disabled={carouselOffset >= maxOffset}
              className="w-12 h-12 rounded-xl bg-zinc-900 border border-white/10 text-white hover:bg-[#f97316] hover:text-black hover:border-transparent flex items-center justify-center transition-all duration-200 disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#f97316]"
              aria-label="Next experience cards"
            >
              <ChevronRight className="w-5 h-5" />
            </motion.button>
          </div>
        </motion.div>

        {/* Filter Tabs — Strictly All, Videos, Images, Member Stories */}
        <div
          className="flex flex-wrap items-center gap-2 sm:gap-3 mb-10 border-b border-white/10 pb-4"
          role="tablist"
          aria-label="Filter experience by type"
        >
          {tabs.map((tab) => {
            const isSelected = selectedTab === tab;
            return (
              <button
                key={tab}
                role="tab"
                aria-selected={isSelected}
                onClick={() => {
                  setSelectedTab(tab);
                  setCarouselOffset(0);
                }}
                className={`relative px-5 py-2.5 rounded-xl text-xs sm:text-sm font-bold uppercase tracking-wider transition-colors duration-200 cursor-pointer flex items-center gap-2 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#f97316] isolate ${
                  isSelected
                    ? 'text-black'
                    : 'bg-zinc-900 text-zinc-300 hover:text-white hover:bg-zinc-800 border border-white/5'
                }`}
              >
                {isSelected && (
                  <motion.div
                    layoutId={prefersReducedMotion ? undefined : 'experienceFilterTab'}
                    className="absolute inset-0 bg-[#f97316] rounded-xl shadow-lg shadow-[#f97316]/25 z-0"
                    transition={{ type: 'spring', stiffness: 500, damping: 35 }}
                  />
                )}
                <span className="relative z-10 flex items-center gap-2">
                  {getCategoryIcon(tab)}
                  <span>{tab}</span>
                </span>
              </button>
            );
          })}
        </div>

        {/* Row of 4 Cards in Desktop View */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          <AnimatePresence mode="popLayout">
            {filteredItems.slice(carouselOffset, carouselOffset + 4).map((item) => {
              const isVideo = item.type === 'Videos';

              return (
                <motion.div
                  key={item.id}
                  layout
                  initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: 15 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, scale: 0.96 }}
                  transition={{ duration: 0.3 }}
                  whileHover={prefersReducedMotion ? {} : { y: -6 }}
                  onClick={() => onSelectMedia(item)}
                  className="group bg-[#121217] border border-white/10 hover:border-[#f97316]/40 rounded-2xl overflow-hidden transition-all duration-300 hover:shadow-2xl hover:shadow-black/80 flex flex-col cursor-pointer"
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      onSelectMedia(item);
                    }
                  }}
                  aria-label={`Open ${item.title}`}
                >
                  {/* Media Thumbnail */}
                  <div className="relative aspect-[16/10] bg-zinc-950 overflow-hidden">
                    <img
                      src={item.thumbnail}
                      alt={item.title}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500 ease-out"
                      loading="lazy"
                    />
                    
                    {/* Subtle dark gradient overlay */}
                    <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/25 to-transparent pointer-events-none" />

                    {/* Type Badge */}
                    <div className="absolute top-3 left-3 bg-black/85 backdrop-blur-md text-white text-[10px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-md border border-white/10 flex items-center gap-1.5 shadow-md">
                      {getCategoryIcon(item.type)}
                      <span>{item.categoryLabel}</span>
                    </div>

                    {/* Visible Play Icon for Video Cards with subtle hover ripple */}
                    {isVideo && (
                      <div className="absolute inset-0 flex items-center justify-center">
                        <div className="relative flex items-center justify-center">
                          <div className="absolute w-14 h-14 rounded-full bg-[#f97316]/30 animate-ping pointer-events-none" />
                          <div className="w-12 h-12 rounded-full bg-[#f97316] text-black flex items-center justify-center shadow-xl shadow-black/90 group-hover:scale-110 transition-transform">
                            <Play className="w-5 h-5 fill-current ml-0.5" />
                          </div>
                        </div>
                      </div>
                    )}

                    {/* Tag on bottom right */}
                    <div className="absolute bottom-2.5 right-2.5 text-[10px] font-semibold text-zinc-300 bg-zinc-950/80 px-2 py-0.5 rounded backdrop-blur-xs">
                      {item.tag}
                    </div>
                  </div>

                  {/* Body Content */}
                  <div className="p-5 flex-1 flex flex-col justify-between">
                    <div>
                      {/* Rating Stars & Service Reviewed */}
                      <div className="flex items-center justify-between gap-2 mb-2.5">
                        <div className="flex items-center gap-0.5 text-[#f97316]">
                          {[...Array(item.rating || 5)].map((_, i) => (
                            <Star key={i} className="w-3.5 h-3.5 fill-[#f97316] text-[#f97316]" />
                          ))}
                        </div>
                        {item.service && (
                          <span className="text-[10px] font-bold uppercase tracking-wider text-[#fb923c] bg-white/5 px-2 py-0.5 rounded border border-white/5 truncate max-w-[140px]">
                            {item.service}
                          </span>
                        )}
                      </div>

                      <h3 className="text-base font-extrabold uppercase tracking-tight text-white group-hover:text-[#f97316] transition-colors line-clamp-2 mb-2 leading-snug">
                        {item.title}
                      </h3>
                      <p className="text-xs text-zinc-300 line-clamp-3 leading-relaxed mb-4 italic">
                        {item.excerpt}
                      </p>
                    </div>

                    <div className="pt-3 border-t border-white/5 flex items-center justify-between text-[11px] text-zinc-400">
                      <div className="flex items-center gap-1.5 truncate">
                        <ShieldCheck className="w-3.5 h-3.5 text-[#f97316] shrink-0" />
                        <span className="truncate font-semibold text-zinc-300">{item.authorOrSpeaker}</span>
                      </div>
                      <span className="text-[#f97316] font-bold uppercase text-[10px] group-hover:underline shrink-0 ml-2">
                        {isVideo ? 'Watch Review' : 'Read Review'} →
                      </span>
                    </div>
                  </div>
                </motion.div>
              );
            })}
          </AnimatePresence>
        </div>

        {/* CTA & Integrity Row */}
        <div className="flex flex-col sm:flex-row items-center justify-between gap-6 pt-8 mt-10 border-t border-white/10">
          <div className="flex items-center gap-2 text-xs text-zinc-400">
            <ShieldCheck className="w-4 h-4 text-[#f97316] shrink-0" />
            <span>Every review and video testimonial represents a real FitClub gym member with verified training logs.</span>
          </div>

          {onExploreAll && (
            <motion.button
              whileHover={prefersReducedMotion ? {} : { scale: 1.02 }}
              whileTap={prefersReducedMotion ? {} : { scale: 0.98 }}
              onClick={onExploreAll}
              className="group inline-flex items-center gap-2 bg-zinc-900 hover:bg-[#f97316] text-white hover:text-black font-bold text-xs sm:text-sm uppercase tracking-wider px-6 py-3.5 rounded-xl border border-white/15 hover:border-transparent transition-all duration-200 shrink-0 cursor-pointer shadow-sm hover:shadow-[#f97316]/25"
              aria-label="Explore all verified member experiences and reviews"
            >
              <span>Explore All Experiences</span>
              <ArrowRight className="w-4 h-4 group-hover:translate-x-1.5 transition-transform" />
            </motion.button>
          )}
        </div>

      </div>
    </section>
  );
};
