// Accès en lecture à Google Drive par le « compte robot » du site (le compte de service
// Firebase Admin déjà configuré : FIREBASE_ADMIN_CLIENT_EMAIL / FIREBASE_ADMIN_PRIVATE_KEY).
// Le robot peut lire : les fichiers partagés avec son adresse e-mail, et les fichiers partagés
// « Tous les utilisateurs disposant du lien ». Utilisé uniquement côté serveur (route /api/fichier).

import { createSign } from 'crypto';

export const ROBOT_DRIVE = process.env.FIREBASE_ADMIN_CLIENT_EMAIL || '';

let cache = { jeton: null, expire: 0 };

const b64url = (v) => Buffer.from(typeof v === 'string' ? v : JSON.stringify(v)).toString('base64url');

// Jeton d'accès OAuth (valable 1 h, gardé en mémoire tant que le serveur tourne)
export async function jetonDrive() {
  if (cache.jeton && Date.now() < cache.expire - 60_000) return cache.jeton;
  const cle = (process.env.FIREBASE_ADMIN_PRIVATE_KEY || '').replace(/\\n/g, '\n');
  const maintenant = Math.floor(Date.now() / 1000);
  const corps = `${b64url({ alg: 'RS256', typ: 'JWT' })}.${b64url({
    iss: ROBOT_DRIVE,
    scope: 'https://www.googleapis.com/auth/drive.readonly',
    aud: 'https://oauth2.googleapis.com/token',
    iat: maintenant,
    exp: maintenant + 3600,
  })}`;
  const signature = createSign('RSA-SHA256').update(corps).sign(cle, 'base64url');
  const rep = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer',
      assertion: `${corps}.${signature}`,
    }),
  });
  if (!rep.ok) throw new Error(`Jeton Drive refusé (${rep.status}) : ${await rep.text()}`);
  const { access_token, expires_in } = await rep.json();
  cache = { jeton: access_token, expire: Date.now() + expires_in * 1000 };
  return access_token;
}

// Documents Google (Docs, Sheets, Slides…) : pas de fichier brut, on les exporte en PDF
export const estDocGoogle = (mime) => (mime || '').startsWith('application/vnd.google-apps.');

const API = 'https://www.googleapis.com/drive/v3/files';

// Nom, type et taille d'un fichier Drive ; null si le robot n'y a pas accès.
// Gardé 10 min en mémoire : évite un aller-retour vers Google à chaque requête du lecteur.
const infos = new Map();
export async function infoDrive(id) {
  const connu = infos.get(id);
  if (connu && Date.now() < connu.expire) return connu.info;
  const info = await lireInfoDrive(id);
  if (info) infos.set(id, { info, expire: Date.now() + 10 * 60_000 });
  return info;
}

async function lireInfoDrive(id) {
  const jeton = await jetonDrive();
  const rep = await fetch(`${API}/${id}?fields=name,mimeType,size&supportsAllDrives=true`, {
    headers: { Authorization: `Bearer ${jeton}` },
  });
  if (!rep.ok) return null;
  const { name, mimeType, size } = await rep.json();
  const google = estDocGoogle(mimeType);
  return {
    nom: google ? `${name}.pdf` : name,
    type: google ? 'application/pdf' : mimeType,
    taille: size ? Number(size) : null,
    google,
  };
}

// Requête vers le contenu du fichier (avec Range pour pouvoir avancer dans une vidéo)
export async function contenuDrive(id, info, range) {
  const jeton = await jetonDrive();
  const url = info.google
    ? `${API}/${id}/export?mimeType=application/pdf`
    : `${API}/${id}?alt=media&supportsAllDrives=true`;
  return fetch(url, {
    headers: { Authorization: `Bearer ${jeton}`, ...(range && !info.google && { Range: range }) },
  });
}
