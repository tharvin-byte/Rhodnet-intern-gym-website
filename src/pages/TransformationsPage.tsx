import React, { useState, useMemo, useEffect } from 'react';
import { ArrowLeft, ArrowRight, ChevronDown, Filter, RotateCcw, ShieldCheck, Sparkles, X } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { ALL_TRANSFORMATIONS_PAGE_DATA } from '../data/gymData';
import type { TransformationItem } from '../types';
import { useReducedMotion } from '../hooks/useReducedMotion';

interface TransformationsPageProps {
  onBackToHome: () => void;
  onNavigateToSection?: (sectionId: string) => void;
  onOpenContact: () => void;
}

export const TransformationsPage: React.FC<TransformationsPageProps> = ({
  onBackToHome,
  onOpenContact,
}) => {
  const prefersReducedMotion = useReducedMotion();

  // Filters state
  const [selectedAge, setSelectedAge] = useState<string>('all');
  const [selectedGender, setSelectedGender] = useState<string>('all');
  const [selectedChallenge, setSelectedChallenge] = useState<string>('all');
  const [selectedTimeframe, setSelectedTimeframe] = useState<string>('all');
  const [selectedGoal, setSelectedGoal] = useState<string>('all');

  // Modal detail state
  const [activeStory, setActiveStory] = useState<TransformationItem | null>(null);

  // Close modal on Escape and prevent body scrolling while modal is open
  useEffect(() => {
    if (!activeStory) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setActiveStory(null);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [activeStory]);

  useEffect(() => {
    if (activeStory) {
      const prevOverflow = document.body.style.overflow;
      document.body.style.overflow = 'hidden';
      return () => {
        document.body.style.overflow = prevOverflow;
      };
    }
  }, [activeStory]);

  // Multi-attribute filtering logic matching reference
  const filteredTransformations = useMemo(() => {
    return ALL_TRANSFORMATIONS_PAGE_DATA.filter((item) => {
      // Age filter
      if (selectedAge !== 'all' && item.age) {
        if (selectedAge === 'under-30' && item.age >= 30) return false;
        if (selectedAge === '30-39' && (item.age < 30 || item.age > 39)) return false;
        if (selectedAge === '40-49' && (item.age < 40 || item.age > 49)) return false;
        if (selectedAge === '50+' && item.age < 50) return false;
      }

      // Gender filter
      if (selectedGender !== 'all' && item.gender) {
        if (item.gender.toLowerCase() !== selectedGender.toLowerCase()) return false;
      }

      // Challenge filter
      if (selectedChallenge !== 'all' && item.challenges) {
        if (!item.challenges.toLowerCase().includes(selectedChallenge.toLowerCase()) &&
            !item.category.toLowerCase().includes(selectedChallenge.toLowerCase())) {
          return false;
        }
      }

      // Timeframe filter
      if (selectedTimeframe !== 'all') {
        const months = parseInt(item.timeframe) || 0;
        if (selectedTimeframe === 'under-6' && months >= 6) return false;
        if (selectedTimeframe === '6-9' && (months < 6 || months > 9)) return false;
        if (selectedTimeframe === '9+' && months < 9) return false;
      }

      // Goals filter
      if (selectedGoal !== 'all') {
        if (selectedGoal === 'weight-loss' && item.category !== 'Weight Loss') return false;
        if (selectedGoal === 'muscle-gain' && item.category !== 'Muscle Gain') return false;
        if (selectedGoal === 'strength' && item.category !== 'Strength') return false;
        if (selectedGoal === 'fitness' && item.category !== 'Fitness') return false;
      }

      return true;
    });
  }, [selectedAge, selectedGender, selectedChallenge, selectedTimeframe, selectedGoal]);

  const hasActiveFilters =
    selectedAge !== 'all' ||
    selectedGender !== 'all' ||
    selectedChallenge !== 'all' ||
    selectedTimeframe !== 'all' ||
    selectedGoal !== 'all';

  const resetFilters = () => {
    setSelectedAge('all');
    setSelectedGender('all');
    setSelectedChallenge('all');
    setSelectedTimeframe('all');
    setSelectedGoal('all');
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
            <span>EVIDENCE OF RESULTS</span>
          </div>

          <h1 className="text-4xl sm:text-5xl md:text-6xl font-black uppercase tracking-tight text-white mb-6 leading-tight">
            CLIENT <span className="text-transparent bg-clip-text bg-gradient-to-r from-[#f97316] via-[#fb923c] to-amber-200">TRANSFORMATIONS</span>
          </h1>

          <p className="text-base sm:text-lg text-zinc-300 font-normal leading-relaxed">
            100% natural, science-backed transformations. We don't guess; we measure metrics, analyze biomechanics, and optimize metabolic response.
          </p>
        </div>

        {/* Multi-Dropdown Filters Bar (Exact Reference Match) */}
        <div className="bg-[#101014] border border-white/10 rounded-2xl p-4 sm:p-5 mb-10 shadow-2xl">
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
            
            {/* 1. Age Filter */}
            <div className="relative">
              <label htmlFor="filter-age" className="block text-[10px] font-bold uppercase tracking-wider text-zinc-400 mb-1">
                Age
              </label>
              <div className="relative">
                <select
                  id="filter-age"
                  value={selectedAge}
                  onChange={(e) => setSelectedAge(e.target.value)}
                  className="w-full appearance-none bg-zinc-900 border border-white/10 text-white text-xs font-semibold py-2.5 px-3 rounded-xl pr-8 focus:outline-none focus:border-[#f97316] cursor-pointer"
                >
                  <option value="all">All Ages</option>
                  <option value="under-30">Under 30</option>
                  <option value="30-39">30 – 39</option>
                  <option value="40-49">40 – 49</option>
                  <option value="50+">50+ Years</option>
                </select>
                <ChevronDown className="w-3.5 h-3.5 text-zinc-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              </div>
            </div>

            {/* 2. Gender Filter */}
            <div className="relative">
              <label htmlFor="filter-gender" className="block text-[10px] font-bold uppercase tracking-wider text-zinc-400 mb-1">
                Gender
              </label>
              <div className="relative">
                <select
                  id="filter-gender"
                  value={selectedGender}
                  onChange={(e) => setSelectedGender(e.target.value)}
                  className="w-full appearance-none bg-zinc-900 border border-white/10 text-white text-xs font-semibold py-2.5 px-3 rounded-xl pr-8 focus:outline-none focus:border-[#f97316] cursor-pointer"
                >
                  <option value="all">All Genders</option>
                  <option value="male">Male</option>
                  <option value="female">Female</option>
                </select>
                <ChevronDown className="w-3.5 h-3.5 text-zinc-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              </div>
            </div>

            {/* 3. Challenges Filter */}
            <div className="relative">
              <label htmlFor="filter-challenge" className="block text-[10px] font-bold uppercase tracking-wider text-zinc-400 mb-1">
                Challenges
              </label>
              <div className="relative">
                <select
                  id="filter-challenge"
                  value={selectedChallenge}
                  onChange={(e) => setSelectedChallenge(e.target.value)}
                  className="w-full appearance-none bg-zinc-900 border border-white/10 text-white text-xs font-semibold py-2.5 px-3 rounded-xl pr-8 focus:outline-none focus:border-[#f97316] cursor-pointer"
                >
                  <option value="all">All Challenges</option>
                  <option value="fat loss">Fat Loss</option>
                  <option value="muscle gain">Muscle Gain</option>
                  <option value="joint">Joint / Posture</option>
                  <option value="endurance">Endurance</option>
                  <option value="metabolic">Metabolic / Health</option>
                </select>
                <ChevronDown className="w-3.5 h-3.5 text-zinc-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              </div>
            </div>

            {/* 4. Timeframe Filter */}
            <div className="relative">
              <label htmlFor="filter-timeframe" className="block text-[10px] font-bold uppercase tracking-wider text-zinc-400 mb-1">
                Timeframe
              </label>
              <div className="relative">
                <select
                  id="filter-timeframe"
                  value={selectedTimeframe}
                  onChange={(e) => setSelectedTimeframe(e.target.value)}
                  className="w-full appearance-none bg-zinc-900 border border-white/10 text-white text-xs font-semibold py-2.5 px-3 rounded-xl pr-8 focus:outline-none focus:border-[#f97316] cursor-pointer"
                >
                  <option value="all">All Timeframes</option>
                  <option value="under-6">Under 6 Months</option>
                  <option value="6-9">6 – 9 Months</option>
                  <option value="9+">9+ Months</option>
                </select>
                <ChevronDown className="w-3.5 h-3.5 text-zinc-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              </div>
            </div>

            {/* 5. Goals Filter */}
            <div className="relative col-span-2 sm:col-span-1">
              <label htmlFor="filter-goal" className="block text-[10px] font-bold uppercase tracking-wider text-zinc-400 mb-1">
                Goals
              </label>
              <div className="relative">
                <select
                  id="filter-goal"
                  value={selectedGoal}
                  onChange={(e) => setSelectedGoal(e.target.value)}
                  className="w-full appearance-none bg-zinc-900 border border-white/10 text-white text-xs font-semibold py-2.5 px-3 rounded-xl pr-8 focus:outline-none focus:border-[#f97316] cursor-pointer"
                >
                  <option value="all">All Goals</option>
                  <option value="weight-loss">Weight Loss</option>
                  <option value="muscle-gain">Muscle Gain</option>
                  <option value="strength">Raw Strength</option>
                  <option value="fitness">Conditioning</option>
                </select>
                <ChevronDown className="w-3.5 h-3.5 text-zinc-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              </div>
            </div>

          </div>

          {/* Results Counter and Active Filter Bar */}
          <div className="mt-4 pt-4 border-t border-white/5 flex flex-wrap items-center justify-between gap-3 text-xs">
            <span className="text-zinc-400 font-medium">
              <strong className="text-white font-bold">{filteredTransformations.length}</strong> transformations found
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

        {/* Transformations Grid (Matching the exact card layout of reference images) */}
        {filteredTransformations.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 sm:gap-8 mb-16">
            {filteredTransformations.map((item) => {
              const displayName = item.name || item.memberLabel.split('—')[0].trim();
              const displayAge = item.age ? `AGE ${item.age}` : '';
              const displayCategory = item.category.toUpperCase();
              const displayTimeframe = item.timeframe.toUpperCase();

              return (
                <motion.div
                  key={item.id}
                  initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: 20 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, margin: '-40px' }}
                  transition={{ duration: 0.4 }}
                  onClick={() => setActiveStory(item)}
                  className="group bg-[#101014] border border-white/10 hover:border-[#f97316]/50 rounded-2xl overflow-hidden shadow-xl hover:shadow-2xl hover:shadow-[#f97316]/10 transition-all duration-300 flex flex-col justify-between cursor-pointer"
                >
                  <div>
                    {/* Dual Before / After Image Container */}
                    <div className="relative aspect-[16/10] grid grid-cols-2 gap-1 bg-black overflow-hidden">
                      {/* Before Image */}
                      <div className="relative h-full overflow-hidden">
                        <img
                          src={item.beforeImage}
                          alt={`${displayName} Before Transformation`}
                          loading="lazy"
                          className="w-full h-full object-cover object-top transition-transform duration-500 group-hover:scale-105"
                        />
                        <span className="absolute bottom-2.5 left-2.5 bg-black/85 backdrop-blur-xs text-[10px] font-black uppercase px-2 py-0.5 rounded text-zinc-300 border border-white/10 tracking-wider">
                          BEFORE
                        </span>
                      </div>

                      {/* After Image */}
                      <div className="relative h-full overflow-hidden">
                        <img
                          src={item.afterImage}
                          alt={`${displayName} After Progress`}
                          loading="lazy"
                          className="w-full h-full object-cover object-top transition-transform duration-500 group-hover:scale-105"
                        />
                        <span className="absolute bottom-2.5 right-2.5 bg-[#f97316] text-black text-[10px] font-black uppercase px-2 py-0.5 rounded tracking-wider shadow-md">
                          AFTER
                        </span>
                      </div>

                      {/* Hover Overlay: "READ FULL STORY" */}
                      <div className="absolute inset-0 bg-black/60 backdrop-blur-[2px] opacity-0 group-hover:opacity-100 transition-opacity duration-200 flex items-center justify-center p-4">
                        <span className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-[#f97316] text-black font-extrabold text-xs uppercase tracking-wider shadow-xl transform translate-y-2 group-hover:translate-y-0 transition-transform duration-200">
                          <span>Read Full Story</span>
                          <ArrowRight className="w-3.5 h-3.5" />
                        </span>
                      </div>
                    </div>

                    {/* Member Details */}
                    <div className="p-5 sm:p-6">
                      <h3 className="text-xl font-black uppercase tracking-tight text-white group-hover:text-[#f97316] transition-colors mb-1.5">
                        {displayName}
                      </h3>

                      {/* Metadata Line: AGE • FAT LOSS • 7 MONTHS */}
                      <div className="flex flex-wrap items-center gap-x-2 text-xs font-semibold text-zinc-400 uppercase tracking-wider mb-4">
                        {displayAge && <span>{displayAge}</span>}
                        {displayAge && <span className="text-zinc-600">•</span>}
                        <span className="text-[#fb923c]">{displayCategory}</span>
                        <span className="text-zinc-600">•</span>
                        <span>{displayTimeframe}</span>
                      </div>

                      {/* Result Headline */}
                      <p className="text-sm font-bold text-zinc-200 leading-snug mb-3">
                        {item.resultLabel}
                      </p>

                      {/* Story Excerpt */}
                      <p className="text-xs text-zinc-400 line-clamp-2 leading-relaxed mb-4">
                        {item.story}
                      </p>

                      {/* Tag Badges */}
                      {item.tags && item.tags.length > 0 && (
                        <div className="flex flex-wrap gap-1.5 pt-2 border-t border-white/5">
                          {item.tags.map((tag) => (
                            <span
                              key={tag}
                              className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-white/5 text-zinc-300 border border-white/5"
                            >
                              {tag}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Verified Footer */}
                  <div className="px-5 sm:px-6 py-3 bg-zinc-950/80 border-t border-white/5 flex items-center justify-between text-[11px] text-zinc-400">
                    <span className="truncate">{item.memberLabel}</span>
                    <span className="flex items-center gap-1 text-[#f97316] font-semibold">
                      <ShieldCheck className="w-3.5 h-3.5" />
                      <span>Verified</span>
                    </span>
                  </div>
                </motion.div>
              );
            })}
          </div>
        ) : (
          /* Empty Search State */
          <div className="bg-[#101014] border border-white/10 rounded-2xl p-12 text-center max-w-lg mx-auto mb-16">
            <Filter className="w-10 h-10 text-zinc-500 mx-auto mb-3" />
            <h3 className="text-lg font-bold uppercase text-white mb-2">No matching transformations</h3>
            <p className="text-xs text-zinc-400 mb-6">
              No client logs match your exact filter combination. Try adjusting the filter criteria or resetting.
            </p>
            <button
              onClick={resetFilters}
              className="py-2.5 px-6 rounded-full bg-[#f97316] text-black font-extrabold text-xs uppercase tracking-wider cursor-pointer"
            >
              Reset Filters
            </button>
          </div>
        )}

        {/* Bottom Call to Action Section */}
        <div className="bg-gradient-to-r from-zinc-950 via-zinc-900 to-zinc-950 border border-white/10 rounded-3xl p-8 sm:p-12 text-center relative overflow-hidden shadow-2xl">
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[500px] h-[250px] bg-[#f97316]/10 blur-[100px] rounded-full pointer-events-none" />
          
          <div className="relative z-10 max-w-2xl mx-auto">
            <span className="text-xs font-bold uppercase tracking-widest text-[#f97316] block mb-2">
              READY TO WRITE YOUR OWN STORY?
            </span>
            <h2 className="text-3xl sm:text-4xl font-black uppercase tracking-tight text-white mb-4">
              TAKE THE FIRST STEP TODAY
            </h2>
            <p className="text-sm sm:text-base text-zinc-300 mb-8 leading-relaxed">
              Every single transformation you see on this wall started with a single conversation. Meet with our biomechanics coaching team for a movement assessment and personalized training roadmap.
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

      {/* Case Study Detail Modal */}
      <AnimatePresence>
        {activeStory && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md"
            onClick={() => setActiveStory(null)}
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
                onClick={() => setActiveStory(null)}
                className="absolute top-4 right-4 z-20 w-8 h-8 rounded-full bg-black/60 hover:bg-zinc-800 text-zinc-400 hover:text-white flex items-center justify-center transition-colors cursor-pointer"
                aria-label="Close story detail"
              >
                <X className="w-4 h-4" />
              </button>

              {/* Modal Body */}
              <div className="p-6 sm:p-8 space-y-6">
                
                {/* Images comparison */}
                <div className="grid grid-cols-2 gap-2 aspect-[16/10] rounded-xl overflow-hidden border border-white/10 bg-black">
                  <div className="relative">
                    <img
                      src={activeStory.beforeImage}
                      alt={`${activeStory.name || activeStory.memberLabel} Before Transformation`}
                      className="w-full h-full object-cover object-top"
                    />
                    <span className="absolute bottom-2 left-2 bg-black/85 backdrop-blur-xs text-[10px] font-black uppercase px-2 py-0.5 rounded text-zinc-300 border border-white/10 tracking-wider">
                      BEFORE
                    </span>
                  </div>
                  <div className="relative">
                    <img
                      src={activeStory.afterImage}
                      alt={`${activeStory.name || activeStory.memberLabel} After Transformation`}
                      className="w-full h-full object-cover object-top"
                    />
                    <span className="absolute bottom-2 right-2 bg-[#f97316] text-black text-[10px] font-black uppercase px-2 py-0.5 rounded tracking-wider shadow-md">
                      AFTER
                    </span>
                  </div>
                </div>

                {/* Title & Metadata */}
                <div>
                  <div className="flex items-center gap-2 text-xs font-bold uppercase text-[#f97316] mb-1">
                    <span>{activeStory.category}</span>
                    <span>•</span>
                    <span className="text-zinc-400">{activeStory.timeframe}</span>
                  </div>
                  <h3 className="text-2xl font-black uppercase text-white mb-2">
                    {activeStory.name || activeStory.memberLabel}
                  </h3>
                  <p className="text-sm font-bold text-zinc-200">
                    {activeStory.resultLabel}
                  </p>
                </div>

                {/* Stat Comparison Pill */}
                {(activeStory.startingStats || activeStory.achievedStats) && (
                  <div className="grid grid-cols-2 gap-3 p-4 rounded-xl bg-zinc-950 border border-white/5">
                    <div>
                      <span className="text-[10px] font-bold uppercase text-zinc-400 block mb-1">Starting Baseline</span>
                      <p className="text-xs font-semibold text-zinc-300">{activeStory.startingStats || 'Baseline assessment logged'}</p>
                    </div>
                    <div>
                      <span className="text-[10px] font-bold uppercase text-[#f97316] block mb-1">Achieved Milestone</span>
                      <p className="text-xs font-semibold text-white">{activeStory.achievedStats || 'Target achieved'}</p>
                    </div>
                  </div>
                )}

                {/* Detailed Story Narrative */}
                <div>
                  <h4 className="text-xs font-bold uppercase tracking-wider text-zinc-400 mb-2">
                    Progression Protocol & Strategy
                  </h4>
                  <p className="text-xs sm:text-sm text-zinc-300 leading-relaxed">
                    {activeStory.story}
                  </p>
                </div>

                {/* Coach Notes */}
                {activeStory.coachNotes && (
                  <div className="p-4 rounded-xl bg-[#f97316]/10 border border-[#f97316]/20">
                    <h5 className="text-[11px] font-bold uppercase tracking-wider text-[#f97316] mb-1">
                      Coaching Directive
                    </h5>
                    <p className="text-xs text-zinc-300 leading-relaxed">
                      {activeStory.coachNotes}
                    </p>
                  </div>
                )}

                {/* Action Buttons */}
                <div className="pt-2 flex flex-col sm:flex-row gap-3">
                  <button
                    onClick={() => {
                      setActiveStory(null);
                      onOpenContact();
                    }}
                    className="flex-1 py-3.5 rounded-xl bg-[#f97316] hover:bg-[#fb923c] text-black font-extrabold text-xs uppercase tracking-wider flex items-center justify-center gap-2 cursor-pointer transition-colors shadow-lg shadow-[#f97316]/20"
                  >
                    <span>Start Similar Program</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => setActiveStory(null)}
                    className="py-3.5 px-6 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-zinc-300 hover:text-white font-semibold text-xs transition-colors cursor-pointer"
                  >
                    Close Case Study
                  </button>
                </div>

              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Footer */}
      <footer className="bg-[#050507] border-t border-white/10 py-8 text-center text-xs text-zinc-500">
        <div className="max-w-7xl mx-auto px-4">
          <p>© 2026 FitClub. All transformation logs documented with member consent.</p>
        </div>
      </footer>

    </div>
  );
};
