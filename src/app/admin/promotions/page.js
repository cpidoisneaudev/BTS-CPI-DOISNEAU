'use client';

// Admin : saisie de la photo et des statistiques de chaque promotion (collection « promotions »,
// un document par année de diplôme). Affichage dans /dashboard/promotions.

import { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { collection, getDocs, doc, setDoc, deleteDoc, serverTimestamp } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { useAuth } from '@/lib/AuthContext';
import { POURSUITE, APRES } from '@/lib/promotions';
import { IconPhoto, IconPencil, IconTrash, IconPlus, IconArrowLeft } from '@tabler/icons-react';

const VIDE = {
  annee: '', debut: '', photoUrl: '', tauxReussite: '', diplomes: '', moyenne: '', meilleureMoyenne: '',
  poursuite: Object.fromEntries(POURSUITE.map((x) => [x.cle, ''])),
  apres: Object.fromEntries(APRES.map((x) => [x.cle, ''])),
};
const TAILLE_MAX = 10 * 1024 * 1024;
// Nombre ou vide (« 12,8 » accepté)
const num = (v) => (v === '' || v === null || v === undefined ? null : Number(String(v).replace(',', '.')));
const somme = (obj) => Object.values(obj).reduce((s, v) => s + (num(v) || 0), 0);

const champ = 'w-full bg-white border border-cpi-border rounded-lg px-3 py-2 text-sm text-cpi-navy focus:outline-none focus:border-cpi-teal';

export default function AdminPromotionsPage() {
  const { user, userData, loading } = useAuth();
  const router = useRouter();
  const [promos, setPromos] = useState([]);
  const [form, setForm] = useState(null); // null = liste ; objet = formulaire ouvert
  const [photo, setPhoto] = useState(null);
  const [envoi, setEnvoi] = useState(false);
  const [erreur, setErreur] = useState('');
  const apercu = useMemo(() => (photo ? URL.createObjectURL(photo) : null), [photo]);

  useEffect(() => {
    if (!loading && (!user || userData?.role !== 'ADMIN')) router.push('/dashboard');
  }, [user, userData, loading, router]);

  const charger = () =>
    getDocs(collection(db, 'promotions'))
      .then((snap) => setPromos(snap.docs.map((d) => ({ id: d.id, ...d.data() })).sort((a, b) => b.annee - a.annee)))
      .catch((e) => console.error(e));

  useEffect(() => {
    if (userData?.role === 'ADMIN') charger();
  }, [userData]);

  const ouvrir = (p) => {
    setErreur('');
    setPhoto(null);
    setForm(p ? { ...VIDE, ...p, poursuite: { ...VIDE.poursuite, ...p.poursuite }, apres: { ...VIDE.apres, ...p.apres } } : { ...VIDE });
  };

  const maj = (cle, val) => setForm((f) => ({ ...f, [cle]: val }));
  const majGroupe = (groupe, cle, val) => setForm((f) => ({ ...f, [groupe]: { ...f[groupe], [cle]: val } }));

  const enregistrer = async (e) => {
    e.preventDefault();
    setErreur('');
    const annee = parseInt(form.annee, 10);
    if (!annee || annee < 2000 || annee > 2100) return setErreur("Indiquez l'année de la promotion (année du diplôme, ex. 2026).");
    if (photo && photo.size > TAILLE_MAX) return setErreur('Photo trop lourde (plus de 10 Mo) : réduisez-la puis réessayez.');
    for (const [k, max] of [['tauxReussite', 100], ['moyenne', 20], ['meilleureMoyenne', 20]]) {
      const v = num(form[k]);
      if (v !== null && (isNaN(v) || v < 0 || v > max)) return setErreur(`Valeur incorrecte : ${k === 'tauxReussite' ? 'taux de réussite (0 à 100)' : 'moyenne (0 à 20)'}.`);
    }

    setEnvoi(true);
    try {
      let photoUrl = form.photoUrl || '';
      if (photo) {
        // Photo des étudiants : fichier privé, servie uniquement aux comptes connectés via le relais
        const fd = new FormData();
        fd.append('file', photo);
        fd.append('folder', 'promotions');
        fd.append('protege', '1');
        const res = await fetch('/api/ressource/upload', { method: 'POST', body: fd });
        const r = await res.json();
        if (!res.ok) throw new Error(r.error || "Erreur lors de l'envoi de la photo");
        photoUrl = `/api/fichier?id=${encodeURIComponent(r.publicId)}&rt=${r.resourceType}&fmt=${encodeURIComponent(r.format || 'jpg')}`
          + `&nom=${encodeURIComponent(`promotion-${annee}.${r.format || 'jpg'}`)}`;
      }

      const nombres = (obj) => Object.fromEntries(Object.entries(obj).map(([k, v]) => [k, num(v) ?? 0]));
      await setDoc(doc(db, 'promotions', String(annee)), {
        annee,
        debut: parseInt(form.debut, 10) || annee - 2,
        photoUrl,
        tauxReussite: num(form.tauxReussite),
        diplomes: num(form.diplomes),
        moyenne: num(form.moyenne),
        meilleureMoyenne: num(form.meilleureMoyenne),
        poursuite: nombres(form.poursuite),
        apres: nombres(form.apres),
        dateModification: serverTimestamp(),
      });
      // Si l'année a été changée en modifiant une promotion, on retire l'ancienne fiche
      if (form.id && form.id !== String(annee)) await deleteDoc(doc(db, 'promotions', form.id));
      setForm(null);
      charger();
    } catch (err) {
      console.error(err);
      setErreur(err?.code === 'permission-denied'
        ? 'Enregistrement refusé par les règles Firestore (collection « promotions »).'
        : err.message || "Erreur lors de l'enregistrement.");
    } finally {
      setEnvoi(false);
    }
  };

  const supprimer = async (p) => {
    if (!confirm(`Supprimer la promotion ${p.annee} ? Cette action est définitive.`)) return;
    try {
      await deleteDoc(doc(db, 'promotions', p.id));
      charger();
    } catch (err) {
      console.error(err);
      alert('Suppression impossible.');
    }
  };

  if (userData?.role !== 'ADMIN') return null;

  return (
    <div className="max-w-4xl mx-auto px-4 md:px-8 py-8 md:py-10">
      <button type="button" onClick={() => (form ? setForm(null) : router.push('/dashboard'))}
        className="inline-flex items-center gap-1.5 text-sm text-cpi-ink hover:text-cpi-navy mb-4">
        <IconArrowLeft size={16} /> {form ? 'Retour à la liste' : 'Tableau de bord'}
      </button>
      <h1 className="font-display font-black text-3xl text-cpi-navy">Promotions</h1>
      <p className="text-cpi-ink mt-1 mb-6">Photo de classe et résultats affichés dans la page « Nos promotions ».</p>

      {!form ? (
        <>
          <button type="button" onClick={() => ouvrir(null)}
            className="inline-flex items-center gap-2 bg-cpi-teal text-white font-semibold text-sm px-4 py-2.5 rounded-lg hover:bg-[#15697b] mb-5">
            <IconPlus size={18} /> Nouvelle promotion
          </button>
          {promos.length === 0 ? (
            <p className="bg-white border border-cpi-border rounded-xl p-6 text-cpi-ink text-sm">Aucune promotion pour l&apos;instant.</p>
          ) : (
            <ul className="flex flex-col gap-3">
              {promos.map((p) => (
                <li key={p.id} className="bg-white border border-cpi-border rounded-xl p-4 flex items-center gap-4">
                  <span className="w-20 h-12 rounded-lg overflow-hidden bg-cpi-card flex items-center justify-center text-cpi-ink shrink-0">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    {p.photoUrl ? <img src={p.photoUrl} alt="" className="w-full h-full object-cover" /> : <IconPhoto size={20} />}
                  </span>
                  <div className="flex-1 min-w-0">
                    <p className="font-semibold text-cpi-navy">Promotion {p.annee}</p>
                    <p className="text-xs text-cpi-ink">
                      {p.debut}–{p.annee}{p.tauxReussite !== null && p.tauxReussite !== undefined ? ` · ${p.tauxReussite} % de réussite` : ''}
                      {p.diplomes ? ` · ${p.diplomes} diplômés` : ''}
                    </p>
                  </div>
                  <button type="button" onClick={() => ouvrir(p)} className="p-2 rounded-lg border border-cpi-border text-cpi-navy hover:border-cpi-teal" aria-label={`Modifier la promotion ${p.annee}`}>
                    <IconPencil size={17} />
                  </button>
                  <button type="button" onClick={() => supprimer(p)} className="p-2 rounded-lg border border-cpi-border text-red-700 hover:border-red-400" aria-label={`Supprimer la promotion ${p.annee}`}>
                    <IconTrash size={17} />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </>
      ) : (
        <form onSubmit={enregistrer} className="bg-white border border-cpi-border rounded-2xl p-6 flex flex-col gap-6">
          {erreur && <p className="text-sm text-red-700 bg-red-50 border border-red-200 rounded-lg px-4 py-3">{erreur}</p>}

          <fieldset className="grid sm:grid-cols-2 gap-4">
            <label className="text-xs text-cpi-ink">Année du diplôme *
              <input type="number" value={form.annee} onChange={(e) => maj('annee', e.target.value)} placeholder="2026" className={`${champ} mt-1`} required />
            </label>
            <label className="text-xs text-cpi-ink">Année d&apos;entrée
              <input type="number" value={form.debut} onChange={(e) => maj('debut', e.target.value)} placeholder="2024" className={`${champ} mt-1`} />
            </label>
          </fieldset>

          <div>
            <p className="text-xs text-cpi-ink mb-1">Photo de la promotion</p>
            <div className="flex items-center gap-4">
              <span className="w-32 h-20 rounded-lg overflow-hidden bg-cpi-card flex items-center justify-center text-cpi-ink shrink-0">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                {apercu ? <img src={apercu} alt="" className="w-full h-full object-cover" />
                  : form.photoUrl ? <img src={form.photoUrl} alt="" className="w-full h-full object-cover" /> : <IconPhoto size={24} />}
              </span>
              <input type="file" accept=".jpg,.jpeg,.png,.webp" onChange={(e) => setPhoto(e.target.files[0] || null)} className="text-sm" />
            </div>
            <p className="text-xs text-cpi-ink mt-2">JPG ou PNG, 10 Mo max. Visible uniquement par les comptes connectés.</p>
          </div>

          <fieldset className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <legend className="font-semibold text-cpi-navy mb-2">Résultats</legend>
            <label className="text-xs text-cpi-ink">Taux de réussite (%)
              <input inputMode="decimal" value={form.tauxReussite} onChange={(e) => maj('tauxReussite', e.target.value)} placeholder="92,67" className={`${champ} mt-1`} />
            </label>
            <label className="text-xs text-cpi-ink">Diplômés
              <input type="number" min="0" value={form.diplomes} onChange={(e) => maj('diplomes', e.target.value)} placeholder="28" className={`${champ} mt-1`} />
            </label>
            <label className="text-xs text-cpi-ink">Moyenne générale (/20)
              <input inputMode="decimal" value={form.moyenne} onChange={(e) => maj('moyenne', e.target.value)} placeholder="12,8" className={`${champ} mt-1`} />
            </label>
            <label className="text-xs text-cpi-ink">Meilleure moyenne (/20)
              <input inputMode="decimal" value={form.meilleureMoyenne} onChange={(e) => maj('meilleureMoyenne', e.target.value)} placeholder="15" className={`${champ} mt-1`} />
            </label>
          </fieldset>

          {[
            { groupe: 'poursuite', titre: "Poursuite d'études (%)", cats: POURSUITE },
            { groupe: 'apres', titre: 'Après le BTS (%)', cats: APRES },
          ].map(({ groupe, titre, cats }) => {
            const total = somme(form[groupe]);
            return (
              <fieldset key={groupe} className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <legend className="font-semibold text-cpi-navy mb-2">
                  {titre}
                  <span className={`ml-2 text-xs font-normal ${total === 100 || total === 0 ? 'text-cpi-ink' : 'text-[#b45309]'}`}>
                    total : {total} %{total !== 100 && total !== 0 ? ' (devrait faire 100 %)' : ''}
                  </span>
                </legend>
                {cats.map((c) => (
                  <label key={c.cle} className="text-xs text-cpi-ink">{c.label}
                    <input inputMode="decimal" value={form[groupe][c.cle]} onChange={(e) => majGroupe(groupe, c.cle, e.target.value)} placeholder="0" className={`${champ} mt-1`} />
                  </label>
                ))}
              </fieldset>
            );
          })}

          <div className="flex gap-3">
            <button type="submit" disabled={envoi}
              className="flex-1 bg-cpi-teal text-white font-semibold text-sm py-3 rounded-lg hover:bg-[#15697b] disabled:opacity-50">
              {envoi ? 'Enregistrement…' : 'Enregistrer la promotion'}
            </button>
            <button type="button" onClick={() => setForm(null)} disabled={envoi}
              className="flex-1 border border-cpi-border text-cpi-ink text-sm py-3 rounded-lg hover:border-cpi-ink">
              Annuler
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
