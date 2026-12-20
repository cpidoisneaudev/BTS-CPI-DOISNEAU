'use client';

import { useState } from 'react';
import { sendPasswordResetEmail } from 'firebase/auth';
import { auth } from '@/lib/firebase';
import Link from 'next/link';
import { IconMailCheck } from '@tabler/icons-react';
import AuthLayout, { champ, etiquette, boutonPrincipal, lien, Spinner, Erreur } from '@/components/AuthLayout';

export default function ResetPasswordPage() {
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState('');

  const handleReset = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      await sendPasswordResetEmail(auth, email);
      setSuccess(true);
    } catch (err) {
      console.error(err);
      switch (err.code) {
        case 'auth/user-not-found':
          setError('Aucun compte trouvé avec cet email.');
          break;
        case 'auth/invalid-email':
          setError('Adresse email invalide.');
          break;
        case 'auth/too-many-requests':
          setError('Trop de tentatives. Réessayez plus tard.');
          break;
        default:
          setError('Une erreur est survenue. Veuillez réessayer.');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthLayout
      surtitre="Mot de passe oublié"
      titre={success ? null : 'Réinitialiser le mot de passe'}
      intro={success ? null : 'Entrez votre adresse email et nous vous enverrons un lien pour réinitialiser votre mot de passe.'}
    >
      {success ? (
        <div className="text-center">
          <IconMailCheck size={64} stroke={1.3} className="text-cpi-teal mx-auto mb-4" />
          <h1 className="font-display font-black text-cpi-navy text-3xl mb-3">Email envoyé !</h1>
          <p className="text-cpi-navy">Un lien de réinitialisation a été envoyé à :</p>
          <p className="font-semibold text-cpi-teal mb-6">{email}</p>
          <ol className="bg-cpi-card-strong rounded-lg p-4 mb-6 text-left text-cpi-navy space-y-1 list-decimal list-inside">
            <li>Ouvrez votre boîte mail</li>
            <li>Cliquez sur le lien de réinitialisation</li>
            <li>Créez votre nouveau mot de passe</li>
            <li>Connectez-vous avec votre nouveau mot de passe</li>
          </ol>
          <Link href="/login" className={`${boutonPrincipal} inline-block`}>Retour à la connexion</Link>
        </div>
      ) : (
        <>
          <Erreur>{error}</Erreur>
          <form onSubmit={handleReset} className="flex flex-col gap-4">
            <div>
              <label htmlFor="email" className={etiquette}>Adresse email</label>
              <input
                id="email" type="email" autoComplete="email" required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="jean.dupont@email.com"
                className={champ}
              />
            </div>
            <button type="submit" disabled={loading} className={boutonPrincipal}>
              {loading ? <span className="flex items-center justify-center gap-2"><Spinner /> Envoi en cours...</span> : 'Envoyer le lien de réinitialisation'}
            </button>
          </form>
          <p className="text-cpi-navy text-center mt-6">
            Vous vous en souvenez ? <Link href="/login" className={lien}>Retour à la connexion</Link>
          </p>
        </>
      )}
    </AuthLayout>
  );
}
