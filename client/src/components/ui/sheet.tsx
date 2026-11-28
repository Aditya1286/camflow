import React, { useEffect } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { X } from 'lucide-react';
import { cn } from '../../lib/utils';

interface SheetProps {
  open: boolean;
  onClose: () => void;
  side?: 'left' | 'right';
  title?: string;
  description?: string;
  className?: string;
  children: React.ReactNode;
}

export function Sheet({
  open,
  onClose,
  side = 'right',
  title,
  description,
  className,
  children,
}: SheetProps) {
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    if (open) window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  const slideFrom = side === 'left' ? { x: '-100%' } : { x: '100%' };

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-50 flex">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-black/70 backdrop-blur-xs"
          />
          <motion.div
            initial={slideFrom}
            animate={{ x: 0 }}
            exit={slideFrom}
            transition={{ type: 'spring', damping: 28, stiffness: 300 }}
            className={cn(
              'relative z-10 flex h-full w-full max-w-sm flex-col border-[#3A3A3A] bg-[#242424] shadow-2xl',
              side === 'left' ? 'mr-auto border-r' : 'ml-auto border-l sm:max-w-md',
              className,
            )}
          >
            {(title || description) && (
              <div className="flex items-start justify-between border-b border-[#363636] px-5 py-4">
                <div>
                  {title && <h2 className="text-base font-bold text-white">{title}</h2>}
                  {description && (
                    <p className="mt-0.5 text-xs text-[#8E8E8E]">{description}</p>
                  )}
                </div>
                <button
                  onClick={onClose}
                  className="rounded-md p-1 text-[#8E8E8E] hover:bg-[#2A2A2A] hover:text-white cursor-pointer"
                  aria-label="Close panel"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            )}
            <div className="flex-1 overflow-y-auto">{children}</div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
