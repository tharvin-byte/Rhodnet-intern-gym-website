import React, { useState, useMemo, useEffect } from 'react';
import { ArrowLeft, ArrowRight, ChevronDown, RotateCcw, Sparkles, Star, Play, CheckCircle2, X } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { ALL_EXPERIENCES_PAGE_DATA } from '../data/gymData';
import type { ExperienceItem } from '../types';
import { useReducedMotion } from '../hooks/useReducedMotion';

interface ExperiencePageProps {
  onBackToHome: () => void;
  onOpenContact: () => void;
}

export const ExperiencePage: React.FC<ExperiencePageProps> = ({
  onBackToHome,
  onOpenContact,
}) => {
  const prefersReducedMotion = useReducedMotion();

  // Filters state
  const [selectedType, setSelectedType] = useState<string>('all');
  const [selectedService, setSelectedService] = useState<string>('all');
  const [selectedRating, setSelectedRating] = useState<string>('all');

  // Video/Story modal playback state
  const [activeMedia, setActiveMedia] = useState<ExperienceItem | null>(null);

  // Close modal on Escape and prevent body scrolling
  useEffect(() => {
    if (!activeMedia) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setActiveMedia(null);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [activeMedia]);

  useEffect(() => {
    if (activeMedia) {
      const prevOverflow = document.body.style.overflow;
      document.body.style.overflow = 'hidden';
      return () => {
        document.body.style.overflow = prevOverflow;
      };
    }
  }, [activeMedia]);

  // Multi-attribute filtering logic
  const filteredExperiences = useMemo(() => {
    return ALL_EXPERIENCES_PAGE_DATA.filter((item) => {
      // Type filter
      if (selectedType !== 'all') {
        if (selectedType === 'videos' && item.type !== 'Videos') return false;
        if (selectedType === 'images' && item.type !== 'Images') return false;
        if (selectedType === 'stories' && item.type !== 'Member Stories') return false;
      }

      // Service filter
      if (selectedService !== 'all' && item.service) {
        if (!item.service.toLowerCase().includes(selectedService.toLowerCase()) &&
            !item.tag.toLowerCase().includes(selectedService.toLowerCase())) {
          return false;
        }
      }

      // Rating filter
      if (selectedRating === '5-star' && item.rating !== 5) {
        return false;
      }

      return true;
    });
  }, [selectedType, selectedService, selectedRating]);

  const hasActiveFilters =
    selectedType !== 'all' ||
    selectedService !== 'all' ||
    selectedRating !== 'all';

  const resetFilters = () => {
    setSelectedType('all');
    setSelectedService('all');
    setSelectedRating('all');
  };

  return (
    <div className="min-h-screen bg-[#070709] text-white flex flex-col font-sans selection:bg-[#f97316] selection:text-black">
      
      {/* Top Navigation Header for Dedicated Page */}
      <header className="sticky top-0 z-40 bg-[#09090b]/90 backdrop-blur-xl border-b border-white/10 py-3.5">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex items-center justify-between">
          
          {/* Brand Logo & Back to Home */}
          <div className="flex items-center gap-6">
            <button
              onClick={onBackToHome}
              className="flex items-center gap-2.5 group cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#f97316] rounded-lg"
              aria-label="Back to FitClub Home"
            >
              <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-[#f97316] to-[#ea580c] flex items-center justify-center text-black font-black text-lg tracking-tighter shadow-md shadow-[#f97316]/20">
                FC
              </div>
              <span className="text-xl font-black tracking-wider text-white">
                FIT<span className="text-[#f97316]">CLUB</span>
              </span>
            </button>

            <button
              onClick={onBackToHome}
              className="inline-flex items-center gap-1.5 sm:gap-2 px-2.5 sm:px-3 py-1.5 rounded-full bg-white/5 hover:bg-white/10 border border-white/10 text-xs font-semibold text-zinc-300 hover:text-white transition-colors cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Back to Home</span>
            </button>
          </div>

          {/* Action Button */}
          <div className="flex items-center gap-3">
            <button
              onClick={onOpenContact}
              className="inline-flex items-center gap-2 text-xs uppercase tracking-wider font-extrabold bg-[#f97316] hover:bg-[#fb923c] text-black px-3.5 sm:px-5 py-2 sm:py-2.5 rounded-full transition-all duration-200 cursor-pointer shadow-md shadow-[#f97316]/25"
            >
              <span>Book a Free Call</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

        </div>
      </header>

      {/* Main Content Area */}
      <main className="flex-1 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 md:py-20 w-full">
        
        {/* Dedicated Page Hero Header */}
        <div className="text-center max-w-3xl mx-auto mb-12 sm:mb-16">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/5 border border-white/10 text-xs font-bold uppercase tracking-widest text-[#f97316] mb-4 shadow-sm">
            <Sparkles className="w-3.5 h-3.5" />
            <span>MEMBER EXPERIENCES &amp; REVIEWS</span>
          </div>

          <h1 className="text-4xl sm:text-6xl md:text-7xl font-black uppercase tracking-tight text-white leading-[0.98] mb-6">
            REAL MEMBERS. <span className="text-transparent bg-clip-text bg-gradient-to-r from-[#f97316] via-[#fb923c] to-amber-200">AUTHENTIC EXPERIENCES.</span>
          </h1>

          <p className="text-base sm:text-lg text-zinc-300 font-normal leading-relaxed">
            Real feedback, verified coach reviews, and unfiltered breakthroughs from athletes across our strength, calisthenics, longevity, and conditioning programs.
          </p>
        </div>

        {/* Multi-Dropdown Filter Bar */}
        <div className="bg-[#121217] border border-white/10 rounded-2xl p-4 sm:p-6 mb-12 shadow-2xl">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            
            {/* 1. Media Type Filter */}
            <div className="relative">
              <label htmlFor="filter-type" className="block text-[10px] font-bold uppercase tracking-wider text-zinc-400 mb-1">
                Media &amp; Review Format
              </label>
              <div className="relative">
                <select
                  id="filter-type"
                  value={selectedType}
                  onChange={(e) => setSelectedType(e.target.value)}
                  className="w-full appearance-none bg-zinc-900 border border-white/10 text-white text-xs font-semibold py-2.5 px-3 rounded-xl pr-8 focus:outline-none focus:border-[#f97316] cursor-pointer"
                >
                  <option value="all">All Formats</option>
                  <option value="videos">Video Reviews &amp; Clips</option>
                  <option value="stories">Member Story Quotes</option>
                  <option value="images">Facility Photos &amp; Highlights</option>
                </select>
                <ChevronDown className="w-3.5 h-3.5 text-zinc-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              </div>
            </div>

            {/* 2. Coaching Service Filter */}
            <div className="relative">
              <label htmlFor="filter-service" className="block text-[10px] font-bold uppercase tracking-wider text-zinc-400 mb-1">
                Training Program / Service
              </label>
              <div className="relative">
                <select
                  id="filter-service"
                  value={selectedService}
                  onChange={(e) => setSelectedService(e.target.value)}
                  className="w-full appearance-none bg-zinc-900 border border-white/10 text-white text-xs font-semibold py-2.5 px-3 rounded-xl pr-8 focus:outline-none focus:border-[#f97316] cursor-pointer"
                >
                  <option value="all">All Programs &amp; Services</option>
                  <option value="conditioning">Squad &amp; Turf Conditioning</option>
                  <option value="strength">Strength &amp; Barbell Platforms</option>
                  <option value="biomechanics">1-on-1 Biomechanics Coaching</option>
                  <option value="prenatal">Prenatal &amp; Postnatal Coaching</option>
                  <option value="calisthenics">Calisthenics &amp; Bodyweight</option>
                  <option value="longevity">Longevity &amp; Active Aging</option>
                  <option value="competition">Competition &amp; Athlete Prep</option>
                </select>
                <ChevronDown className="w-3.5 h-3.5 text-zinc-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              </div>
            </div>

            {/* 3. Rating Filter */}
            <div className="relative">
              <label htmlFor="filter-rating" className="block text-[10px] font-bold uppercase tracking-wider text-zinc-400 mb-1">
                Member Rating
              </label>
              <div className="relative">
                <select
                  id="filter-rating"
                  value={selectedRating}
                  onChange={(e) => setSelectedRating(e.target.value)}
                  className="w-full appearance-none bg-zinc-900 border border-white/10 text-white text-xs font-semibold py-2.5 px-3 rounded-xl pr-8 focus:outline-none focus:border-[#f97316] cursor-pointer"
                >
                  <option value="all">All Ratings (4.9+ Avg)</option>
                  <option value="5-star">5-Star Verified Only</option>
                </select>
                <ChevronDown className="w-3.5 h-3.5 text-zinc-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              </div>
            </div>

          </div>

          {/* Results Counter and Active Filter Bar */}
          <div className="mt-4 pt-4 border-t border-white/5 flex flex-wrap items-center justify-between gap-3 text-xs">
            <span className="text-zinc-400 font-medium">
              <strong className="text-white font-bold">{filteredExperiences.length}</strong> member experiences found
            </span>

            {hasActiveFilters && (
              <button
                onClick={resetFilters}
                className="inline-flex items-center gap-1.5 text-xs text-[#f97316] hover:text-[#fb923c] font-semibold cursor-pointer transition-colors"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Reset all filters</span>
              </button>
            )}
          </div>
        </div>

        {/* Experiences Grid */}
        {filteredExperiences.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 sm:gap-8 mb-16">
            {filteredExperiences.map((item) => {
              const isVideo = item.type === 'Videos';

              return (
                <motion.div
                  key={item.id}
                  initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: 20 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, margin: '-40px' }}
                  transition={{ duration: 0.4 }}
                  onClick={() => setActiveMedia(item)}
                  className="group bg-[#121217] border border-white/10 hover:border-[#f97316]/50 rounded-2xl overflow-hidden shadow-xl hover:shadow-2xl hover:shadow-[#f97316]/10 transition-all duration-300 flex flex-col justify-between cursor-pointer"
                >
                  <div>
                    {/* Media Thumbnail Container */}
                    <div className="relative aspect-[16/10] bg-zinc-950 overflow-hidden">
                      <img
                        src={item.thumbnail}
                        alt={item.title}
                        loading="lazy"
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/30 to-transparent pointer-events-none" />

                      {/* Format Badge */}
                      <span className="absolute top-3 left-3 bg-black/85 backdrop-blur-md text-[10px] font-bold uppercase tracking-wider text-[#f97316] px-2.5 py-1 rounded border border-white/10">
                        {item.categoryLabel}
                      </span>

                      {/* Service Tag */}
                      <span className="absolute top-3 right-3 bg-black/85 backdrop-blur-md text-[10px] font-semibold text-zinc-300 px-2 py-0.5 rounded border border-white/10">
                        {item.tag}
                      </span>

                      {/* Video Play Button Overlay */}
                      {isVideo && (
                        <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                          <div className="w-12 h-12 rounded-full bg-[#f97316] text-black flex items-center justify-center shadow-lg group-hover:scale-110 transition-transform">
                            <Play className="w-5 h-5 ml-0.5 fill-current" />
                          </div>
                        </div>
                      )}

                      {/* Star Rating Overlay */}
                      <div className="absolute bottom-3 left-3 flex items-center gap-1 bg-black/75 px-2 py-0.5 rounded backdrop-blur-xs">
                        {[...Array(item.rating || 5)].map((_, i) => (
                          <Star key={i} className="w-3.5 h-3.5 text-amber-400 fill-amber-400" />
                        ))}
                      </div>
                    </div>

                    {/* Card Content */}
                    <div className="p-6">
                      <span className="text-[11px] font-bold uppercase tracking-wider text-[#f97316] block mb-1.5">
                        {item.service}
                      </span>

                      <h3 className="text-base sm:text-lg font-black uppercase text-white leading-snug mb-3 group-hover:text-[#f97316] transition-colors">
                        {item.title}
                      </h3>

                      <p className="text-xs sm:text-sm text-zinc-300 leading-relaxed line-clamp-3">
                        {item.excerpt}
                      </p>
                    </div>
                  </div>

                  {/* Card Footer: Verified Reviewer Info */}
                  <div className="px-6 pb-6 pt-3 border-t border-white/5 flex items-center justify-between text-xs text-zinc-400">
                    <span className="font-semibold text-zinc-300 truncate max-w-[200px]">
                      {item.authorOrSpeaker}
                    </span>
                    <span className="inline-flex items-center gap-1 text-[11px] text-[#f97316] font-bold uppercase shrink-0">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>Verified</span>
                    </span>
                  </div>
                </motion.div>
              );
            })}
          </div>
        ) : (
          <div className="text-center py-20 bg-zinc-950/60 border border-white/10 rounded-2xl mb-16">
            <p className="text-zinc-400 text-sm mb-4">No reviews match your selected filters.</p>
            <button
              onClick={resetFilters}
              className="px-5 py-2.5 rounded-full bg-[#f97316] text-black font-extrabold text-xs uppercase tracking-wider hover:bg-[#fb923c] transition-colors cursor-pointer"
            >
              Reset Filters
            </button>
          </div>
        )}

        {/* Bottom Consultation Callout */}
        <div className="bg-gradient-to-r from-zinc-950 via-zinc-900 to-zinc-950 border border-white/10 rounded-3xl p-8 sm:p-12 text-center relative overflow-hidden shadow-2xl">
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[500px] h-[250px] bg-[#f97316]/10 blur-[100px] rounded-full pointer-events-none" />
          
          <div className="relative z-10 max-w-2xl mx-auto">
            <span className="text-xs font-black uppercase tracking-widest text-[#f97316] mb-3 block">
              EXPERIENCE THE DIFFERENCE IN PERSON
            </span>
            <h2 className="text-3xl sm:text-4xl md:text-5xl font-black uppercase tracking-tight text-white mb-4">
              READY FOR YOUR BREAKTHROUGH?
            </h2>
            <p className="text-sm sm:text-base text-zinc-300 mb-8 leading-relaxed">
              Meet with our biomechanics coaching team for a personalized movement screen, trial our competition platforms, and feel the coaching atmosphere firsthand.
            </p>
            <button
              onClick={onOpenContact}
              className="inline-flex items-center gap-3 bg-[#f97316] hover:bg-[#fb923c] text-black font-extrabold text-sm sm:text-base px-8 py-4 rounded-xl shadow-xl shadow-[#f97316]/25 hover:shadow-[#f97316]/40 transition-all duration-200 cursor-pointer"
            >
              <span>Book Your Free Consultation</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>

      </main>

      {/* Video & Story Playback Modal */}
      <AnimatePresence>
        {activeMedia && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-md"
            onClick={() => setActiveMedia(null)}
          >
            <motion.div
              initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, scale: 0.95 }}
              onClick={(e) => e.stopPropagation()}
              className="bg-[#121217] border border-white/15 rounded-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto shadow-2xl relative"
            >
              {/* Close Button */}
              <button
                onClick={() => setActiveMedia(null)}
                className="absolute top-4 right-4 z-20 w-8 h-8 rounded-full bg-black/60 hover:bg-zinc-800 text-zinc-400 hover:text-white flex items-center justify-center transition-colors cursor-pointer"
                aria-label="Close review"
              >
                <X className="w-4 h-4" />
              </button>

              {/* Media Player or Large Image */}
              <div className="relative aspect-video bg-black">
                {activeMedia.videoUrl ? (
                  <video
                    src={activeMedia.videoUrl}
                    controls
                    autoPlay
                    playsInline
                    className="w-full h-full object-cover"
                  >
                    Your browser does not support the video tag.
                  </video>
                ) : (
                  <img
                    src={activeMedia.thumbnail}
                    alt={activeMedia.title}
                    className="w-full h-full object-cover"
                  />
                )}
              </div>

              {/* Modal Body */}
              <div className="p-6 sm:p-8 space-y-4">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold uppercase tracking-wider text-[#f97316]">
                    {activeMedia.service}
                  </span>
                  <div className="flex items-center gap-1">
                    {[...Array(activeMedia.rating || 5)].map((_, i) => (
                      <Star key={i} className="w-3.5 h-3.5 text-amber-400 fill-amber-400" />
                    ))}
                  </div>
                </div>

                <h3 className="text-xl sm:text-2xl font-black uppercase text-white leading-snug">
                  {activeMedia.title}
                </h3>

                <blockquote className="text-sm text-zinc-300 leading-relaxed italic border-l-2 border-[#f97316] pl-4 py-1">
                  {activeMedia.excerpt}
                </blockquote>

                <div className="pt-4 border-t border-white/10 flex items-center justify-between text-xs text-zinc-400">
                  <span className="font-semibold text-zinc-200">{activeMedia.authorOrSpeaker}</span>
                  <span className="text-[#f97316] font-bold uppercase">Verified Member Review</span>
                </div>

                <div className="pt-2 flex justify-end">
                  <button
                    onClick={() => {
                      setActiveMedia(null);
                      onOpenContact();
                    }}
                    className="w-full sm:w-auto px-6 py-3 rounded-xl bg-[#f97316] hover:bg-[#fb923c] text-black font-extrabold text-xs uppercase tracking-wider transition-colors cursor-pointer"
                  >
                    Train With Us
                  </button>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

    </div>
  );
};

