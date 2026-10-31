import React from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { useReducedMotion } from '../hooks/useReducedMotion';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog';

interface ModalProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  children: React.ReactNode;
  maxWidth?: string;
}

export const Modal: React.FC<ModalProps> = ({
  isOpen,
  onClose,
  title,
  subtitle,
  children,
  maxWidth = 'sm:max-w-2xl',
}) => {
  const prefersReducedMotion = useReducedMotion();

  return (
    <Dialog open={isOpen} onOpenChange={(open) => { if (!open) onClose(); }}>
      <AnimatePresence>
        {isOpen && (
          <DialogContent
            className={`bg-[#121217] border border-white/15 rounded-3xl shadow-2xl shadow-black p-0 gap-0 overflow-hidden ${maxWidth}`}
            aria-labelledby="modal-title"
            onInteractOutside={onClose}
          >
            <motion.div
              initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, scale: 0.96, y: 8 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, scale: 0.97, y: 8 }}
              transition={{ type: 'spring', stiffness: 350, damping: 28 }}
              className="flex flex-col max-h-[90vh]"
            >
              <DialogHeader className="px-6 sm:px-8 pt-6 sm:pt-8 pb-4 border-b border-white/10 flex-shrink-0">
                <DialogTitle
                  id="modal-title"
                  className="text-xl sm:text-2xl font-black uppercase text-white tracking-tight pr-12"
                >
                  {title}
                </DialogTitle>
                {subtitle && (
                  <DialogDescription className="text-xs sm:text-sm text-zinc-400 mt-1 max-w-2xl pr-8">
                    {subtitle}
                  </DialogDescription>
                )}
              </DialogHeader>

              <div className="px-6 sm:px-8 pt-6 pb-6 sm:pb-8 overflow-y-auto flex-1">
                {children}
              </div>
            </motion.div>
          </DialogContent>
        )}
      </AnimatePresence>
    </Dialog>
  );
};
