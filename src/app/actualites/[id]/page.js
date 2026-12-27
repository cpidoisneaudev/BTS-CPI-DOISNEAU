'use client';

import { useEffect, useState } from 'react';
import { doc, getDoc } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { useParams, useRouter } from 'next/navigation';
import Image from 'next/image';
import Link from 'next/link';
import { IconArrowLeft, IconArrowRight } from '@tabler/icons-react';

export default function ActualiteDetailPage() {
  const { id } = useParams();
  const router = useRouter();
  const [actu, setActu] = useState(null);
  const [chargement, setChargement] = useState(true);

  useEffect(() => {
    const fetchActualite = async () => {
      try {
        const docSnap = await getDoc(doc(db, 'actualites', id));
        if (docSnap.exists()) {
          setActu({ id: docSnap.id, ...docSnap.data() });
        } else {
          router.push('/actualites');
        }
      } catch (err) {
        console.error(err);
        router.push('/actualites');
      } finally {
        setChargement(false);
      }
    };
    if (id) fetchActualite();
  }, [id, router]);

  if (chargement) {
    return (
      <div className="min-h-screen bg-cpi-bg flex items-center justify-center">
        <div className="w-8 h-8 border-2 border-cpi-teal border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (!actu) return null;

  const date = actu.dateCreation?.toDate?.()?.toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' });

  return (
    <div className="bg-cpi-bg text-cpi-ink min-h-screen">
      <article className="max-w-[60rem] mx-auto px-6 md:px-10 pt-8 md:pt-12 pb-14">

        <Link href="/actualites" className="inline-flex items-center gap-2 text-sm font-semibold text-cpi-navy hover:text-cpi-teal transition-colors">
          <IconArrowLeft size={16} /> Toutes les actualités
        </Link>

        {/* En-tête */}
        <p className="font-display font-bold italic text-cpi-teal mt-8">
          / {actu.tag || 'Actualité'}
          {date && <span className="not-italic font-sans font-normal text-cpi-ink"> · {date}</span>}
          {actu.auteur && <span className="not-italic font-sans font-normal text-cpi-ink"> · {actu.auteur}</span>}
        </p>
        <h1 className="font-display font-black text-cpi-navy text-3xl md:text-[2.75rem] leading-[1.15] mt-3">
          {actu.titre}
        </h1>
        <div className="w-16 h-1 bg-cpi-teal rounded-full mt-5" aria-hidden="true" />

        {/* Photo */}
        {actu.image && (
          <div className="relative aspect-[16/9] rounded-2xl overflow-hidden shadow-xl mt-8">
            <Image src={actu.image} alt={actu.titre} fill priority sizes="(min-width: 960px) 60rem, 100vw" className="object-cover" />
          </div>
        )}

        {/* Texte */}
        <div className="bg-cpi-card rounded-2xl p-6 md:p-10 mt-8">
          <p className="text-cpi-ink md:text-lg leading-relaxed whitespace-pre-wrap">{actu.description}</p>
        </div>

        {/* Navigation bas */}
        <div className="flex justify-between items-center gap-4 mt-10 pt-6 border-t-2 border-cpi-navy/15">
          <Link href="/actualites" className="inline-flex items-center gap-2 font-semibold text-cpi-navy hover:text-cpi-teal transition-colors">
            <IconArrowLeft size={18} /> Toutes les actualités
          </Link>
          <Link href="/" className="inline-flex items-center gap-2 font-semibold text-cpi-navy hover:text-cpi-teal transition-colors">
            Accueil <IconArrowRight size={18} />
          </Link>
        </div>
      </article>
    </div>
  );
}