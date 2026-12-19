import { NextResponse } from 'next/server';
import { initializeApp, getApps, cert } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { getFirestore } from 'firebase-admin/firestore';

if (!getApps().length) {
  const privateKey = process.env.FIREBASE_ADMIN_PRIVATE_KEY;

  initializeApp({
    credential: cert({
      projectId: process.env.FIREBASE_ADMIN_PROJECT_ID,
      clientEmail: process.env.FIREBASE_ADMIN_CLIENT_EMAIL,
      privateKey: privateKey
        .replace(/^"/, '')
        .replace(/"$/, '')
        .replace(/\\n/g, '\n'),
    }),
  });
}

const adminAuth = getAuth();
const adminDb = getFirestore();

export async function DELETE(request) {
  // 🔒 1. Vérifier le jeton Firebase envoyé par le navigateur
  const header = request.headers.get('authorization') || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;
  if (!token) {
    return NextResponse.json({ error: 'Non authentifié' }, { status: 401 });
  }

  let appelant;
  try {
    appelant = await adminAuth.verifyIdToken(token);
  } catch {
    return NextResponse.json({ error: 'Jeton invalide ou expiré' }, { status: 401 });
  }

  // 🔒 2. Vérifier que l'appelant est bien ADMIN (lu côté serveur, pas depuis le navigateur)
  const appelantDoc = await adminDb.collection('users').doc(appelant.uid).get();
  if (!appelantDoc.exists || appelantDoc.data().role !== 'ADMIN') {
    return NextResponse.json({ error: 'Accès refusé' }, { status: 403 });
  }

  try {
    const { uid } = await request.json();
    if (!uid) return NextResponse.json({ error: 'UID manquant' }, { status: 400 });

    // 🔒 3. Un admin ne peut pas supprimer son propre compte par erreur
    if (uid === appelant.uid) {
      return NextResponse.json({ error: 'Impossible de supprimer votre propre compte' }, { status: 400 });
    }

    // Supprimer de Firebase Auth (si le compte existe)
    try {
      await adminAuth.deleteUser(uid);
    } catch (authErr) {
      // Si l'utilisateur n'existe pas dans Auth, on continue quand même
      if (authErr.code !== 'auth/user-not-found') {
        throw authErr;
      }
    }

    // Supprimer de Firestore dans tous les cas
    await adminDb.collection('users').doc(uid).delete();

    return NextResponse.json({ success: true });
  } catch (err) {
    console.error(err);
    return NextResponse.json({ error: 'Erreur serveur' }, { status: 500 });
  }
}