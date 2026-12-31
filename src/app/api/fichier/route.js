// Relais pour les fichiers de cours hébergés sur Cloudinary.
// Sert le fichier depuis notre propre domaine : le lecteur PDF peut le lire (pas de blocage
// entre domaines) et le navigateur reçoit le bon type et le bon nom (ex. « TD liaisons.pdf »),
// même pour les anciens fichiers enregistrés sans extension.
// Les devoirs, examens et corrigés sont privés sur Cloudinary (« authenticated ») : on les
// demande ici par leur identifiant (?id=…) et le serveur fabrique un lien signé, jamais montré.

import { v2 as cloudinary } from 'cloudinary';
import { verifierSession } from '@/lib/firebaseAdmin';
import { ROBOT_DRIVE, infoDrive, contenuDrive } from '@/lib/drive';

cloudinary.config({
  cloud_name: process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
});

const PREFIXE = `https://res.cloudinary.com/${process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME || 'dckfu8vbw'}/`;

const TYPES = {
  pdf: 'application/pdf',
  png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', gif: 'image/gif', webp: 'image/webp',
  zip: 'application/zip',
  doc: 'application/msword',
  docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  xls: 'application/vnd.ms-excel',
  xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  ppt: 'application/vnd.ms-powerpoint',
  pptx: 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
};

export async function GET(request) {
  // Réservé aux comptes connectés et actifs : jeton Firebase vérifié côté serveur
  if (!(await verifierSession(request))) {
    return new Response('Non autorisé', { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const id = searchParams.get('id');
  const nom = (searchParams.get('nom') || 'document').replace(/[\r\n"\\/]/g, '').slice(0, 150);
  const telecharger = searchParams.get('dl') === '1';

  // Fichier Google Drive (?drive=ID) : lu par le compte robot du site, jamais par le navigateur
  const driveId = searchParams.get('drive');
  if (driveId) {
    if (!/^[\w-]{10,100}$/.test(driveId)) return new Response('Identifiant refusé', { status: 400 });
    let info;
    try { info = await infoDrive(driveId); }
    catch (e) { console.error(e); return new Response('Accès Drive indisponible', { status: 502 }); }
    if (!info) {
      return Response.json({ erreur: 'Fichier Drive inaccessible', robot: ROBOT_DRIVE }, { status: 404 });
    }
    if (searchParams.get('info') === '1') return Response.json({ ...info, robot: ROBOT_DRIVE });
    const range = request.headers.get('range');
    const amontDrive = await contenuDrive(driveId, info, range);
    if (!amontDrive.ok || !amontDrive.body) {
      return new Response('Fichier introuvable', { status: amontDrive.status === 404 ? 404 : 502 });
    }
    const nomDrive = info.nom.replace(/[\r\n"\\/]/g, '').slice(0, 150);
    const enTetesDrive = {
      'Content-Type': info.type || 'application/octet-stream',
      'Content-Disposition': `${telecharger ? 'attachment' : 'inline'}; filename*=UTF-8''${encodeURIComponent(nomDrive)}`,
      'Cache-Control': 'private, max-age=3600',
      'Accept-Ranges': info.google ? 'none' : 'bytes',
    };
    for (const h of ['content-length', 'content-range']) {
      const v = amontDrive.headers.get(h);
      if (v) enTetesDrive[h] = v;
    }
    return new Response(flux(amontDrive.body), { status: amontDrive.status, headers: enTetesDrive });
  }

  let url;
  if (id) {
    // Fichier privé : uniquement dans les dossiers « cours/ » et « promotions/ », types raw ou image
    const rt = searchParams.get('rt') === 'image' ? 'image' : 'raw';
    if (!/^(cours|promotions)\/[\p{L}\p{N}_\-./ ]+$/u.test(id) || id.includes('..')) {
      return new Response('Identifiant refusé', { status: 400 });
    }
    url = cloudinary.url(id, {
      resource_type: rt,
      type: 'authenticated',
      sign_url: true,
      secure: true,
      ...(rt === 'image' && { format: searchParams.get('fmt') || undefined }),
    });
  } else {
    url = searchParams.get('url') || '';
    // Uniquement nos propres fichiers Cloudinary : la route ne doit pas relayer n'importe quel site
    if (!url.startsWith(PREFIXE) || url.includes('..')) {
      return new Response('Adresse refusée', { status: 400 });
    }
  }

  const amont = await fetch(url);
  if (!amont.ok || !amont.body) {
    return new Response('Fichier introuvable', { status: amont.status === 404 ? 404 : 502 });
  }

  const ext = nom.split('.').pop().toLowerCase();
  const enTetes = {
    'Content-Type': TYPES[ext] || amont.headers.get('content-type') || 'application/octet-stream',
    'Content-Disposition': `${telecharger ? 'attachment' : 'inline'}; filename*=UTF-8''${encodeURIComponent(nom)}`,
    'Cache-Control': 'private, max-age=3600',
  };
  const taille = amont.headers.get('content-length');
  if (taille) enTetes['Content-Length'] = taille;

  return new Response(flux(amont.body), { headers: enTetes });
}

// Transmis au fur et à mesure (pas chargé en entier en mémoire).
// Si l'hébergeur coupe la connexion en cours de route (réseau lent), on interrompt proprement
// l'envoi au lieu de laisser une erreur non gérée dans le serveur.
function flux(corps) {
  const lecteur = corps.getReader();
  return new ReadableStream({
    async pull(controleur) {
      try {
        const { done, value } = await lecteur.read();
        if (done) controleur.close();
        else controleur.enqueue(value);
      } catch (e) {
        console.warn('Relais interrompu (connexion coupée) :', e?.cause?.code || e?.message);
        controleur.error(e);
      }
    },
    cancel(raison) {
      return lecteur.cancel(raison).catch(() => {});
    },
  });
}
