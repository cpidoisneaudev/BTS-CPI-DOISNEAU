'use client';

// Liste des projets en temps réel (collection « projets »), filtrée selon le rôle
import { useEffect, useState } from 'react';
import { collection, onSnapshot, orderBy, query } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { useAuth } from '@/lib/AuthContext';
import { projetsVisibles } from '@/lib/projets';

export default function useProjets() {
  const { user, userData } = useAuth();
  const estProf = userData?.role === 'PROF' || userData?.role === 'ADMIN';
  const [projets, setProjets] = useState([]);
  const [chargement, setChargement] = useState(true);
  const [erreur, setErreur] = useState(null);

  useEffect(() => {
    if (!user || !userData) return;
    return onSnapshot(
      query(collection(db, 'projets'), orderBy('createdAt', 'desc')),
      (snap) => {
        setProjets(projetsVisibles(snap.docs.map((d) => ({ id: d.id, ...d.data() })), estProf));
        setChargement(false);
      },
      (e) => { console.error(e); setErreur(e); setChargement(false); }
    );
  }, [user, userData, estProf]);

  return { projets, chargement, erreur, estProf };
}
