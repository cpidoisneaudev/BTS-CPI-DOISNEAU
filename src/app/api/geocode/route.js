import { NextResponse } from 'next/server';

async function chercherNominatim(q) {
  const url = `https://nominatim.openstreetmap.org/search?format=json&limit=1&addressdetails=1&countrycodes=fr&q=${encodeURIComponent(q)}`;
  const res = await fetch(url, {
    headers: {
      'User-Agent': 'CPI-Doisneau-Platform/1.0 (contact: cpidoisneaudev@gmail.com)',
      'Accept-Language': 'fr',
    },
  });

  if (!res.ok) return null;

  const data = await res.json();
  if (!data || data.length === 0) return null;

  return {
    lat: parseFloat(data[0].lat),
    lng: parseFloat(data[0].lon),
  };
}

export async function GET(request) {
  const { searchParams } = new URL(request.url);
  const adresse = searchParams.get('adresse');

  if (!adresse) {
    return NextResponse.json({ error: 'Adresse manquante' }, { status: 400 });
  }

  try {
    // Tentative 1 : adresse complète telle quelle
    let result = await chercherNominatim(adresse);

    // Tentative 2 : si échec, on retire le numéro de rue en début d'adresse
    // Ex: "2 Voie de la Cardon, 91120 Palaiseau" → "Voie de la Cardon, 91120 Palaiseau"
    if (!result) {
      const sansNumero = adresse.replace(/^\s*\d+\s*,?\s*/, '');
      if (sansNumero !== adresse) {
        result = await chercherNominatim(sansNumero);
      }
    }

    // Tentative 3 : si toujours rien, on isole juste "code postal + ville"
    if (!result) {
      const matchCodePostal = adresse.match(/(\d{5})\s+([a-zA-ZÀ-ÿ\-\s]+)/);
      if (matchCodePostal) {
        result = await chercherNominatim(`${matchCodePostal[1]} ${matchCodePostal[2].trim()}`);
      }
    }

    if (!result) {
      return NextResponse.json({ lat: null, lng: null });
    }

    return NextResponse.json(result);
  } catch (err) {
    console.error('Erreur geocodage:', err);
    return NextResponse.json({ error: 'Erreur serveur' }, { status: 500 });
  }
}