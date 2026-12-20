'use client';

import { useState, useEffect } from 'react';
import { useAuth } from '@/lib/AuthContext';
import Link from 'next/link';
import { signInWithEmailAndPassword, signInWithPopup, GoogleAuthProvider } from 'firebase/auth';
import { doc, getDoc } from 'firebase/firestore';
import { IconEye, IconEyeOff } from '@tabler/icons-react';
import { auth, db } from '@/lib/firebase';
import AuthLayout, { champ, etiquette, boutonPrincipal, lien, Spinner, Erreur, GoogleIcon } from '@/components/AuthLayout';

export default function LoginPage() {
  const [form, setForm] = useState({ email: '', password: '' });
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [loadingGoogle, setLoadingGoogle] = useState(false);
  const [error, setError] = useState('');

  // Déjà connecté avec un compte validé (ex. : compte qui vient d'être validé par l'admin) → dashboard
  const { userData, loading: authLoading } = useAuth();
  useEffect(() => {
    if (!authLoading && userData) window.location.replace('/dashboard');
  }, [authLoading, userData]);

  const createSession = async (user) => {
    const token = await user.getIdToken();
    document.cookie = `session=${token}; path=/; max-age=86400; SameSite=Strict`;
  };

  const handleLogin = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      const result = await signInWithEmailAndPassword(auth, form.email, form.password);
      await createSession(result.user);
      const userSnap = await getDoc(doc(db, 'users', result.user.uid));
      if (userSnap.exists()) {
        window.location.href = '/dashboard';
      } else {
        window.location.href = '/inscription';
      }
    } catch (err) {
      console.error(err);
      switch (err.code) {
        case 'auth/user-not-found':
          setError('Aucun compte trouvé avec cet email.');
          break;
        case 'auth/wrong-password':
        case 'auth/invalid-credential':
          setError('Mot de passe incorrect.');
          break;
        case 'auth/invalid-email':
          setError('Adresse email invalide.');
          break;
        case 'auth/too-many-requests':
          setError('Trop de tentatives. Réessayez plus tard.');
          break;
        default:
          setError('Erreur de connexion. Veuillez réessayer.');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleGoogle = async () => {
    setLoadingGoogle(true);
    setError('');
    try {
      const provider = new GoogleAuthProvider();
      provider.setCustomParameters({ prompt: 'select_account' });
      const result = await signInWithPopup(auth, provider);
      await createSession(result.user);
      const userSnap = await getDoc(doc(db, 'users', result.user.uid));
      if (userSnap.exists()) {
        window.location.href = '/dashboard';
      } else {
        window.location.href = '/inscription';
      }
    } catch (err) {
      console.error(err);
      setError('Erreur de connexion Google. Veuillez réessayer.');
    } finally {
      setLoadingGoogle(false);
    }
  };

  return (
    <AuthLayout
      surtitre="Connexion"
      titre="Accéder à mon espace"
      intro="Connectez-vous pour retrouver vos cours, vos projets et votre suivi de stage."
    >
      <Erreur>{error}</Erreur>

      <form onSubmit={handleLogin} className="flex flex-col gap-4">
        <div>
          <label htmlFor="email" className={etiquette}>Adresse email</label>
          <input
            id="email" type="email" autoComplete="email" required
            value={form.email}
            onChange={(e) => setForm({ ...form, email: e.target.value })}
            placeholder="jean.dupont@email.com"
            className={champ}
          />
        </div>

        <div>
          <div className="flex justify-between items-center mb-1.5">
            <label htmlFor="password" className="font-bold text-cpi-navy">Mot de passe</label>
            <Link href="/reset-password" className={`text-sm ${lien}`}>Mot de passe oublié ?</Link>
          </div>
          <div className="relative">
            <input
              id="password" type={showPassword ? 'text' : 'password'} autoComplete="current-password" required
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
              placeholder="••••••••"
              className={`${champ} pr-11`}
            />
            <button
              type="button"
              onClick={() => setShowPassword(!showPassword)}
              aria-label={showPassword ? 'Masquer le mot de passe' : 'Afficher le mot de passe'}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-cpi-navy/60 hover:text-cpi-navy"
            >
              {showPassword ? <IconEyeOff size={20} /> : <IconEye size={20} />}
            </button>
          </div>
        </div>

        <button type="submit" disabled={loading || loadingGoogle} className={`${boutonPrincipal} mt-1`}>
          {loading ? <span className="flex items-center justify-center gap-2"><Spinner /> Connexion en cours...</span> : 'Se connecter'}
        </button>
      </form>

      <div className="flex items-center gap-3 my-5">
        <div className="flex-1 h-px bg-cpi-navy/25" />
        <span className="text-sm text-cpi-navy/70">ou</span>
        <div className="flex-1 h-px bg-cpi-navy/25" />
      </div>

      <button
        onClick={handleGoogle}
        disabled={loading || loadingGoogle}
        className="w-full flex items-center justify-center gap-3 bg-white border border-cpi-navy/25 text-cpi-navy font-semibold py-3 rounded-md hover:border-cpi-navy transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
      >
        {loadingGoogle ? <Spinner clair={false} /> : <GoogleIcon />}
        {loadingGoogle ? 'Connexion en cours...' : 'Continuer avec Google'}
      </button>

      <p className="text-cpi-navy text-center mt-6">
        Pas encore de compte ? <Link href="/inscription" className={lien}>S&apos;inscrire</Link>
      </p>
    </AuthLayout>
  );
}