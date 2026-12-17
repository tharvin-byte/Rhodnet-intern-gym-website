import React, { useState } from 'react';
import { Minus, HeartPulse, Dumbbell, Shield, Award, Sparkles, CreditCard, Check } from 'lucide-react';
import { COMPARISON_MATRIX, SPECIALIZED_COMPARISON_MATRIX } from '../data/gymData';
import { Modal } from './Modal';

interface ComparePlansModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSelectPlan: (planName: string) => void;
}

export const ComparePlansModal: React.FC<ComparePlansModalProps> = ({
  isOpen,
  onClose,
  onSelectPlan,
}) => {
  const [matrixCategory, setMatrixCategory] = useState<'membership' | 'specialized'>('membership');

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Compare FitClub Plans & Programs"
      subtitle="Side-by-side feature matrix across standard memberships and specialized coaching programs"
      maxWidth="w-[96vw] max-w-6xl xl:max-w-7xl"
    >
      <div className="space-y-6">
        {/* Category Switcher Tabs */}
        <div className="flex flex-col sm:flex-row items-center justify-between gap-4 border-b border-white/10 pb-4">
          <div
            role="tablist"
            aria-label="Comparison category"
            className="flex max-w-full overflow-x-auto no-scrollbar p-1.5 rounded-2xl bg-zinc-950 border border-white/10 shadow-inner"
          >
            <button
              type="button"
              role="tab"
              aria-selected={matrixCategory === 'membership'}
              onClick={() => setMatrixCategory('membership')}
              className={`px-3.5 sm:px-6 py-2 sm:py-2.5 rounded-xl text-xs sm:text-sm font-extrabold uppercase tracking-wider transition-all duration-200 cursor-pointer flex items-center gap-2 whitespace-nowrap shrink-0 ${
                matrixCategory === 'membership'
                  ? 'bg-[#f97316] text-black shadow-lg shadow-[#f97316]/25 font-black'
                  : 'text-zinc-400 hover:text-white hover:bg-white/5'
              }`}
            >
              <CreditCard className="w-4 h-4 shrink-0" />
              <span>Standard Memberships (3 Tiers)</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={matrixCategory === 'specialized'}
              onClick={() => setMatrixCategory('specialized')}
              className={`px-3.5 sm:px-6 py-2 sm:py-2.5 rounded-xl text-xs sm:text-sm font-extrabold uppercase tracking-wider transition-all duration-200 cursor-pointer flex items-center gap-2 whitespace-nowrap shrink-0 ${
                matrixCategory === 'specialized'
                  ? 'bg-[#f97316] text-black shadow-lg shadow-[#f97316]/25 font-black'
                  : 'text-zinc-400 hover:text-white hover:bg-white/5'
              }`}
            >
              <Sparkles className="w-4 h-4 shrink-0" />
              <span>Specialized Coaching (4 Programs)</span>
            </button>
          </div>

          <div className="text-[11px] text-zinc-500 font-mono hidden md:block">
            {matrixCategory === 'membership' ? '3 Membership Tiers' : '4 Certified Specialist Tracks'}
          </div>
        </div>

        {/* =========================================================================
            MATRIX 1: STANDARD MEMBERSHIPS
           ========================================================================= */}
        {matrixCategory === 'membership' && (
          <div className="space-y-4 animate-fadeIn">
            {/* Table Responsive Wrapper with Sticky Header, Sticky Footer, and Sticky First Column */}
            <div className="overflow-x-auto rounded-2xl border border-white/10 bg-[#0e0e12] shadow-2xl max-h-[64vh] overflow-y-auto relative">
              <table className="w-full min-w-[780px] text-left border-collapse" role="table">
                <thead className="sticky top-0 z-30 bg-[#16161e] border-b border-white/10 text-xs uppercase tracking-wider shadow-md">
                  <tr>
                    {/* Column 1: Feature Header (Sticky Top-Left) */}
                    <th scope="col" className="p-3 sm:p-5 w-[135px] sm:w-[260px] font-black text-zinc-300 sticky left-0 z-40 bg-[#16161e] border-r border-white/10 shadow-[4px_0_12px_rgba(0,0,0,0.4)]">
                      Feature / Inclusions
                    </th>

                    {/* Column 2: Basic */}
                    <th scope="col" className="p-4 sm:p-5 text-center w-[220px]">
                      <div className="flex flex-col items-center">
                        <span className="text-[10px] font-black uppercase text-zinc-400 bg-white/5 px-2.5 py-0.5 rounded-full border border-white/10 mb-1.5">
                          Standard Access
                        </span>
                        <span className="text-base font-black text-white">Basic Plan</span>
                      </div>
                    </th>

                    {/* Column 3: Premium (Highlighted) */}
                    <th
                      scope="col"
                      className="p-4 sm:p-5 text-center w-[240px] bg-[#f97316]/10 border-x border-[#f97316]/30 relative"
                    >
                      <div className="flex flex-col items-center">
                        <span className="text-[10px] font-black uppercase text-black bg-[#f97316] px-2.5 py-0.5 rounded-full shadow-md shadow-[#f97316]/30 mb-1.5">
                          ★ Most Popular
                        </span>
                        <span className="text-base font-black text-white">Premium Plan</span>
                      </div>
                    </th>

                    {/* Column 4: Elite */}
                    <th scope="col" className="p-4 sm:p-5 text-center w-[220px]">
                      <div className="flex flex-col items-center">
                        <span className="text-[10px] font-black uppercase text-amber-300 bg-amber-500/10 px-2.5 py-0.5 rounded-full border border-amber-500/20 mb-1.5">
                          All-Inclusive VIP
                        </span>
                        <span className="text-base font-black text-white">Elite Plan</span>
                      </div>
                    </th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-white/5 bg-[#121217] text-xs sm:text-sm">
                  {COMPARISON_MATRIX.map((row, idx) => (
                    <tr
                      key={idx}
                      className="hover:bg-white/[0.025] transition-colors even:bg-white/[0.01]"
                    >
                      {/* Feature Label (Sticky Left) */}
                      <td className="p-4 sm:p-5 font-bold text-white text-xs sm:text-sm align-middle sticky left-0 z-20 bg-[#0e0e12] border-r border-white/10 shadow-[4px_0_10px_rgba(0,0,0,0.3)]">
                        {row.feature}
                      </td>

                      {/* Basic */}
                      <td className="p-4 sm:p-5 text-center text-zinc-300 font-medium align-middle">
                        {row.basic === '—' ? (
                          <Minus className="w-4 h-4 mx-auto text-zinc-600" />
                        ) : row.basic === 'Included' ? (
                          <div className="inline-flex items-center gap-1.5 text-zinc-200 font-semibold">
                            <Check className="w-3.5 h-3.5 text-zinc-400 stroke-[3]" />
                            <span>Included</span>
                          </div>
                        ) : (
                          <span>{row.basic}</span>
                        )}
                      </td>

                      {/* Premium (Highlighted Column) */}
                      <td className="p-4 sm:p-5 text-center text-white font-bold align-middle bg-[#f97316]/[0.03] border-x border-[#f97316]/20">
                        {row.premium === 'Included' ? (
                          <div className="inline-flex items-center gap-1.5 text-[#f97316] font-bold">
                            <Check className="w-3.5 h-3.5 text-[#f97316] stroke-[3]" />
                            <span>Included</span>
                          </div>
                        ) : (
                          <span>{row.premium}</span>
                        )}
                      </td>

                      {/* Elite */}
                      <td className="p-4 sm:p-5 text-center text-zinc-200 font-semibold align-middle">
                        {row.elite === 'Included' ? (
                          <div className="inline-flex items-center gap-1.5 text-emerald-400 font-bold">
                            <Check className="w-3.5 h-3.5 text-emerald-400 stroke-[3]" />
                            <span>Included</span>
                          </div>
                        ) : (
                          <span>{row.elite}</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>

                {/* Table Footer with Pinned Sticky Buttons */}
                <tfoot className="sticky bottom-0 z-30 bg-[#101017] border-t border-white/15 shadow-[0_-6px_20px_rgba(0,0,0,0.7)]">
                  <tr>
                    <td className="p-4 sm:p-5 text-xs text-zinc-400 font-mono align-middle sticky left-0 z-40 bg-[#101017] border-r border-white/10 shadow-[4px_0_10px_rgba(0,0,0,0.4)]">
                      Select plan to confirm tier
                    </td>

                    <td className="p-4 sm:p-5 text-center align-middle">
                      <button
                        type="button"
                        onClick={() => {
                          onSelectPlan('Basic Plan');
                          onClose();
                        }}
                        className="w-full py-2.5 px-3 rounded-xl bg-white/10 hover:bg-white/20 text-white font-bold text-xs uppercase tracking-wider transition-colors cursor-pointer"
                      >
                        Choose Basic
                      </button>
                    </td>

                    <td className="p-4 sm:p-5 text-center align-middle bg-[#f97316]/[0.05] border-x border-[#f97316]/25">
                      <button
                        type="button"
                        onClick={() => {
                          onSelectPlan('Premium Plan');
                          onClose();
                        }}
                        className="w-full py-2.5 px-3 rounded-xl bg-[#f97316] hover:bg-[#ea580c] text-black font-black text-xs uppercase tracking-wider transition-colors cursor-pointer shadow-lg shadow-[#f97316]/20"
                      >
                        Choose Premium
                      </button>
                    </td>

                    <td className="p-4 sm:p-5 text-center align-middle">
                      <button
                        type="button"
                        onClick={() => {
                          onSelectPlan('Elite Plan');
                          onClose();
                        }}
                        className="w-full py-2.5 px-3 rounded-xl bg-white/10 hover:bg-white/20 text-white font-bold text-xs uppercase tracking-wider transition-colors cursor-pointer"
                      >
                        Choose Elite
                      </button>
                    </td>
                  </tr>
                </tfoot>
              </table>
            </div>

            <p className="text-[11px] text-zinc-500 text-center font-mono">
              💡 Turnstile credentials and facility hours synchronize immediately upon plan confirmation.
            </p>
          </div>
        )}

        {/* =========================================================================
            MATRIX 2: SPECIALIZED COACHING PROGRAMS
           ========================================================================= */}
        {matrixCategory === 'specialized' && (
          <div className="space-y-4 animate-fadeIn">
            {/* Table Responsive Wrapper with Sticky Header, Sticky Footer, and Sticky First Column */}
            <div className="overflow-x-auto rounded-2xl border border-white/10 bg-[#0e0e12] shadow-2xl max-h-[64vh] overflow-y-auto relative">
              <table className="w-full min-w-[980px] text-left border-collapse" role="table">
                <thead className="sticky top-0 z-30 bg-[#16161e] border-b border-white/10 text-xs uppercase tracking-wider shadow-md">
                  <tr>
                    {/* Column 1: Dimension Focus (Sticky Top-Left) */}
                    <th scope="col" className="p-4 sm:p-5 w-[230px] font-black text-zinc-300 sticky left-0 z-40 bg-[#16161e] border-r border-white/10 shadow-[4px_0_12px_rgba(0,0,0,0.4)]">
                      Program Focus
                    </th>

                    {/* Column 2: Prenatal & Postnatal */}
                    <th scope="col" className="p-4 sm:p-5 text-center w-[190px]">
                      <div className="flex flex-col items-center">
                        <div className="w-8 h-8 rounded-lg bg-[#f97316]/10 text-[#f97316] flex items-center justify-center mb-1.5 border border-[#f97316]/20">
                          <HeartPulse className="w-4 h-4" />
                        </div>
                        <span className="text-[10px] font-black uppercase text-[#f97316] mb-1">
                          Women's Health
                        </span>
                        <span className="text-sm font-black text-white leading-tight">
                          Prenatal &amp; Postnatal
                        </span>
                      </div>
                    </th>

                    {/* Column 3: Calisthenics */}
                    <th scope="col" className="p-4 sm:p-5 text-center w-[190px]">
                      <div className="flex flex-col items-center">
                        <div className="w-8 h-8 rounded-lg bg-white/5 text-[#f97316] flex items-center justify-center mb-1.5 border border-white/10">
                          <Dumbbell className="w-4 h-4" />
                        </div>
                        <span className="text-[10px] font-black uppercase text-zinc-400 mb-1">
                          Bodyweight &amp; Skill
                        </span>
                        <span className="text-sm font-black text-white leading-tight">
                          Calisthenics Mastery
                        </span>
                      </div>
                    </th>

                    {/* Column 4: Active Aging */}
                    <th scope="col" className="p-4 sm:p-5 text-center w-[190px]">
                      <div className="flex flex-col items-center">
                        <div className="w-8 h-8 rounded-lg bg-white/5 text-[#f97316] flex items-center justify-center mb-1.5 border border-white/10">
                          <Shield className="w-4 h-4" />
                        </div>
                        <span className="text-[10px] font-black uppercase text-zinc-400 mb-1">
                          Longevity (50+)
                        </span>
                        <span className="text-sm font-black text-white leading-tight">
                          Active Aging
                        </span>
                      </div>
                    </th>

                    {/* Column 5: Competition Prep */}
                    <th scope="col" className="p-4 sm:p-5 text-center w-[200px] bg-[#f97316]/10 border-l border-[#f97316]/30">
                      <div className="flex flex-col items-center">
                        <div className="w-8 h-8 rounded-lg bg-[#f97316] text-black flex items-center justify-center mb-1.5 shadow-md shadow-[#f97316]/30">
                          <Award className="w-4 h-4" />
                        </div>
                        <span className="text-[10px] font-black uppercase text-amber-300 mb-1">
                          High Performance
                        </span>
                        <span className="text-sm font-black text-white leading-tight">
                          Competition Peaking
                        </span>
                      </div>
                    </th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-white/5 bg-[#121217] text-xs sm:text-sm">
                  {SPECIALIZED_COMPARISON_MATRIX.map((row, idx) => (
                    <tr
                      key={idx}
                      className="hover:bg-white/[0.025] transition-colors even:bg-white/[0.01]"
                    >
                      {/* Feature Name (Sticky Left) */}
                      <td className="p-4 sm:p-5 font-bold text-white text-xs sm:text-sm align-middle sticky left-0 z-20 bg-[#0e0e12] border-r border-white/10 shadow-[4px_0_10px_rgba(0,0,0,0.3)]">
                        {row.feature}
                      </td>

                      {/* Prenatal */}
                      <td className="p-4 sm:p-5 text-center text-zinc-300 leading-relaxed align-middle">
                        {row.prenatal}
                      </td>

                      {/* Calisthenics */}
                      <td className="p-4 sm:p-5 text-center text-zinc-300 leading-relaxed align-middle">
                        {row.calisthenics}
                      </td>

                      {/* Aging */}
                      <td className="p-4 sm:p-5 text-center text-zinc-300 leading-relaxed align-middle">
                        {row.aging}
                      </td>

                      {/* Competition (Highlighted Column) */}
                      <td className="p-4 sm:p-5 text-center text-white font-semibold leading-relaxed align-middle bg-[#f97316]/[0.03] border-l border-[#f97316]/20">
                        {row.competition}
                      </td>
                    </tr>
                  ))}
                </tbody>

                {/* Table Footer with Pinned Sticky Buttons */}
                <tfoot className="sticky bottom-0 z-30 bg-[#101017] border-t border-white/15 shadow-[0_-6px_20px_rgba(0,0,0,0.7)]">
                  <tr>
                    <td className="p-4 sm:p-5 text-xs text-zinc-400 font-mono align-middle sticky left-0 z-40 bg-[#101017] border-r border-white/10 shadow-[4px_0_10px_rgba(0,0,0,0.4)]">
                      Select specialist track
                    </td>

                    <td className="p-4 sm:p-5 text-center align-middle">
                      <button
                        type="button"
                        onClick={() => {
                          onSelectPlan('Prenatal & Postnatal Coaching');
                          onClose();
                        }}
                        className="w-full py-2.5 px-3 rounded-xl bg-white/10 hover:bg-white/20 text-white font-bold text-xs uppercase tracking-wider transition-colors cursor-pointer"
                      >
                        Choose Prenatal
                      </button>
                    </td>

                    <td className="p-4 sm:p-5 text-center align-middle">
                      <button
                        type="button"
                        onClick={() => {
                          onSelectPlan('Calisthenics & Bodyweight Mastery');
                          onClose();
                        }}
                        className="w-full py-2.5 px-3 rounded-xl bg-white/10 hover:bg-white/20 text-white font-bold text-xs uppercase tracking-wider transition-colors cursor-pointer"
                      >
                        Choose Calisthenics
                      </button>
                    </td>

                    <td className="p-4 sm:p-5 text-center align-middle">
                      <button
                        type="button"
                        onClick={() => {
                          onSelectPlan('Active Aging & Longevity (50+)');
                          onClose();
                        }}
                        className="w-full py-2.5 px-3 rounded-xl bg-white/10 hover:bg-white/20 text-white font-bold text-xs uppercase tracking-wider transition-colors cursor-pointer"
                      >
                        Choose Active Aging
                      </button>
                    </td>

                    <td className="p-4 sm:p-5 text-center align-middle bg-[#f97316]/[0.05] border-l border-[#f97316]/25">
                      <button
                        type="button"
                        onClick={() => {
                          onSelectPlan('Competition & Athlete Peaking');
                          onClose();
                        }}
                        className="w-full py-2.5 px-3 rounded-xl bg-[#f97316] hover:bg-[#ea580c] text-black font-black text-xs uppercase tracking-wider transition-colors cursor-pointer shadow-lg shadow-[#f97316]/20"
                      >
                        Choose Competition
                      </button>
                    </td>
                  </tr>
                </tfoot>
              </table>
            </div>

            <p className="text-[11px] text-zinc-500 text-center font-mono">
              💡 All specialized programs include customized coach assignments, intake clearance, and specialty equipment access.
            </p>
          </div>
        )}
      </div>
    </Modal>
  );
};
