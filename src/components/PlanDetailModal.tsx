import React from 'react';
import { Check, ArrowRight, Dumbbell } from 'lucide-react';
import type { PlanItem } from '../types';
import { Modal } from './Modal';

interface PlanDetailModalProps {
  plan: PlanItem | null;
  isOpen: boolean;
  onClose: () => void;
  onSelectPlan: (planName: string) => void;
}

export const PlanDetailModal: React.FC<PlanDetailModalProps> = ({
  plan,
  isOpen,
  onClose,
  onSelectPlan,
}) => {
  if (!plan) return null;

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={plan.name}
      subtitle={plan.tagline}
      maxWidth="max-w-xl"
    >
      <div className="space-y-6">
        {/* Plan highlight card */}
        <div className="p-5 rounded-2xl bg-zinc-950/80 border border-white/10 flex items-start gap-4">
          <div className="w-12 h-12 rounded-xl bg-[#f97316]/20 text-[#f97316] flex items-center justify-center shrink-0">
            <Dumbbell className="w-6 h-6" />
          </div>
          <div>
            <h4 className="text-white font-bold uppercase text-sm mb-1">Target Profile</h4>
            <p className="text-xs text-zinc-300 leading-relaxed">{plan.recommendedFor}</p>
          </div>
        </div>

        {/* Features breakdown */}
        <div>
          <h4 className="text-xs font-bold uppercase tracking-wider text-[#f97316] mb-3">
            Core Inclusions
          </h4>
          <div className="space-y-3">
            {plan.features.map((feature) => (
              <div key={feature} className="flex items-center gap-3 p-3 rounded-xl bg-white/5 border border-white/5">
                <div className="w-5 h-5 rounded-full bg-[#f97316] text-black flex items-center justify-center shrink-0">
                  <Check className="w-3.5 h-3.5 stroke-[3]" />
                </div>
                <span className="text-sm font-semibold text-white">{feature}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Pricing notice */}
        <div className="p-4 rounded-xl bg-zinc-900 border border-white/5 text-xs text-zinc-400">
          <strong className="text-zinc-200">Rate Confirmation:</strong> {plan.configurationNotice}
        </div>

        {/* Actions */}
        <div className="flex flex-col sm:flex-row gap-3 pt-2">
          <button
            onClick={() => {
              onSelectPlan(plan.name);
              onClose();
            }}
            className="flex-1 py-3.5 rounded-xl bg-[#f97316] hover:bg-[#fb923c] text-black font-extrabold text-sm uppercase tracking-wider flex items-center justify-center gap-2 transition-colors cursor-pointer"
          >
            <span>Inquire About This Plan</span>
            <ArrowRight className="w-4 h-4" />
          </button>
          
          <button
            onClick={onClose}
            className="py-3.5 px-6 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-zinc-300 hover:text-white font-semibold text-sm transition-colors cursor-pointer"
          >
            Close
          </button>
        </div>
      </div>
    </Modal>
  );
};
