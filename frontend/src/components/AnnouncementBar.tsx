'use client';

import { AnimatePresence, motion } from 'framer-motion';
import { Sparkles } from 'lucide-react';
import { useStore } from '@/context/StoreContext';

export function AnnouncementBar() {
  const { config } = useStore();
  const text = config.announcementText?.trim();

  return (
    <AnimatePresence>
      {text && (
        <motion.div
          initial={{ height: 0, opacity: 0 }}
          animate={{ height: 'auto', opacity: 1 }}
          exit={{ height: 0, opacity: 0 }}
          transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
          className="overflow-hidden text-white"
          style={{ backgroundColor: config.announcementBgColor || config.primaryColor || '#0F172A' }}
        >
          <div className="mx-auto flex max-w-6xl items-center justify-center gap-2 px-4 py-2 text-center text-xs font-medium tracking-wide">
            <Sparkles className="h-3.5 w-3.5 shrink-0 opacity-90" aria-hidden="true" />
            <span>{text}</span>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
