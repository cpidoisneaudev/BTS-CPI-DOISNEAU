'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useState, useEffect, useRef } from 'react';
import { useAuth } from '@/lib/AuthContext';
import Image from 'next/image';
import { IconUser, IconChevronDown, IconLayoutDashboard, IconShieldLock, IconUserCircle, IconLogout } from '@tabler/icons-react';
import { collection, query, where, onSnapshot } from 'firebase/firestore';
import { db } from '@/lib/firebase';

export default function Navbar() {
  const pathname = usePathname();
  const router = useRouter();
  const { user, userData, logout } = useAuth();
  const [isOpen, setIsOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [comptesEnAttente, setComptesEnAttente] = useState(0);
  const [compteOuvert, setCompteOuvert] = useState(false);
  const compteRef = useRef(null);

  // Ferme le menu compte au clic à l'extérieur ou avec Échap
  useEffect(() => {
    if (!compteOuvert) return;
    const fermer = (e) => {
      if (e.type === 'keydown' ? e.key === 'Escape' : !compteRef.current?.contains(e.target)) setCompteOuvert(false);
    };
    document.addEventListener('mousedown', fermer);
    document.addEventListener('keydown', fermer);
    return () => {
      document.removeEventListener('mousedown', fermer);
      document.removeEventListener('keydown', fermer);
    };
  }, [compteOuvert]);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (userData?.role !== 'ADMIN') return;
    const q = query(
      collection(db, 'users'),
      where('statut', '==', 'en_attente')
    );
    const unsubscribe = onSnapshot(q, (snapshot) => {
      setComptesEnAttente(snapshot.size);
    });
    return () => unsubscribe();
  }, [userData]);

// Liens non connecté
const publicLinks = [
  { href: '/', label: 'Accueil' },
  { href: '/formation', label: 'Formation' },
  { href: '/epreuves', label: 'Épreuves' },
  { href: '/stages', label: 'Stage' },
  { href: '/projet', label: 'Projets' },
  { href: '/contact', label: 'Contact' },
];

// Liens connecté — plus d'Accueil ni Contact
const privateLinks = [
  { href: '/dashboard/ressources', label: 'Mes enseignements' },
  { href: '/equipe', label: 'Équipe' },
  { href: '/logiciels', label: 'Logiciels' },
  { href: '/stages', label: 'Stage' },
  { href: '/dashboard/projet', label: 'Projets' },
  { href: '/epreuves', label: 'Épreuves' },
  { href: '/dashboard/promotions', label: 'Promotions' },
];

  const handleLogout = async () => {
    setCompteOuvert(false);
    await logout();
    router.push('/');
  };

const Avatar = ({ size = 32 }) => {
  const photo = userData?.photoUrl || user?.photoURL;
  if (photo) {
    return (
      <Image src={photo} alt={user.displayName || 'Avatar'} width={size} height={size}
        className="rounded-full border border-cpi-border" style={{objectFit:'cover'}} />
    );
  }
  return (
    <div style={{ width: size, height: size }}
      className="rounded-full bg-cpi-navy flex items-center justify-center text-white font-bold text-xs">
      {userData?.prenom?.charAt(0)}{userData?.nom?.charAt(0)}
    </div>
  );
};

  const prenom = userData?.prenom || user?.displayName?.split(' ')[0] || '';
  const links = mounted && user ? privateLinks : publicLinks;

  return (
    <nav className="bg-cpi-nav/95 backdrop-blur border-b-2 border-cpi-teal/40 shadow-md sticky top-0 z-50" suppressHydrationWarning>

      <div className="max-w-[96rem] mx-auto flex items-center justify-between gap-6 px-6 md:px-10 py-3">

        {/* Logo */}
        <Link href="/" className="flex items-center gap-4 shrink-0">
          <span className="relative font-display font-black text-cpi-navy text-[1.625rem] md:text-[2rem] leading-none tracking-tight pt-2">
            {/* Arc décoratif au-dessus du logo */}
            <svg viewBox="0 0 120 20" className="absolute -top-1 left-6 w-24 h-4 text-cpi-teal" fill="none" aria-hidden="true">
              <path d="M4 17 C 35 -3, 85 -3, 116 10" stroke="currentColor" strokeWidth="3.5" strokeLinecap="round" />
            </svg>
            CPI Doisneau
          </span>
          <span className="hidden xl:block border-l-2 border-cpi-navy/30 pl-4 font-display font-bold text-[0.8125rem] leading-snug text-cpi-navy">
            BTS Conception<br />de Produits Industriels<br />
            <span className="font-normal">Lycée Robert Doisneau</span>
          </span>
        </Link>

        {/* Liens desktop */}
        <div className={`hidden lg:flex items-center ${mounted && user ? 'gap-4 xl:gap-7' : 'gap-8'}`}>
          {links.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className={`whitespace-nowrap text-[0.875rem] xl:text-[0.9375rem] font-semibold transition-colors pb-1 border-b-2 ${
                pathname === link.href
                  ? 'text-cpi-teal border-cpi-teal'
                  : 'text-cpi-navy border-transparent hover:text-cpi-teal'
              }`}
            >
              {link.label}
            </Link>
          ))}

          {/* Notification Admin desktop */}
          {mounted && userData?.role === 'ADMIN' && (
            <Link href="/admin/validation" className="relative flex items-center">
              <span className="text-cpi-ink hover:text-cpi-teal transition-colors text-lg">
                🔔
              </span>
              {comptesEnAttente > 0 && (
                <span className="absolute -top-1.5 -right-1.5 bg-red-500 text-white text-[0.625rem] font-bold w-4 h-4 rounded-full flex items-center justify-center">
                  {comptesEnAttente}
                </span>
              )}
            </Link>
          )}

          {/* Si connecté : un seul bouton « compte » qui ouvre un petit menu */}
          {mounted && user ? (
            <div ref={compteRef} className="relative">
              <button
                type="button"
                onClick={() => setCompteOuvert((o) => !o)}
                aria-haspopup="menu"
                aria-expanded={compteOuvert}
                className="flex items-center gap-2 pl-4 border-l border-cpi-navy/20 text-cpi-navy hover:text-cpi-teal transition-colors"
              >
                <Avatar size={34} />
                <span className="text-sm font-semibold max-w-[8rem] truncate">{prenom}</span>
                <IconChevronDown size={16} className={`transition-transform ${compteOuvert ? 'rotate-180' : ''}`} />
              </button>

              {compteOuvert && (
                <div role="menu" className="absolute right-0 top-full mt-3 w-64 bg-white border border-cpi-border rounded-xl shadow-lg overflow-hidden">
                  <div className="px-4 py-3 bg-cpi-bg border-b border-cpi-border">
                    <p className="text-sm font-semibold text-cpi-navy truncate">{userData?.prenom} {userData?.nom}</p>
                    <p className="text-xs text-cpi-ink truncate">{user?.email}</p>
                  </div>
                  {[
                    { href: '/dashboard', label: 'Tableau de bord', icon: IconLayoutDashboard },
                    ...(userData?.role === 'ADMIN' ? [{ href: '/admin/utilisateurs', label: 'Administration', icon: IconShieldLock }] : []),
                    { href: '/dashboard/profil', label: 'Mon profil', icon: IconUserCircle },
                  ].map(({ href, label, icon: Icon }) => (
                    <Link
                      key={href}
                      href={href}
                      role="menuitem"
                      onClick={() => setCompteOuvert(false)}
                      className="flex items-center gap-3 px-4 py-2.5 text-sm text-cpi-navy hover:bg-cpi-bg hover:text-cpi-teal transition-colors"
                    >
                      <Icon size={18} /> {label}
                    </Link>
                  ))}
                  <button
                    type="button"
                    role="menuitem"
                    onClick={handleLogout}
                    className="w-full flex items-center gap-3 px-4 py-2.5 text-sm text-red-700 hover:bg-red-50 border-t border-cpi-border transition-colors"
                  >
                    <IconLogout size={18} /> Se déconnecter
                  </button>
                </div>
              )}
            </div>
          ) : (
            <Link
              href="/login"
              className="inline-flex items-center gap-2 whitespace-nowrap bg-cpi-navy text-white text-[0.9375rem] font-semibold px-5 py-3 rounded-lg shadow-sm hover:bg-cpi-teal transition-colors"
            >
              {/* Libellé court sur écran moyen, pour rester sur une seule ligne */}
              <IconUser size={20} /> <span className="xl:hidden">Mon espace</span><span className="hidden xl:inline">Accéder à mon espace</span>
            </Link>
          )}
        </div>

        {/* Bouton burger mobile */}
        <button
          onClick={() => setIsOpen(!isOpen)}
          className="lg:hidden flex flex-col justify-center items-center w-8 h-8 gap-1.5"
          aria-label="Menu"
        >
          {isOpen ? (
            <>
              <span className="w-6 h-0.5 bg-cpi-navy rotate-45 translate-y-2 transition-all duration-300"/>
              <span className="w-6 h-0.5 bg-cpi-navy opacity-0 transition-all duration-300"/>
              <span className="w-6 h-0.5 bg-cpi-navy -rotate-45 -translate-y-2 transition-all duration-300"/>
            </>
          ) : (
            <>
              <span className="w-6 h-0.5 bg-cpi-navy transition-all duration-300"/>
              <span className="w-6 h-0.5 bg-cpi-navy transition-all duration-300"/>
              <span className="w-6 h-0.5 bg-cpi-navy transition-all duration-300"/>
            </>
          )}
        </button>

      </div>

      {/* Menu mobile */}
      {isOpen && (
        <div className="lg:hidden border-t border-cpi-navy/15 bg-cpi-nav px-6 py-4 flex flex-col gap-4">
          {links.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              onClick={() => setIsOpen(false)}
              className={`text-sm py-2 border-b border-cpi-border transition-colors ${
                pathname === link.href
                  ? 'text-cpi-navy'
                  : 'text-cpi-ink hover:text-cpi-teal'
              }`}
            >
              {link.label}
            </Link>
          ))}

          {mounted && userData?.role === 'ADMIN' && comptesEnAttente > 0 && (
            <Link
              href="/admin/validation"
              onClick={() => setIsOpen(false)}
              className="flex items-center gap-2 text-sm py-2 border-b border-cpi-border text-red-700"
            >
              🔔 {comptesEnAttente} compte{comptesEnAttente > 1 ? 's' : ''} en attente
            </Link>
          )}

          {mounted && user ? (
            <>
              <Link
                href="/dashboard"
                onClick={() => setIsOpen(false)}
                className="text-sm py-2 border-b border-cpi-border text-cpi-ink hover:text-cpi-teal"
              >
                Dashboard
              </Link>
              {userData?.role === 'ADMIN' && (
                <Link
                  href="/admin/utilisateurs"
                  onClick={() => setIsOpen(false)}
                  className="text-sm py-2 border-b border-cpi-border text-cpi-ink hover:text-cpi-teal"
                >
                  Admin
                </Link>
              )}
              <div className="flex items-center gap-3 py-2">
                <Avatar size={32} />
                <span className="text-sm text-cpi-navy">{prenom}</span>
              </div>
              <button
                onClick={handleLogout}
                className="text-sm text-red-700 hover:text-red-800 transition-colors text-left py-2"
              >
                Se déconnecter
              </button>
            </>
          ) : (
            <Link
              href="/login"
              onClick={() => setIsOpen(false)}
              className="bg-cpi-navy text-white text-sm font-medium px-4 py-3 rounded-md hover:bg-cpi-teal transition-colors text-center mt-2"
            >
              Accéder à mon espace
            </Link>
          )}
        </div>
      )}

    </nav>
  );
}