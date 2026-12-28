// Relais pour les fichiers de cours hébergés sur Cloudinary.
// Sert le fichier depuis notre propre domaine : le lecteur PDF peut le lire (pas de blocage
// entre domaines) et le navigateur reçoit le bon type et le bon nom (ex. « TD liaisons.pdf »),
// même pour les anciens fichiers enregistrés sans extension.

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
  // Réservé aux utilisateurs connectés (même contrôle que le middleware des pages privées)
  if (!request.cookies.get('session')) {
    return new Response('Non autorisé', { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const url = searchParams.get('url') || '';
  const nom = (searchParams.get('nom') || 'document').replace(/[\r\n"\\/]/g, '').slice(0, 150);
  const telecharger = searchParams.get('dl') === '1';

  // Uniquement nos propres fichiers Cloudinary : la route ne doit pas relayer n'importe quel site
  if (!url.startsWith(PREFIXE) || url.includes('..')) {
    return new Response('Adresse refusée', { status: 400 });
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

  // Transmis au fur et à mesure (pas chargé en entier en mémoire)
  return new Response(amont.body, { headers: enTetes });
}
