import React from 'react';
import { Minus } from 'lucide-react';
import { COMPARISON_MATRIX } from '../data/gymData';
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
  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Compare FitClub Membership Plans"
      subtitle="Feature matrix and inclusions across our three membership tiers"
      maxWidth="max-w-4xl"
    >
      <div className="space-y-6">
        
        {/* Table responsive wrapper */}
        <div className="overflow-x-auto border border-white/10 rounded-2xl">
          <table className="w-full text-left text-sm" role="table">
            <thead>
              <tr className="bg-zinc-900/90 border-b border-white/10 text-xs font-bold uppercase tracking-wider text-zinc-300">
                <th scope="col" className="p-4 sm:p-5 w-2/5">Feature / Benefit</th>
                <th scope="col" className="p-4 sm:p-5 w-1/5 text-center text-zinc-300">Basic</th>
                <th scope="col" className="p-4 sm:p-5 w-1/5 text-center bg-[#f97316]/10 text-[#f97316] border-x border-[#f97316]/20">
                  Premium ★
                </th>
                <th scope="col" className="p-4 sm:p-5 w-1/5 text-center text-zinc-300">Elite</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5 bg-[#121215]">
              {COMPARISON_MATRIX.map((row, idx) => (
                <tr key={idx} className="hover:bg-white/[0.02] transition-colors">
                  <td className="p-4 sm:p-5 font-semibold text-white text-xs sm:text-sm">
                    {row.feature}
                  </td>
                  <td className="p-4 sm:p-5 text-center text-zinc-300 text-xs sm:text-sm">
                    {row.basic === '—' ? <Minus className="w-4 h-4 mx-auto text-zinc-600" /> : row.basic}
                  </td>
                  <td className="p-4 sm:p-5 text-center text-white font-bold text-xs sm:text-sm bg-[#f97316]/5 border-x border-[#f97316]/20">
                    {row.premium}
                  </td>
                  <td className="p-4 sm:p-5 text-center text-zinc-300 text-xs sm:text-sm">
                    {row.elite}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Action row */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2">
          <button
            onClick={() => {
              onSelectPlan('Basic Plan');
              onClose();
            }}
            className="py-3 rounded-xl bg-white/10 hover:bg-white/20 text-white font-bold text-xs uppercase tracking-wider transition-colors cursor-pointer"
          >
            Choose Basic Plan
          </button>
          
          <button
            onClick={() => {
              onSelectPlan('Premium Plan (Most Popular)');
              onClose();
            }}
            className="py-3 rounded-xl bg-[#f97316] hover:bg-[#fb923c] text-black font-extrabold text-xs uppercase tracking-wider transition-colors cursor-pointer shadow-lg shadow-[#f97316]/20"
          >
            Choose Premium Plan
          </button>

          <button
            onClick={() => {
              onSelectPlan('Elite Plan');
              onClose();
            }}
            className="py-3 rounded-xl bg-white/10 hover:bg-white/20 text-white font-bold text-xs uppercase tracking-wider transition-colors cursor-pointer"
          >
            Choose Elite Plan
          </button>
        </div>

      </div>
    </Modal>
  );
};
