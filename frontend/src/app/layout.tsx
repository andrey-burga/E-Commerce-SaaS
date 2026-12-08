import type { Metadata } from 'next';
import { AuthProvider } from '@/context/AuthContext';
import { CartProvider } from '@/context/CartContext';
import { StoreProvider } from '@/context/StoreContext';
import './globals.css';

export const metadata: Metadata = {
  title: 'Tienda Online',
  description: 'Catálogo, compras en línea y seguimiento de pedidos.',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es">
      <body className="min-h-screen flex flex-col bg-[#FAFAF9] text-zinc-900 font-sans">
        <StoreProvider>
          <AuthProvider>
            <CartProvider>{children}</CartProvider>
          </AuthProvider>
        </StoreProvider>
      </body>
    </html>
  );
}
