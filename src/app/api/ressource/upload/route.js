import { NextResponse } from 'next/server';
import { v2 as cloudinary } from 'cloudinary';
import { verifierSession } from '@/lib/firebaseAdmin';

cloudinary.config({
  cloud_name: process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
});

export async function POST(request) {
  // Réservé aux comptes connectés et actifs (avant : n'importe qui pouvait envoyer des fichiers)
  const session = await verifierSession(request);
  if (!session) {
    return NextResponse.json({ error: 'Session expirée : reconnectez-vous.' }, { status: 401 });
  }

  try {
    const formData = await request.formData();
    const file = formData.get('file');
    const folder = formData.get('folder') || 'cours';
    // Devoirs, examens et corrigés : fichier privé, lisible seulement via /api/fichier (lien signé)
    const protege = formData.get('protege') === '1';
    if (protege && session.role !== 'PROF' && session.role !== 'ADMIN') {
      return NextResponse.json({ error: 'Non autorisé' }, { status: 403 });
    }

    if (!file) {
      return NextResponse.json({ error: 'Fichier manquant' }, { status: 400 });
    }

    // Convertir le fichier en buffer
    const bytes = await file.arrayBuffer();
    const buffer = Buffer.from(bytes);

    // Détecter le type
    const isImage = file.type.startsWith('image/');
    const resourceType = isImage ? 'image' : 'raw';

    // Uploader sur Cloudinary
    const result = await new Promise((resolve, reject) => {
      cloudinary.uploader.upload_stream(
        {
          folder,
          resource_type: resourceType,
          type: protege ? 'authenticated' : 'upload',
          // Garde le nom d'origine (et donc l'extension .pdf, .zip…) : sans cela Cloudinary
          // nomme le fichier « file_xxxx » et le navigateur ne sait plus l'ouvrir
          filename_override: file.name,
          use_filename: true,
          unique_filename: true,
        },
        (error, result) => {
          if (error) reject(error);
          else resolve(result);
        }
      ).end(buffer);
    });

    return NextResponse.json({
      url: result.secure_url,
      publicId: result.public_id,
      format: result.format || file.name.split('.').pop(),
      size: result.bytes,
      resourceType: result.resource_type,
      protege,
    });

  } catch (err) {
    console.error('Erreur upload:', err);
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}