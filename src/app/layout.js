import { Inter, Merriweather } from 'next/font/google';
import './globals.css';
import { ThemeProvider } from 'next-themes';
import { AuthProvider } from '@/lib/AuthContext';
import { SidebarProvider } from '@/lib/SidebarContext';
import AppShell from '@/components/AppShell';
import DevTools from '@/components/DevTools';

const inter = Inter({ subsets: ['latin'] });
// Police des titres (font-display dans Tailwind)
const merriweather = Merriweather({ subsets: ['latin'], weight: ['700', '900'], variable: '--font-merriweather' });

export const metadata = {
  title: 'CPI Doisneau — Plateforme pédagogique BTS',
  description: 'Plateforme pédagogique du BTS Conception de Produits Industriels du Lycée Robert Doisneau',
};

export default function RootLayout({ children }) {
  return (
    <html lang="fr" className={merriweather.variable} suppressHydrationWarning>
      <body className={inter.className}>
        <ThemeProvider attribute="data-theme" defaultTheme="dark" enableSystem={false}>
          <AuthProvider>
            <SidebarProvider>
              <AppShell>
                {children}
              </AppShell>
              <DevTools />
            </SidebarProvider>
          </AuthProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}