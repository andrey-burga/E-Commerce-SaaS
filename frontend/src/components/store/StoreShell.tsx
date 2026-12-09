'use client';

import { AnnouncementBar } from '@/components/AnnouncementBar';
import { CartDrawer } from '@/components/CartDrawer';
import { Footer } from '@/components/Footer';
import { Navbar } from '@/components/Navbar';
import { FloatingWhatsAppButton } from './FloatingWhatsAppButton';

export function StoreShell({ children }: { children: React.ReactNode }) {
  return (
    <div
      className="flex min-h-screen flex-col relative transition-colors duration-300"
      style={{
        backgroundColor: 'var(--color-bg, #FAFAF9)',
        fontFamily: 'var(--font-family, Inter), sans-serif',
      }}
    >
      <AnnouncementBar />
      <Navbar />
      <main className="flex-1">{children}</main>
      <Footer />
      <CartDrawer />
      <FloatingWhatsAppButton />
    </div>
  );
}
