'use client';

import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { MessageCircle } from 'lucide-react';
import { useCart } from '@/context/CartContext';
import { useStore } from '@/context/StoreContext';

export function FloatingWhatsAppButton() {
  const { config, activeProductName } = useStore();
  const { isCartOpen } = useCart();
  const [hovered, setHovered] = useState(false);

  const cleanPhone = (config.whatsappNumber ?? '').replace(/[^0-9]/g, '');
  if (cleanPhone.length < 7 || isCartOpen) {
    return null;
  }

  const messageText = activeProductName
    ? `Hola, estoy viendo "${activeProductName}" en ${config.storeName} y tengo una consulta.`
    : `Hola, tengo una consulta sobre ${config.storeName}.`;

  const whatsappUrl = `https://wa.me/${cleanPhone}?text=${encodeURIComponent(messageText)}`;

  return (
    <div
      className="fixed bottom-4 right-4 sm:bottom-6 sm:right-6 z-30 flex items-center gap-2.5 pointer-events-none"
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
    >
      <AnimatePresence>
        {hovered && (
          <motion.span
            initial={{ opacity: 0, x: 8 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: 6 }}
            transition={{ duration: 0.16 }}
            className="hidden sm:inline-block rounded-lg border border-zinc-200 bg-white px-3 py-1.5 text-xs font-medium text-zinc-800 shadow-md whitespace-nowrap"
          >
            ¿Dudas? Escríbenos
          </motion.span>
        )}
      </AnimatePresence>

      <motion.a
        href={whatsappUrl}
        target="_blank"
        rel="noreferrer"
        aria-label="¿Dudas? Escríbenos por WhatsApp"
        title="¿Dudas? Escríbenos"
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        whileHover={{ scale: 1.05 }}
        whileTap={{ scale: 0.95 }}
        onFocus={() => setHovered(true)}
        onBlur={() => setHovered(false)}
        className="pointer-events-auto flex h-12 w-12 items-center justify-center rounded-full bg-emerald-600 text-white shadow-lg ring-1 ring-black/10 hover:bg-emerald-700 transition-colors"
      >
        <MessageCircle className="h-5 w-5" aria-hidden="true" />
      </motion.a>
    </div>
  );
}
