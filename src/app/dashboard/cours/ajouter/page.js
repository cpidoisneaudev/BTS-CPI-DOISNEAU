'use client';

import { useState, useEffect } from 'react';
import { useAuth } from '@/lib/AuthContext';
import { useRouter } from 'next/navigation';
import { collection, addDoc, serverTimestamp, query, where, getDocs } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { LecteurDrive } from '@/components/LecteurDocument';

const MATIERES = [
  { value: 'comportement', label: 'Comportement mécanique' },
  { value: 'construction', label: 'Construction mécanique' },
  { value: 'conception', label: 'Conception mécanique' },
  { value: 'industrialisation', label: 'Industrialisation' },
];

const TYPES = [
  { value: 'cours', label: '📖 Cours' },
  { value: 'td', label: '✏️ TD' },
  { value: 'tp', label: '🔬 TP' },
  { value: 'examen', label: '📝 Examen' },
  { value: 'devoir', label: '🗒️ Devoir' },
  { value: 'corrige', label: '✅ Corrigé' },
  { value: 'projet', label: '🏆 Ancien projet' },
];

// Types privés : envoyés sur Cloudinary en mode protégé, lisibles seulement par les comptes connectés
const PROTEGES = ['examen', 'devoir', 'corrige'];
const TAILLE_MAX = 10 * 1024 * 1024; // limite d'un fichier sur le compte Cloudinary gratuit

const aujourdhuiISO = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
const LIBELLE_CIBLE = { td: 'TD', tp: 'TP', devoir: 'Devoir', examen: 'Examen' };

// Identifiant d'un lien Google Drive : …/file/d/ID/… ou …?id=ID
const getDriveId = (url) => url.match(/\/file\/d\/([\w-]{10,})/)?.[1] || url.match(/[?&]id=([\w-]{10,})/)?.[1] || null;

const FICHIERS_ACCEPTES = '.pdf,.doc,.docx,.ppt,.pptx,.xls,.xlsx,.zip,.rar,.SLDPRT,.SLDASM,.SLDDRW,.CATPart,.CATProduct,.jpg,.jpeg,.png';

export default function AjouterCoursPage() {
  const { user, userData } = useAuth();
  const router = useRouter();

  // Type du fichier Drive vérifié par l'aperçu, mémorisé avec l'identifiant pour ne pas garder celui d'un ancien lien
  const [driveVu, setDriveVu] = useState(null);
  const [form, setForm] = useState({
    titre: '',
    description: '',
    matiere: '',
    type: '',
    chapitre: '',
    sousChapitre: '',
    youtubeUrl: '',
    driveUrl: '',
    // Vue Progression : date de la séance (semaine du tableau), code court facultatif, TD corrigé
    semaine: aujourdhuiISO(),
    code: '',
    corrigeDe: '',
  });
  // TD, TP, devoirs et examens de la matière, proposés pour accrocher un corrigé
  const [cibles, setCibles] = useState([]);
  const [fichier, setFichier] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState('');
  const [sourceType, setSourceType] = useState('fichier');

  // Chapitres existants pour la matière sélectionnée
  const [chapitresExistants, setChapitresExistants] = useState([]);
  const [loadingChapitres, setLoadingChapitres] = useState(false);
  const [nouveauChapitre, setNouveauChapitre] = useState(false); // true = mode saisie libre
  // Grands chapitres fixés par le référentiel BTS CPI (referentiel/{matiere}/sequences)
  const [chapitresReferentiel, setChapitresReferentiel] = useState([]);
  // Sous-chapitres déjà utilisés, proposés en suggestion : { chapitre: [sous-chapitres] }
  const [sousExistants, setSousExistants] = useState({});

  // Charger les chapitres existants quand la matière change
  useEffect(() => {
    if (!form.matiere || !user) {
      setChapitresExistants([]);
      return;
    }
    const fetchChapitres = async () => {
      setLoadingChapitres(true);
      try {
        const [snap, refSnap] = await Promise.all([
          getDocs(query(collection(db, 'cours'), where('matiere', '==', form.matiere))),
          getDocs(collection(db, 'referentiel', form.matiere, 'sequences')).catch(() => null),
        ]);
        const ref = [...new Set((refSnap?.docs || []).map(d => d.data().seq?.trim()).filter(Boolean))]
          .sort((a, b) => a.localeCompare(b, 'fr', { numeric: true }));
        const docs = snap.docs.map(d => d.data());
        setCibles(snap.docs
          .map(d => ({ id: d.id, ...d.data() }))
          .filter(d => LIBELLE_CIBLE[d.type])
          .sort((a, b) => (a.titre || '').localeCompare(b.titre || '', 'fr', { numeric: true })));
        const chapitres = [...new Set(docs.map(d => d.chapitre?.trim()).filter(Boolean))]
          .filter(c => !ref.includes(c))
          .sort((a, b) => a.localeCompare(b, 'fr', { numeric: true }));
        const sous = {};
        docs.forEach(d => {
          const ch = d.chapitre?.trim(), sc = d.sousChapitre?.trim();
          if (ch && sc) sous[ch] = [...new Set([...(sous[ch] || []), sc])].sort();
        });
        setChapitresReferentiel(ref);
        setChapitresExistants(chapitres);
        setSousExistants(sous);
        // Reset chapitre selection
        setForm(prev => ({ ...prev, chapitre: '', sousChapitre: '', corrigeDe: '' }));
        setNouveauChapitre(false);
      } catch (err) {
        console.error(err);
      } finally {
        setLoadingChapitres(false);
      }
    };
    fetchChapitres();
  }, [form.matiere, user]);

  const uploadCloudinary = async (file) => {
    const formData = new FormData();
    formData.append('file', file);
    formData.append('folder', `cours/${form.matiere}/${form.type}`);
    if (PROTEGES.includes(form.type)) formData.append('protege', '1');
    const res = await fetch('/api/ressource/upload', { method: 'POST', body: formData });
    if (!res.ok) {
      const data = await res.json();
      throw new Error(data.error || 'Erreur upload');
    }
    return await res.json();
  };

  const getYoutubeId = (url) => {
    const regex = /(?:youtube\.com\/watch\?v=|youtu\.be\/)([^&\n?#]+)/;
    const match = url.match(regex);
    return match ? match[1] : null;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!form.titre || !form.matiere || !form.type) {
      setError('Veuillez remplir tous les champs obligatoires.');
      return;
    }
    if (sourceType === 'fichier' && !fichier) {
      setError('Veuillez sélectionner un fichier.');
      return;
    }
    const protege = PROTEGES.includes(form.type);
    if (sourceType === 'fichier' && fichier.size > TAILLE_MAX) {
      setError(protege
        ? 'Fichier trop lourd (plus de 10 Mo). Pour un devoir, un examen ou un corrigé, compressez le PDF puis réessayez.'
        : 'Fichier trop lourd (plus de 10 Mo) : déposez-le sur Google Drive et choisissez « Lien Google Drive ».');
      return;
    }
    if (sourceType === 'drive' && !getDriveId(form.driveUrl)) {
      setError('Lien Google Drive invalide : copiez le lien de partage du fichier.');
      return;
    }
    if (sourceType === 'youtube' && !form.youtubeUrl) {
      setError('Veuillez entrer un lien YouTube.');
      return;
    }
    if (sourceType === 'youtube' && !getYoutubeId(form.youtubeUrl)) {
      setError('Lien YouTube invalide.');
      return;
    }

    setUploading(true);
    setProgress(0);

    try {
      let ressource = null;
      if (sourceType === 'fichier') {
        setProgress(30);
        ressource = await uploadCloudinary(fichier);
        setProgress(80);
      }

      await addDoc(collection(db, 'cours'), {
        titre: form.titre,
        description: form.description,
        matiere: form.matiere,
        type: form.type,
        chapitre: form.chapitre.trim() || '',
        sousChapitre: form.sousChapitre.trim() || '',
        ...(/^\d{4}-\d{2}-\d{2}$/.test(form.semaine) && { semaine: form.semaine }),
        ...(form.code.trim() && { code: form.code.trim().slice(0, 10) }),
        ...(form.type === 'corrige' && form.corrigeDe && { corrigeDe: form.corrigeDe }),
        sourceType,
        ...(sourceType === 'fichier' && ressource && ressource.protege && {
          // Pas de lien Cloudinary enregistré : le relais fabrique un lien signé à chaque lecture
          protege: true,
          fileUrl: `/api/fichier?id=${encodeURIComponent(ressource.publicId)}&rt=${ressource.resourceType}`
            + `&fmt=${encodeURIComponent(ressource.format || '')}`
            + `&nom=${encodeURIComponent(form.titre.replace(/[\\/:*?"<>|]/g, '-').trim() + (ressource.format ? `.${ressource.format}` : ''))}`,
          filePublicId: ressource.publicId,
          fileFormat: ressource.format,
          fileSize: ressource.size,
          fileResourceType: ressource.resourceType,
        }),
        ...(sourceType === 'fichier' && ressource && !ressource.protege && {
          fileUrl: ressource.url,
          filePublicId: ressource.publicId,
          fileFormat: ressource.format,
          fileSize: ressource.size,
          fileResourceType: ressource.resourceType,
        }),
        ...(sourceType === 'drive' && {
          driveUrl: form.driveUrl.trim(),
          driveId: getDriveId(form.driveUrl),
          // Devoir, examen, corrigé : lu par le relais du site (réservé aux comptes connectés).
          // Cours, TD, TP : aperçu Google, beaucoup plus rapide.
          ...(protege && { driveProtege: true }),
          // Type du fichier (PDF, vidéo…) : le lecteur l'ouvre tout de suite, sans appel préalable
          ...(protege && driveVu?.id === getDriveId(form.driveUrl) && { driveType: driveVu.type }),
        }),
        ...(sourceType === 'youtube' && {
          youtubeUrl: form.youtubeUrl,
          youtubeId: getYoutubeId(form.youtubeUrl),
        }),
        profId: user.uid,
        profNom: `${userData.prenom} ${userData.nom}`,
        dateCreation: serverTimestamp(),
        dateModification: serverTimestamp(),
      });

      setProgress(100);
      router.push('/dashboard/cours?success=ajout');
    } catch (err) {
      console.error(err);
      setError(err.message?.includes('Session') ? err.message : 'Erreur lors de la publication. Réessayez.');
    } finally {
      setUploading(false);
    }
  };

  // Après tous les hooks (règle de React) : réservé aux professeurs et administrateurs
  if (userData?.role !== 'PROF' && userData?.role !== 'ADMIN') {
    router.push('/dashboard');
    return null;
  }

  return (
    <div className="min-h-screen bg-[#e8eef4] text-[#0f2c4c]">
      <div className="max-w-2xl mx-auto px-6 md:px-10 py-12">

        <button onClick={() => router.push('/dashboard/cours')} className="text-[#4b5d70] hover:text-[#0f2c4c] text-sm mb-6">
          ← Retour
        </button>

        <h1 className="text-2xl font-medium text-[#0f2c4c] mb-2">Ajouter une ressource</h1>
        <p className="text-[#4b5d70] text-sm mb-8">Publiez une ressource pour vos étudiants</p>

        <form onSubmit={handleSubmit} className="flex flex-col gap-5">

          {error && (
            <div className="bg-red-500/10 border border-red-500/30 rounded-lg px-4 py-3">
              <p className="text-red-400 text-sm">{error}</p>
            </div>
          )}

          {/* Matière — en premier pour charger les chapitres */}
          <div>
            <label className="text-xs text-[#4b5d70] mb-1.5 block">Matière *</label>
            <select
              value={form.matiere}
              onChange={(e) => setForm({ ...form, matiere: e.target.value })}
              required
              className="w-full bg-[#ffffff] border border-[#d3dce5] rounded-lg px-4 py-2.5 text-sm text-[#0f2c4c] focus:outline-none focus:border-[#1b7f95] transition-colors"
            >
              <option value="">Sélectionner une matière</option>
              {MATIERES.map(m => (
                <option key={m.value} value={m.value}>{m.label}</option>
              ))}
            </select>
          </div>

          {/* Chapitre — dynamique selon la matière */}
          {form.matiere && (
            <div>
              <label className="text-xs text-[#4b5d70] mb-1.5 block">
                Chapitre <span className="font-normal">(regroupe les TD/TP/Éval sous un même cours)</span>
              </label>

              {loadingChapitres ? (
                <div className="flex items-center gap-2 text-xs text-[#4b5d70] py-2">
                  <div className="w-3 h-3 border border-[#1b7f95] border-t-transparent rounded-full animate-spin" />
                  Chargement des chapitres...
                </div>
              ) : chapitresReferentiel.length > 0 ? (
                <select
                  value={form.chapitre}
                  onChange={(e) => setForm({ ...form, chapitre: e.target.value, sousChapitre: '' })}
                  className="w-full bg-[#ffffff] border border-[#d3dce5] rounded-lg px-4 py-2.5 text-sm text-[#0f2c4c] focus:outline-none focus:border-[#1b7f95] transition-colors"
                >
                  <option value="">Sélectionner un chapitre du référentiel</option>
                  <optgroup label="Référentiel BTS CPI">
                    {chapitresReferentiel.map(ch => <option key={ch} value={ch}>{ch}</option>)}
                  </optgroup>
                  {chapitresExistants.length > 0 && (
                    <optgroup label="Anciens chapitres (déjà utilisés)">
                      {chapitresExistants.map(ch => <option key={ch} value={ch}>{ch}</option>)}
                    </optgroup>
                  )}
                </select>
              ) : !nouveauChapitre ? (
                <div className="flex flex-col gap-2">
                  {/* Chapitres existants */}
                  {chapitresExistants.length > 0 && (
                    <div className="flex flex-col gap-1.5">
                      <p className="text-[10px] text-[#4b5d70] uppercase tracking-wide">Chapitres existants</p>
                      <div className="flex flex-wrap gap-2">
                        {chapitresExistants.map((ch) => (
                          <button
                            key={ch}
                            type="button"
                            onClick={() => setForm({ ...form, chapitre: ch })}
                            className={`text-xs px-3 py-2 rounded-lg border transition-colors ${
                              form.chapitre === ch
                                ? 'bg-[#1b7f95] text-white border-[#1b7f95]'
                                : 'bg-[#ffffff] text-[#4b5d70] border-[#d3dce5] hover:border-[#1b7f95] hover:text-[#0f2c4c]'
                            }`}
                          >
                            {ch}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Bouton nouveau chapitre */}
                  <button
                    type="button"
                    onClick={() => { setNouveauChapitre(true); setForm(prev => ({ ...prev, chapitre: '' })); }}
                    className="text-xs text-[#1b7f95] hover:underline text-left mt-1"
                  >
                    + Créer un nouveau chapitre
                  </button>

                  {chapitresExistants.length === 0 && (
                    <p className="text-xs text-[#4b5d70]">Aucun chapitre existant pour cette matière — créez-en un.</p>
                  )}
                </div>
              ) : (
                <div className="flex flex-col gap-2">
                  <input
                    type="text"
                    value={form.chapitre}
                    onChange={(e) => setForm({ ...form, chapitre: e.target.value })}
                    placeholder="Ex: Schéma cinématique"
                    autoFocus
                    className="w-full bg-[#ffffff] border border-[#d3dce5] rounded-lg px-4 py-2.5 text-sm text-[#0f2c4c] placeholder-[#4b5d70] focus:outline-none focus:border-[#1b7f95] transition-colors"
                  />
                  {chapitresExistants.length > 0 && (
                    <button
                      type="button"
                      onClick={() => { setNouveauChapitre(false); setForm(prev => ({ ...prev, chapitre: '' })); }}
                      className="text-xs text-[#4b5d70] hover:text-[#0f2c4c] text-left"
                    >
                      ← Choisir un chapitre existant
                    </button>
                  )}
                </div>
              )}

              {/* Sous-chapitre (facultatif) */}
              {form.chapitre && (
                <div className="mt-3">
                  <label className="text-xs text-[#4b5d70] mb-1.5 block">
                    Sous-chapitre <span className="font-normal">(facultatif — ex. Rappels, Liaisons mécaniques)</span>
                  </label>
                  <input
                    type="text"
                    list="sous-chapitres"
                    value={form.sousChapitre}
                    onChange={(e) => setForm({ ...form, sousChapitre: e.target.value })}
                    placeholder="Saisir ou choisir un sous-chapitre"
                    className="w-full bg-[#ffffff] border border-[#d3dce5] rounded-lg px-4 py-2.5 text-sm text-[#0f2c4c] placeholder-[#4b5d70] focus:outline-none focus:border-[#1b7f95] transition-colors"
                  />
                  <datalist id="sous-chapitres">
                    {(sousExistants[form.chapitre] || []).map(sc => <option key={sc} value={sc} />)}
                  </datalist>
                </div>
              )}
            </div>
          )}

          {/* Progression : semaine de la séance, code court, TD corrigé */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="text-xs text-[#4b5d70] mb-1.5 block">Date de la séance <span className="font-normal">(place le document dans sa semaine)</span></label>
              <input type="date" value={form.semaine} onChange={(e) => setForm({ ...form, semaine: e.target.value })}
                className="w-full bg-[#ffffff] border border-[#d3dce5] rounded-lg px-4 py-2.5 text-sm text-[#0f2c4c] focus:outline-none focus:border-[#1b7f95] transition-colors" />
            </div>
            <div>
              <label className="text-xs text-[#4b5d70] mb-1.5 block">Code court <span className="font-normal">(facultatif — ex. TD2.1)</span></label>
              <input type="text" maxLength={10} value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value })}
                placeholder="Numéroté automatiquement si vide"
                className="w-full bg-[#ffffff] border border-[#d3dce5] rounded-lg px-4 py-2.5 text-sm text-[#0f2c4c] placeholder-[#4b5d70] focus:outline-none focus:border-[#1b7f95] transition-colors" />
            </div>
          </div>
          {form.type === 'corrige' && form.matiere && (
            <div>
              <label className="text-xs text-[#4b5d70] mb-1.5 block">Corrigé de… <span className="font-normal">(le lien « corrigé » s'affichera à côté)</span></label>
              <select value={form.corrigeDe} onChange={(e) => setForm({ ...form, corrigeDe: e.target.value })}
                className="w-full bg-[#ffffff] border border-[#d3dce5] rounded-lg px-4 py-2.5 text-sm text-[#0f2c4c] focus:outline-none focus:border-[#1b7f95] transition-colors">
                <option value="">— Aucun (corrigé affiché seul) —</option>
                {cibles.map((c) => (
                  <option key={c.id} value={c.id}>{LIBELLE_CIBLE[c.type]} · {c.code ? `${c.code} · ` : ''}{c.titre}{c.chapitre ? ` (${c.chapitre})` : ''}</option>
                ))}
              </select>
            </div>
          )}

          {/* Titre */}
          <div>
            <label className="text-xs text-[#4b5d70] mb-1.5 block">Titre *</label>
            <input
              type="text"
              value={form.titre}
              onChange={(e) => setForm({ ...form, titre: e.target.value })}
              placeholder="Ex: TD — Analyse cinématique"
              required
              className="w-full bg-[#ffffff] border border-[#d3dce5] rounded-lg px-4 py-2.5 text-sm text-[#0f2c4c] placeholder-[#4b5d70] focus:outline-none focus:border-[#1b7f95] transition-colors"
            />
          </div>

          {/* Type */}
          <div>
            <label className="text-xs text-[#4b5d70] mb-1.5 block">Type *</label>
            <div className="flex flex-wrap gap-2">
              {TYPES.map(t => (
                <button
                  key={t.value}
                  type="button"
                  onClick={() => {
                    setForm({ ...form, type: t.value });
                    if (PROTEGES.includes(t.value) && sourceType === 'drive') setSourceType('fichier');
                  }}
                  className={`text-xs px-4 py-2 rounded-lg border transition-colors ${
                    form.type === t.value
                      ? 'bg-[#1b7f95] text-white border-[#1b7f95]'
                      : 'bg-[#ffffff] text-[#4b5d70] border-[#d3dce5] hover:border-[#1b7f95]'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>
          </div>

          {/* Description */}
          <div>
            <label className="text-xs text-[#4b5d70] mb-1.5 block">Description</label>
            <textarea
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              placeholder="Décrivez le contenu de cette ressource..."
              rows={2}
              className="w-full bg-[#ffffff] border border-[#d3dce5] rounded-lg px-4 py-2.5 text-sm text-[#0f2c4c] placeholder-[#4b5d70] focus:outline-none focus:border-[#1b7f95] transition-colors resize-none"
            />
          </div>

          {/* Source */}
          <div>
            <label className="text-xs text-[#4b5d70] mb-1.5 block">Type de ressource *</label>
            <div className="flex gap-2 mb-4">
              <button
                type="button"
                onClick={() => setSourceType('fichier')}
                className={`flex-1 text-xs py-2.5 rounded-lg border transition-colors ${
                  sourceType === 'fichier'
                    ? 'bg-[#1b7f95] text-white border-[#1b7f95]'
                    : 'bg-[#ffffff] text-[#4b5d70] border-[#d3dce5] hover:border-[#1b7f95]'
                }`}
              >
                📁 Fichier (PDF, CAD, Word...)
              </button>
              <button
                type="button"
                onClick={() => setSourceType('youtube')}
                className={`flex-1 text-xs py-2.5 rounded-lg border transition-colors ${
                  sourceType === 'youtube'
                    ? 'bg-[#1b7f95] text-white border-[#1b7f95]'
                    : 'bg-[#ffffff] text-[#4b5d70] border-[#d3dce5] hover:border-[#1b7f95]'
                }`}
              >
                ▶️ Vidéo YouTube
              </button>
              <button
                type="button"
                onClick={() => setSourceType('drive')}
                className={`flex-1 text-xs py-2.5 rounded-lg border transition-colors ${
                  sourceType === 'drive'
                    ? 'bg-[#1b7f95] text-white border-[#1b7f95]'
                    : 'bg-[#ffffff] text-[#4b5d70] border-[#d3dce5] hover:border-[#1b7f95]'
                }`}
              >
                ☁️ Lien Google Drive
              </button>
            </div>

            {PROTEGES.includes(form.type) && (
              <p className="text-xs text-[#9a3b2c] bg-[#fbe7e4] border border-[#f1c9c2] rounded-lg px-3 py-2 mb-4">
                🔒 Document protégé : il sera lisible uniquement par les comptes connectés au site.
              </p>
            )}

            {sourceType === 'drive' && (
              <div className="flex flex-col gap-2">
                <input
                  type="url"
                  value={form.driveUrl}
                  onChange={(e) => setForm({ ...form, driveUrl: e.target.value })}
                  placeholder="https://drive.google.com/file/d/…/view"
                  className="w-full bg-[#ffffff] border border-[#d3dce5] rounded-lg px-4 py-2.5 text-sm text-[#0f2c4c] placeholder-[#4b5d70] focus:outline-none focus:border-[#1b7f95] transition-colors"
                />
                {form.driveUrl && !getDriveId(form.driveUrl) && (
                  <p className="text-xs text-red-600">Lien non reconnu : utilisez « Partager → Copier le lien » sur le fichier.</p>
                )}
                {PROTEGES.includes(form.type) ? (
                  <p className="text-xs text-[#4b5d70] leading-relaxed">
                    Pour les fichiers de plus de 10 Mo. Dans Google Drive : clic droit sur le fichier → <b>Partager</b> →
                    Accès général <b>« Limité »</b>, puis ajoutez comme <b>Lecteur</b> l'adresse du site (affichée dans l'aperçu
                    ci-dessous) → <b>Copier le lien</b>. Personne ne pourra l'ouvrir en dehors du site.
                  </p>
                ) : (
                  <p className="text-xs text-[#4b5d70] leading-relaxed">
                    Pour les fichiers de plus de 10 Mo. Dans Google Drive : clic droit sur le fichier → <b>Partager</b> →
                    Accès général : <b>« Tous les utilisateurs disposant du lien »</b>, rôle <b>Lecteur</b> → <b>Copier le lien</b>.
                  </p>
                )}
                {getDriveId(form.driveUrl) && (
                  <div className="mt-1 rounded-xl overflow-hidden border border-[#d3dce5] bg-cpi-bg h-72">
                    {/* Aperçu tel que les étudiants le verront : s'il s'affiche, ils pourront l'ouvrir */}
                    <LecteurDrive
                      key={`${getDriveId(form.driveUrl)}-${PROTEGES.includes(form.type)}`}
                      id={getDriveId(form.driveUrl)}
                      protege={PROTEGES.includes(form.type)}
                      onInfo={(i) => setDriveVu({ id: getDriveId(form.driveUrl), type: i.type })}
                    />
                  </div>
                )}
              </div>
            )}

            {sourceType === 'fichier' && (
              <div
                className="border-2 border-dashed border-[#d3dce5] rounded-xl p-8 text-center hover:border-[#1b7f95]/50 transition-colors cursor-pointer"
                onClick={() => document.getElementById('fileInput').click()}
              >
                <input
                  id="fileInput"
                  type="file"
                  accept={FICHIERS_ACCEPTES}
                  onChange={(e) => setFichier(e.target.files[0])}
                  className="hidden"
                />
                {fichier ? (
                  <div>
                    <p className="text-sm text-[#1b7f95] font-medium">✅ {fichier.name}</p>
                    <p className="text-xs text-[#4b5d70] mt-1">{(fichier.size / 1024 / 1024).toFixed(2)} MB</p>
                  </div>
                ) : (
                  <div>
                    <p className="text-3xl mb-3">📁</p>
                    <p className="text-sm text-[#0f2c4c] mb-1">Cliquez pour sélectionner un fichier</p>
                    <p className="text-xs text-[#4b5d70]">PDF, Word, PowerPoint, Excel, CAD, ZIP (max 10 Mo — au-delà, utilisez un lien Google Drive)</p>
                  </div>
                )}
              </div>
            )}

            {sourceType === 'youtube' && (
              <div>
                <input
                  type="url"
                  value={form.youtubeUrl}
                  onChange={(e) => setForm({ ...form, youtubeUrl: e.target.value })}
                  placeholder="https://www.youtube.com/watch?v=..."
                  className="w-full bg-[#ffffff] border border-[#d3dce5] rounded-lg px-4 py-2.5 text-sm text-[#0f2c4c] placeholder-[#4b5d70] focus:outline-none focus:border-[#1b7f95] transition-colors"
                />
                {form.youtubeUrl && getYoutubeId(form.youtubeUrl) && (
                  <div className="mt-3 rounded-xl overflow-hidden border border-[#d3dce5]">
                    <iframe
                      src={`https://www.youtube.com/embed/${getYoutubeId(form.youtubeUrl)}`}
                      className="w-full aspect-video"
                      allowFullScreen
                    />
                  </div>
                )}
              </div>
            )}
          </div>

          {uploading && (
            <div className="bg-[#ffffff] border border-[#d3dce5] rounded-lg p-4">
              <div className="flex justify-between text-xs text-[#4b5d70] mb-2">
                <span>Upload en cours...</span>
                <span>{progress}%</span>
              </div>
              <div className="w-full bg-[#d3dce5] rounded-full h-1.5">
                <div className="bg-[#1b7f95] h-1.5 rounded-full transition-all duration-300" style={{ width: `${progress}%` }} />
              </div>
            </div>
          )}

          <div className="flex gap-3 mt-2">
            <button
              type="submit"
              disabled={uploading}
              className="flex-1 bg-[#1b7f95] text-white font-medium text-sm py-3 rounded-lg hover:bg-[#15697b] transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {uploading ? (
                <span className="flex items-center justify-center gap-2">
                  <span className="w-4 h-4 border-2 border-[#e8eef4] border-t-transparent rounded-full animate-spin" />
                  Publication...
                </span>
              ) : 'Publier la ressource'}
            </button>
            <button
              type="button"
              onClick={() => router.push('/dashboard/cours')}
              disabled={uploading}
              className="flex-1 border border-[#d3dce5] text-[#4b5d70] text-sm py-3 rounded-lg hover:border-[#4b5d70] hover:text-[#0f2c4c] transition-colors disabled:opacity-50"
            >
              Annuler
            </button>
          </div>

        </form>
      </div>
    </div>
  );
}