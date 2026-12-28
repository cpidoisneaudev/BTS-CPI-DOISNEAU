// Firebase Admin côté serveur (routes API uniquement) + vérification de la session.
import { initializeApp, getApps, cert } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { getFirestore } from 'firebase-admin/firestore';

function init() {
  if (!getApps().length) {
    initializeApp({
      credential: cert({
        projectId: process.env.FIREBASE_ADMIN_PROJECT_ID,
        clientEmail: process.env.FIREBASE_ADMIN_CLIENT_EMAIL,
        privateKey: (process.env.FIREBASE_ADMIN_PRIVATE_KEY || '')
          .replace(/^"/, '')
          .replace(/"$/, '')
          .replace(/\\n/g, '\n'),
      }),
    });
  }
}

// Lit le cookie « session » (jeton Firebase), le vérifie et renvoie { uid, role } d'un compte actif.
// Renvoie null si pas connecté, jeton faux ou expiré, ou compte non actif.
export async function verifierSession(request) {
  const jeton = request.cookies.get('session')?.value;
  if (!jeton) return null;
  try {
    init();
    const { uid } = await getAuth().verifyIdToken(jeton);
    const profil = await getFirestore().collection('users').doc(uid).get();
    const data = profil.data();
    if (!data || data.statut !== 'actif') return null;
    return { uid, role: data.role };
  } catch {
    return null;
  }
}
