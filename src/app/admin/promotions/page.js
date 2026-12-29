'use client';

// Admin : saisie de la photo et des statistiques de chaque promotion (collection « promotions »,
// un document par année de diplôme). Affichage dans /dashboard/promotions.

import { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { collection, getDocs, doc, setDoc, deleteDoc, serverTimestamp } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { useAuth } from '@/lib/AuthContext';
import { POURSUITE, calculer, erreursPromotion, pct } from '@/lib/promotions';
import { IconPhoto, IconPencil, IconTrash, IconPlus, IconArrowLeft } from '@tabler/icons-react';

const VIDE = {
  annee: '', debut: '', photoUrl: '', effectif: '', diplomes: '', moyenne: '', meilleureMoyenne: '', emploi: '',
  poursuite: Object.fromEntries(POURSUITE.map((x) => [x.cle, ''])),
};
const TAILLE_MAX = 10 * 1024 * 1024;
// Nombre ou vide (« 12,8 » accepté)
const num = (v) => (v === '' || v === null || v === undefined ? null : Number(String(v).replace(',', '.')));

const champ = 'w-full bg-white border border-cpi-border rounded-lg px-3 py-2 text-sm text-cpi-navy focus:outline-none focus:border-cpi-teal';

export default function AdminPromotionsPage() {
  const { user, userData, loading } = useAuth();
  const router = useRouter();
  const [promos, setPromos] = useState([]);
  const [form, setForm] = useState(null); // null = liste ; objet = formulaire ouvert
  const [photo, setPhoto] = useState(null);
  const [envoi, setEnvoi] = useState(false);
  const [erreur, setErreur] = useState('');
  const calc = useMemo(() => calculer(form || {}), [form]);
  const incoherences = form ? erreursPromotion(form).filter((m) => !m.startsWith("Indiquez")) : [];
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
    setForm(p ? { ...VIDE, ...p, poursuite: { ...VIDE.poursuite, ...p.poursuite } } : { ...VIDE });
  };

  const maj = (cle, val) => setForm((f) => ({ ...f, [cle]: val }));
  const majGroupe = (groupe, cle, val) => setForm((f) => ({ ...f, [groupe]: { ...f[groupe], [cle]: val } }));

  const enregistrer = async (e) => {
    e.preventDefault();
    setErreur('');
    const annee = parseInt(form.annee, 10);
    if (!annee || annee < 2000 || annee > 2100) return setErreur("Indiquez l'année de la promotion (année du diplôme, ex. 2026).");
    if (photo && photo.size > TAILLE_MAX) return setErreur('Photo trop lourde (plus de 10 Mo) : réduisez-la puis réessayez.');
    for (const k of ['moyenne', 'meilleureMoyenne']) {
      const v = num(form[k]);
      if (v !== null && (isNaN(v) || v < 0 || v > 20)) return setErreur('Valeur incorrecte : une moyenne doit être entre 0 et 20.');
    }
    if (erreursPromotion(form).length) return setErreur(erreursPromotion(form)[0]);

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
        // Nombres d'étudiants uniquement : les pourcentages sont calculés à l'affichage
        effectif: num(form.effectif) ?? 0,
        diplomes: num(form.diplomes) ?? 0,
        moyenne: num(form.moyenne),
        meilleureMoyenne: num(form.meilleureMoyenne),
        poursuite: nombres(form.poursuite),
        emploi: num(form.emploi) ?? 0,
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
                      {p.debut}–{p.annee}
                      {p.effectif ? ` · ${p.diplomes} diplômés sur ${p.effectif} (${String(calculer(p).taux).replace('.', ',')} %)` : ' · à compléter'}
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
            <legend className="font-semibold text-cpi-navy mb-2">Résultats <span className="text-xs font-normal text-cpi-ink">(nombres d&apos;étudiants)</span></legend>
            <label className="text-xs text-cpi-ink">Effectif de la promo *
              <input type="number" min="0" value={form.effectif} onChange={(e) => maj('effectif', e.target.value)} placeholder="30" className={`${champ} mt-1`} />
            </label>
            <label className="text-xs text-cpi-ink">Diplômés
              <input type="number" min="0" value={form.diplomes} onChange={(e) => maj('diplomes', e.target.value)} placeholder="27" className={`${champ} mt-1`} />
            </label>
            <label className="text-xs text-cpi-ink">Moyenne générale (/20)
              <input inputMode="decimal" value={form.moyenne} onChange={(e) => maj('moyenne', e.target.value)} placeholder="12,8" className={`${champ} mt-1`} />
            </label>
            <label className="text-xs text-cpi-ink">Meilleure moyenne (/20)
              <input inputMode="decimal" value={form.meilleureMoyenne} onChange={(e) => maj('meilleureMoyenne', e.target.value)} placeholder="15" className={`${champ} mt-1`} />
            </label>
          </fieldset>

          <fieldset className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <legend className="font-semibold text-cpi-navy mb-2">Après le BTS <span className="text-xs font-normal text-cpi-ink">(nombre de diplômés dans chaque situation)</span></legend>
            {POURSUITE.map((x) => (
              <label key={x.cle} className="text-xs text-cpi-ink">{x.label}
                <input type="number" min="0" value={form.poursuite[x.cle]} onChange={(e) => majGroupe('poursuite', x.cle, e.target.value)} placeholder="0" className={`${champ} mt-1`} />
              </label>
            ))}
            <label className="text-xs text-cpi-ink">En emploi
              <input type="number" min="0" value={form.emploi} onChange={(e) => maj('emploi', e.target.value)} placeholder="0" className={`${champ} mt-1`} />
            </label>
          </fieldset>

          {/* Récapitulatif calculé en direct : ce que verra la page « Nos promotions » */}
          <div className="rounded-xl bg-cpi-bg border border-cpi-border px-4 py-3 text-sm text-cpi-navy">
            <p className="font-semibold mb-1">Ce qui sera affiché</p>
            <p>Taux de réussite : <b>{calc.taux !== null ? `${String(calc.taux).replace('.', ',')} %` : '—'}</b> ({calc.diplomes} diplômés sur {calc.effectif})</p>
            <p>Poursuite d&apos;études : <b>{calc.etudes}</b> ({pct(calc.etudes, calc.diplomes)} %) · Emploi : <b>{calc.emploi}</b> ({pct(calc.emploi, calc.diplomes)} %) · Autre / non renseigné : <b>{calc.autre}</b> ({pct(calc.autre, calc.diplomes)} %)</p>
            {incoherences.map((m) => <p key={m} className="text-[#b45309] mt-1">⚠️ {m}</p>)}
          </div>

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
