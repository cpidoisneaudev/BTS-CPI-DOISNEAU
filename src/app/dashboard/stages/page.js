'use client';

import { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/lib/AuthContext';
import { db } from '@/lib/firebase';
import {
  collection,
  query,
  where,
  orderBy,
  onSnapshot,
  addDoc,
  updateDoc,
  deleteDoc,
  doc,
  setDoc,
  serverTimestamp,
} from 'firebase/firestore';
import CarteEntreprisesStage from '@/components/CarteEntreprisesStage';

const ETAPES_PROGRESSION = [
  { key: 'a_rechercher', label: 'Stage à rechercher' },
  { key: 'candidatures_en_cours', label: 'Candidatures en cours' },
  { key: 'entreprise_trouvee', label: 'Entreprise trouvée' },
  { key: 'lettre_acceptation', label: "Lettre d'acceptation reçue" },
  { key: 'convention_preparation', label: 'Convention en préparation' },
  { key: 'convention_signee', label: 'Convention signée' },
  { key: 'stage_en_cours', label: 'Stage en cours' },
  { key: 'stage_termine', label: 'Stage terminé' },
  { key: 'rapport_depose', label: 'Rapport déposé' },
];

const ETAPES_TROUVE = [
  'entreprise_trouvee', 'lettre_acceptation', 'convention_preparation',
  'convention_signee', 'stage_en_cours', 'stage_termine', 'rapport_depose',
];

const STATUTS_CANDIDATURE = [
  { value: 'a_contacter', label: 'À contacter', color: 'text-[#8b949e] bg-[#8b949e]/10 border-[#8b949e]/30' },
  { value: 'preparee', label: 'Candidature préparée', color: 'text-[#9d95e8] bg-[#9d95e8]/10 border-[#9d95e8]/30' },
  { value: 'envoyee', label: 'Candidature envoyée', color: 'text-[#00b4d8] bg-[#00b4d8]/10 border-[#00b4d8]/30' },
  { value: 'relance', label: 'Relance à effectuer', color: 'text-[#e07b39] bg-[#e07b39]/10 border-[#e07b39]/30' },
  { value: 'entretien', label: 'Entretien prévu', color: 'text-[#e07b39] bg-[#e07b39]/10 border-[#e07b39]/30' },
  { value: 'acceptee', label: 'Acceptée', color: 'text-green-400 bg-green-500/10 border-green-500/30' },
  { value: 'refusee', label: 'Refusée', color: 'text-red-400 bg-red-500/10 border-red-500/30' },
  { value: 'sans_reponse', label: 'Sans réponse', color: 'text-[#8b949e] bg-[#8b949e]/10 border-[#8b949e]/30' },
];

const CANDIDATURE_INITIAL = {
  entrepriseNom: '', poste: '', contact: '', dateEnvoi: '', dateRelance: '',
  statut: 'a_contacter', notes: '',
};

const SUIVI_INITIAL = {
  entrepriseId: '', entrepriseNom: '', ville: '', tuteur: '',
  etapeActuelle: 'a_rechercher', conventionSignee: false,
  dateDebut: '', dateFin: '', rapportDepose: false,
};

const ECHEANCE_INITIAL = { titre: '', date: '', promotion: '' };
const DOCUMENT_INITIAL = { titre: '', description: '', categorie: 'autre', url: '', ordre: 0 };

const CATEGORIES_DOCUMENTS = [
  { value: 'cv', label: 'CV', icon: '👤', badgeColor: 'bg-[#9d95e8]/10 text-[#9d95e8] border-[#9d95e8]/30' },
  { value: 'lettre_motivation', label: 'Lettre de motivation', icon: '✉️', badgeColor: 'bg-[#00b4d8]/10 text-[#00b4d8] border-[#00b4d8]/30' },
  { value: 'lettre_acceptation', label: "Lettre d'acceptation", icon: '📄', badgeColor: 'bg-[#e07b39]/10 text-[#e07b39] border-[#e07b39]/30' },
  { value: 'convention', label: 'Convention', icon: '📋', badgeColor: 'bg-green-500/10 text-green-400 border-green-500/30' },
  { value: 'guide_rapport', label: 'Guide du rapport', icon: '📘', badgeColor: 'bg-[#9d95e8]/10 text-[#9d95e8] border-[#9d95e8]/30' },
  { value: 'grille_evaluation', label: 'Grille évaluation tuteur', icon: '📊', badgeColor: 'bg-green-500/10 text-green-400 border-green-500/30' },
  { value: 'grille_u52', label: 'Grille U52', icon: '🎓', badgeColor: 'bg-[#00b4d8]/10 text-[#00b4d8] border-[#00b4d8]/30' },
  { value: 'exemple_rapport', label: 'Exemple de rapport', icon: '📝', badgeColor: 'bg-[#e07b39]/10 text-[#e07b39] border-[#e07b39]/30' },
  { value: 'exemple_diaporama', label: 'Exemple de diaporama', icon: '🖥️', badgeColor: 'bg-[#9d95e8]/10 text-[#9d95e8] border-[#9d95e8]/30' },
  { value: 'anglais', label: 'Document en anglais', icon: '🇬🇧', badgeColor: 'bg-[#00b4d8]/10 text-[#00b4d8] border-[#00b4d8]/30' },
  { value: 'autre', label: 'Autre', icon: '📁', badgeColor: 'bg-[#8b949e]/10 text-[#8b949e] border-[#8b949e]/30' },
];

function categorieInfo(value) {
  return CATEGORIES_DOCUMENTS.find((c) => c.value === value) || CATEGORIES_DOCUMENTS[CATEGORIES_DOCUMENTS.length - 1];
}

function formatDate(dateStr) {
  if (!dateStr) return '—';
  try {
    return new Date(dateStr).toLocaleDateString('fr-FR', { day: '2-digit', month: 'short', year: 'numeric' });
  } catch {
    return dateStr;
  }
}

function statutInfo(value) {
  return STATUTS_CANDIDATURE.find((s) => s.value === value) || STATUTS_CANDIDATURE[0];
}

function etapeLabelFor(key) {
  return ETAPES_PROGRESSION.find((e) => e.key === key)?.label || ETAPES_PROGRESSION[0].label;
}

export default function DashboardStagesPage() {
  const { user, userData, loading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!loading && !user) router.push('/login');
  }, [user, loading, router]);

  if (loading || !userData) {
    return (
      <div className="min-h-screen bg-[#0d1117] flex items-center justify-center">
        <div className="w-8 h-8 border-2 border-[#00b4d8] border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (userData.role === 'PROF' || userData.role === 'ADMIN') {
    return <VueProfesseur userData={userData} />;
  }

  return <VueEtudiant user={user} userData={userData} />;
}

/* ═══════════════════════════════════════════════════════
   VUE ÉTUDIANT
   ═══════════════════════════════════════════════════════ */
function VueEtudiant({ user, userData }) {
  const prenom = userData?.prenom || '';
  const promotionLabel = userData?.promotion === '1ere' ? '1ère année' : userData?.promotion === '2eme' ? '2ème année' : null;

  const [suivi, setSuivi] = useState(null);
  const [chargementSuivi, setChargementSuivi] = useState(true);

  const [candidatures, setCandidatures] = useState([]);
  const [chargementCandidatures, setChargementCandidatures] = useState(true);

  const [documents, setDocuments] = useState([]);
  const [echeances, setEcheances] = useState([]);

  useEffect(() => {
    if (!user) return;
    const q = query(collection(db, 'stagesEtudiants'), where('etudiantId', '==', user.uid));
    const unsub = onSnapshot(q, (snap) => {
      setSuivi(snap.empty ? null : { id: snap.docs[0].id, ...snap.docs[0].data() });
      setChargementSuivi(false);
    }, () => setChargementSuivi(false));
    return () => unsub();
  }, [user]);

  useEffect(() => {
    if (!user) return;
    // Pas de orderBy ici : combiné à where('etudiantId', ...) ça exigerait un index composite Firestore.
    // Tri fait côté client juste en dessous — plus simple, aucun index à créer/maintenir.
    const q = query(collection(db, 'stageCandidatures'), where('etudiantId', '==', user.uid));
    const unsub = onSnapshot(q, (snap) => {
      const liste = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
      liste.sort((a, b) => (b.dateEnvoi || '').localeCompare(a.dateEnvoi || ''));
      setCandidatures(liste);
      setChargementCandidatures(false);
    }, (err) => {
      console.error(err);
      setChargementCandidatures(false);
    });
    return () => unsub();
  }, [user]);

  useEffect(() => {
    const q = query(collection(db, 'stageDocuments'), orderBy('createdAt', 'desc'));
    const unsub = onSnapshot(q, (snap) => {
      const liste = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
      liste.sort((a, b) => (a.ordre || 0) - (b.ordre || 0) || (a.titre || '').localeCompare(b.titre || ''));
      setDocuments(liste);
    }, () => {});
    return () => unsub();
  }, []);

  useEffect(() => {
    const q = query(collection(db, 'stageEcheances'), orderBy('date', 'asc'));
    const unsub = onSnapshot(q, (snap) => {
      const toutes = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
      const filtrees = userData?.promotion
        ? toutes.filter((e) => !e.promotion || e.promotion === userData.promotion)
        : toutes;
      setEcheances(filtrees);
    }, () => {});
    return () => unsub();
  }, [userData?.promotion]);

  const etapeActuelleKey = suivi?.etapeActuelle || 'a_rechercher';
  const etapeIndex = Math.max(0, ETAPES_PROGRESSION.findIndex((e) => e.key === etapeActuelleKey));
  const etapeLabel = ETAPES_PROGRESSION[etapeIndex]?.label || ETAPES_PROGRESSION[0].label;

  return (
    <div className="min-h-screen bg-[#0d1117] text-[#e6edf3]">
      <div className="max-w-6xl mx-auto px-4 md:px-10 py-8 md:py-12">

        <div className="mb-8">
          <h1 className="text-xl md:text-2xl font-medium mb-1">
            Bonjour, <span className="text-[#00b4d8]">{prenom}</span> 👋
          </h1>
          <p className="text-[#8b949e] text-sm">
            Retrouvez ici tous les outils nécessaires pour trouver et suivre votre stage
            {promotionLabel ? ` — ${promotionLabel}` : ''}.
          </p>
        </div>

        <section className="bg-[#161b22] border border-[#21262d] rounded-xl p-5 md:p-6 mb-8">
          <div className="flex items-center justify-between flex-wrap gap-2 mb-6">
            <h2 className="text-sm font-semibold text-[#e6edf3]">Mon stage</h2>
            {!chargementSuivi && (
              <span className="text-xs bg-[#00b4d8]/10 text-[#00b4d8] border border-[#00b4d8]/30 px-2.5 py-1 rounded">
                {etapeLabel}
              </span>
            )}
          </div>

          {chargementSuivi ? (
            <p className="text-xs text-[#8b949e]">Chargement...</p>
          ) : (
            <>
              <div className="flex flex-col gap-2 mb-6">
                {ETAPES_PROGRESSION.map((e, i) => {
                  const fait = i < etapeIndex;
                  const actuel = i === etapeIndex;
                  return (
                    <div key={e.key} className="flex items-center gap-3">
                      <div
                        className={`w-5 h-5 rounded-full flex-shrink-0 flex items-center justify-center text-[10px] font-bold border
                          ${fait ? 'bg-[#00b4d8] border-[#00b4d8] text-[#0d1117]' : actuel ? 'border-[#00b4d8] text-[#00b4d8]' : 'border-[#21262d] text-[#8b949e]'}`}
                      >
                        {fait ? '✓' : i + 1}
                      </div>
                      <span className={`text-xs ${actuel ? 'text-[#e6edf3] font-medium' : fait ? 'text-[#8b949e]' : 'text-[#8b949e]/60'}`}>
                        {e.label}
                      </span>
                    </div>
                  );
                })}
              </div>

              {suivi ? (
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-4 border-t border-[#21262d]">
                  <InfoMini label="Entreprise" value={suivi.entrepriseNom || '—'} />
                  <InfoMini label="Ville" value={suivi.ville || '—'} />
                  <InfoMini label="Tuteur" value={suivi.tuteur || '—'} />
                  <InfoMini label="Convention" value={suivi.conventionSignee ? 'Signée' : 'En attente'} />
                </div>
              ) : (
                <p className="text-xs text-[#8b949e] pt-4 border-t border-[#21262d]">
                  Aucune information de suivi enregistrée pour le moment. Votre professeur mettra à jour cette
                  progression une fois votre entreprise trouvée.
                </p>
              )}
            </>
          )}
        </section>

        <div className="-mx-4 md:-mx-10 mb-8">
          <CarteEntreprisesStage />
        </div>

        <SectionCandidatures
          uid={user.uid}
          userData={userData}
          candidatures={candidatures}
          chargement={chargementCandidatures}
        />

        <section className="bg-[#161b22] border border-[#21262d] rounded-xl p-5 md:p-6 mb-8">
          <h2 className="text-sm font-semibold text-[#e6edf3] mb-1">Documents à télécharger</h2>
          <p className="text-xs text-[#8b949e] mb-5">
            Tous les documents nécessaires pour préparer et valider votre stage.
          </p>
          {documents.length === 0 ? (
            <p className="text-xs text-[#8b949e]">
              Aucun document n'a encore été ajouté par vos professeurs. Revenez plus tard.
            </p>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {documents.map((d) => {
                const cat = categorieInfo(d.categorie);
                return (
                  <div key={d.id} className="bg-[#0d1117] border border-[#21262d] rounded-xl p-4 hover:border-[#00b4d8]/40 transition-colors">
                    <div className="flex items-start justify-between gap-4">
                      <div className="flex items-start gap-3 min-w-0">
                        <div className="text-2xl flex-shrink-0">{cat.icon}</div>
                        <div className="min-w-0">
                          <div className="flex items-center gap-2 mb-1 flex-wrap">
                            <h3 className="text-sm font-semibold text-[#e6edf3]">{d.titre}</h3>
                            <span className={`text-[10px] px-2 py-0.5 rounded border ${cat.badgeColor}`}>{cat.label}</span>
                          </div>
                          {d.description && (
                            <p className="text-xs text-[#8b949e] leading-relaxed">{d.description}</p>
                          )}
                        </div>
                      </div>
                      <a
                        href={d.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex-shrink-0 bg-[#161b22] border border-[#21262d] text-[#8b949e] hover:text-[#e6edf3] hover:border-[#8b949e] text-xs px-3 py-2 rounded-lg transition-colors"
                      >
                        Télécharger
                      </a>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        <section className="bg-[#161b22] border border-[#21262d] rounded-xl p-5 md:p-6">
          <h2 className="text-sm font-semibold text-[#e6edf3] mb-4">Calendrier</h2>
          {echeances.length === 0 ? (
            <p className="text-xs text-[#8b949e]">Aucune échéance publiée pour le moment.</p>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {echeances.map((e) => (
                <div key={e.id} className="flex items-center gap-4 bg-[#0d1117] border border-[#21262d] rounded-lg px-4 py-3">
                  <span className="text-xs font-mono text-[#00b4d8] whitespace-nowrap">{formatDate(e.date)}</span>
                  <span className="text-xs text-[#e6edf3]">{e.titre}</span>
                </div>
              ))}
            </div>
          )}
        </section>

      </div>
    </div>
  );
}

function InfoMini({ label, value }) {
  return (
    <div>
      <p className="text-[10px] text-[#8b949e] uppercase tracking-wide mb-1">{label}</p>
      <p className="text-xs text-[#e6edf3] truncate">{value}</p>
    </div>
  );
}

/* ═══════════════════════════════════════════════════════
   SECTION CANDIDATURES (étudiant)
   ═══════════════════════════════════════════════════════ */
function SectionCandidatures({ uid, userData, candidatures, chargement }) {
  const [modalOuvert, setModalOuvert] = useState(false);
  const [enEdition, setEnEdition] = useState(null);
  const [form, setForm] = useState(CANDIDATURE_INITIAL);
  const [envoi, setEnvoi] = useState(false);
  const [confirmSuppressionId, setConfirmSuppressionId] = useState(null);

  const updateForm = (key, val) => setForm((prev) => ({ ...prev, [key]: val }));

  const ouvrirAjout = () => {
    setEnEdition(null);
    setForm(CANDIDATURE_INITIAL);
    setModalOuvert(true);
  };

  const ouvrirEdition = (c) => {
    setEnEdition(c);
    setForm({
      entrepriseNom: c.entrepriseNom || '',
      poste: c.poste || '',
      contact: c.contact || '',
      dateEnvoi: c.dateEnvoi || '',
      dateRelance: c.dateRelance || '',
      statut: c.statut || 'a_contacter',
      notes: c.notes || '',
    });
    setModalOuvert(true);
  };

  const fermerModal = () => {
    setModalOuvert(false);
    setEnEdition(null);
    setForm(CANDIDATURE_INITIAL);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.entrepriseNom.trim()) return;
    setEnvoi(true);
    try {
      const payload = {
        entrepriseNom: form.entrepriseNom.trim(),
        poste: form.poste.trim(),
        contact: form.contact.trim(),
        dateEnvoi: form.dateEnvoi || null,
        dateRelance: form.dateRelance || null,
        statut: form.statut,
        notes: form.notes.trim(),
      };
      if (enEdition) {
        await updateDoc(doc(db, 'stageCandidatures', enEdition.id), {
          ...payload,
          updatedAt: serverTimestamp(),
        });
      } else {
        await addDoc(collection(db, 'stageCandidatures'), {
          ...payload,
          etudiantId: uid,
          etudiantNom: `${userData?.prenom || ''} ${userData?.nom || ''}`.trim(),
          createdAt: serverTimestamp(),
        });
      }
      fermerModal();
    } catch (err) {
      console.error(err);
    } finally {
      setEnvoi(false);
    }
  };

  const handleSupprimer = async (id) => {
    try {
      await deleteDoc(doc(db, 'stageCandidatures', id));
      setConfirmSuppressionId(null);
    } catch (err) {
      console.error(err);
    }
  };

  const marquerRelancee = async (c) => {
    try {
      await updateDoc(doc(db, 'stageCandidatures', c.id), {
        statut: 'envoyee',
        dateRelance: null,
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <section className="bg-[#161b22] border border-[#21262d] rounded-xl p-5 md:p-6 mb-8">
      <div className="flex items-center justify-between flex-wrap gap-3 mb-5">
        <h2 className="text-sm font-semibold text-[#e6edf3]">Mes candidatures</h2>
        <button
          onClick={ouvrirAjout}
          className="bg-[#00b4d8] text-[#0d1117] font-semibold text-xs px-4 py-2 rounded-lg hover:bg-[#0099bb] transition-colors"
        >
          + Ajouter une candidature
        </button>
      </div>

      {chargement ? (
        <p className="text-xs text-[#8b949e]">Chargement...</p>
      ) : candidatures.length === 0 ? (
        <p className="text-xs text-[#8b949e]">
          Aucune candidature enregistrée. Ajoutez votre première candidature pour commencer votre suivi.
        </p>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {candidatures.map((c) => {
            const info = statutInfo(c.statut);
            return (
              <div key={c.id} className="bg-[#0d1117] border border-[#21262d] rounded-lg p-4">
                <div className="flex items-start justify-between gap-3 mb-2">
                  <h3 className="text-sm font-medium text-[#e6edf3]">{c.entrepriseNom}</h3>
                  <span className={`text-[10px] px-2 py-0.5 rounded border whitespace-nowrap ${info.color}`}>
                    {info.label}
                  </span>
                </div>
                {c.poste && <p className="text-xs text-[#8b949e] mb-1">{c.poste}</p>}
                <div className="flex flex-wrap gap-x-4 gap-y-1 text-[10px] text-[#8b949e] mb-2">
                  <span>Envoyée : {formatDate(c.dateEnvoi)}</span>
                  {c.dateRelance && <span>Relance : {formatDate(c.dateRelance)}</span>}
                  {c.contact && <span>Contact : {c.contact}</span>}
                </div>
                {c.notes && <p className="text-xs text-[#8b949e] italic mb-3">{c.notes}</p>}

                <div className="flex items-center gap-2 flex-wrap pt-2 border-t border-[#21262d]">
                  {c.statut === 'relance' && (
                    <button
                      onClick={() => marquerRelancee(c)}
                      className="text-[10px] bg-[#e07b39]/10 text-[#e07b39] border border-[#e07b39]/30 px-2.5 py-1 rounded-md hover:bg-[#e07b39]/20 transition-colors"
                    >
                      Marquer comme relancée
                    </button>
                  )}
                  <button
                    onClick={() => ouvrirEdition(c)}
                    className="text-[10px] bg-[#161b22] border border-[#21262d] text-[#8b949e] hover:text-[#00b4d8] hover:border-[#00b4d8]/40 px-2.5 py-1 rounded-md transition-colors"
                  >
                    Modifier
                  </button>
                  {confirmSuppressionId === c.id ? (
                    <>
                      <span className="text-[10px] text-red-400">Confirmer ?</span>
                      <button
                        onClick={() => handleSupprimer(c.id)}
                        className="text-[10px] bg-red-500/10 text-red-400 border border-red-500/30 px-2.5 py-1 rounded-md hover:bg-red-500/20 transition-colors"
                      >
                        Oui
                      </button>
                      <button
                        onClick={() => setConfirmSuppressionId(null)}
                        className="text-[10px] border border-[#21262d] text-[#8b949e] px-2.5 py-1 rounded-md hover:border-[#8b949e] transition-colors"
                      >
                        Non
                      </button>
                    </>
                  ) : (
                    <button
                      onClick={() => setConfirmSuppressionId(c.id)}
                      className="text-[10px] bg-[#161b22] border border-[#21262d] text-[#8b949e] hover:text-red-400 hover:border-red-500/40 px-2.5 py-1 rounded-md transition-colors"
                    >
                      Supprimer
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {modalOuvert && (
        <div className="fixed inset-0 z-[1000] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <div className="bg-[#161b22] border border-[#21262d] rounded-2xl w-full max-w-lg max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between px-6 py-4 border-b border-[#21262d] sticky top-0 bg-[#161b22] z-10">
              <h3 className="text-base font-semibold text-[#e6edf3]">
                {enEdition ? 'Modifier la candidature' : 'Ajouter une candidature'}
              </h3>
              <button onClick={fermerModal} className="text-[#8b949e] hover:text-[#e6edf3] text-xl leading-none">×</button>
            </div>

            <form onSubmit={handleSubmit} className="p-6 flex flex-col gap-4">
              <div>
                <label className="text-xs text-[#8b949e] block mb-1.5">Entreprise *</label>
                <input
                  required
                  value={form.entrepriseNom}
                  onChange={(e) => updateForm('entrepriseNom', e.target.value)}
                  className="w-full bg-[#0d1117] border border-[#21262d] rounded-lg px-3 py-2 text-sm text-[#e6edf3] focus:outline-none focus:border-[#00b4d8]"
                />
              </div>

              <div>
                <label className="text-xs text-[#8b949e] block mb-1.5">Poste / type de stage</label>
                <input
                  value={form.poste}
                  onChange={(e) => updateForm('poste', e.target.value)}
                  className="w-full bg-[#0d1117] border border-[#21262d] rounded-lg px-3 py-2 text-sm text-[#e6edf3] focus:outline-none focus:border-[#00b4d8]"
                />
              </div>

              <div>
                <label className="text-xs text-[#8b949e] block mb-1.5">Contact utilisé</label>
                <input
                  value={form.contact}
                  onChange={(e) => updateForm('contact', e.target.value)}
                  className="w-full bg-[#0d1117] border border-[#21262d] rounded-lg px-3 py-2 text-sm text-[#e6edf3] focus:outline-none focus:border-[#00b4d8]"
                  placeholder="Email ou téléphone"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs text-[#8b949e] block mb-1.5">Date d'envoi</label>
                  <input
                    type="date"
                    value={form.dateEnvoi}
                    onChange={(e) => updateForm('dateEnvoi', e.target.value)}
                    className="w-full bg-[#0d1117] border border-[#21262d] rounded-lg px-3 py-2 text-sm text-[#e6edf3] focus:outline-none focus:border-[#00b4d8]"
                  />
                </div>
                <div>
                  <label className="text-xs text-[#8b949e] block mb-1.5">Date de relance</label>
                  <input
                    type="date"
                    value={form.dateRelance}
                    onChange={(e) => updateForm('dateRelance', e.target.value)}
                    className="w-full bg-[#0d1117] border border-[#21262d] rounded-lg px-3 py-2 text-sm text-[#e6edf3] focus:outline-none focus:border-[#00b4d8]"
                  />
                </div>
              </div>

              <div>
                <label className="text-xs text-[#8b949e] block mb-1.5">Statut</label>
                <select
                  value={form.statut}
                  onChange={(e) => updateForm('statut', e.target.value)}
                  className="w-full bg-[#0d1117] border border-[#21262d] rounded-lg px-3 py-2 text-sm text-[#e6edf3] focus:outline-none focus:border-[#00b4d8]"
                >
                  {STATUTS_CANDIDATURE.map((s) => (
                    <option key={s.value} value={s.value}>{s.label}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="text-xs text-[#8b949e] block mb-1.5">Notes personnelles</label>
                <textarea
                  value={form.notes}
                  onChange={(e) => updateForm('notes', e.target.value)}
                  rows={3}
                  className="w-full bg-[#0d1117] border border-[#21262d] rounded-lg px-3 py-2 text-sm text-[#e6edf3] focus:outline-none focus:border-[#00b4d8] resize-none"
                />
              </div>

              <div className="flex gap-3 pt-2">
                <button
                  type="button"
                  onClick={fermerModal}
                  className="flex-1 border border-[#21262d] text-[#8b949e] text-sm py-2.5 rounded-lg hover:border-[#8b949e] transition-colors"
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  disabled={envoi}
                  className="flex-1 bg-[#00b4d8] text-[#0d1117] font-semibold text-sm py-2.5 rounded-lg hover:bg-[#0099bb] transition-colors disabled:opacity-50"
                >
                  {envoi ? 'Enregistrement...' : enEdition ? 'Mettre à jour' : 'Enregistrer'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </section>
  );
}

/* ═══════════════════════════════════════════════════════
   VUE PROFESSEUR / ADMIN
   ═══════════════════════════════════════════════════════ */
function VueProfesseur({ userData }) {
  const [etudiants, setEtudiants] = useState([]);
  const [suivis, setSuivis] = useState([]);
  const [entreprises, setEntreprises] = useState([]);
  const [propositions, setPropositions] = useState([]);
  const [echeances, setEcheances] = useState([]);
  const [documents, setDocuments] = useState([]);
  const [chargement, setChargement] = useState(true);

  useEffect(() => {
    const unsub = onSnapshot(
      query(collection(db, 'users'), where('role', '==', 'ETUDIANT')),
      (snap) => setEtudiants(snap.docs.map((d) => ({ id: d.id, ...d.data() }))),
      (err) => console.error(err)
    );
    return () => unsub();
  }, []);

  useEffect(() => {
    const unsub = onSnapshot(
      collection(db, 'stagesEtudiants'),
      (snap) => {
        setSuivis(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
        setChargement(false);
      },
      (err) => { console.error(err); setChargement(false); }
    );
    return () => unsub();
  }, []);

  useEffect(() => {
    const unsub = onSnapshot(collection(db, 'entreprisesStage'), (snap) => {
      setEntreprises(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
    }, (err) => console.error(err));
    return () => unsub();
  }, []);

  useEffect(() => {
    const unsub = onSnapshot(
      query(collection(db, 'stagePropositions'), where('statut', '==', 'en_attente')),
      (snap) => setPropositions(snap.docs.map((d) => ({ id: d.id, ...d.data() }))),
      (err) => console.error(err)
    );
    return () => unsub();
  }, []);

  useEffect(() => {
    const unsub = onSnapshot(
      query(collection(db, 'stageEcheances'), orderBy('date', 'asc')),
      (snap) => setEcheances(snap.docs.map((d) => ({ id: d.id, ...d.data() }))),
      (err) => console.error(err)
    );
    return () => unsub();
  }, []);

  useEffect(() => {
    const unsub = onSnapshot(
      query(collection(db, 'stageDocuments'), orderBy('createdAt', 'desc')),
      (snap) => setDocuments(snap.docs.map((d) => ({ id: d.id, ...d.data() }))),
      (err) => console.error(err)
    );
    return () => unsub();
  }, []);

  const suivisMap = useMemo(() => {
    const map = {};
    suivis.forEach((s) => { map[s.etudiantId] = s; });
    return map;
  }, [suivis]);

  const etudiantsAvecSuivi = useMemo(
    () => etudiants
      .map((e) => ({ ...e, suivi: suivisMap[e.id] || null }))
      .sort((a, b) => (a.nom || '').localeCompare(b.nom || '')),
    [etudiants, suivisMap]
  );

  const stats = useMemo(() => {
    const total = etudiants.length;
    const ontTrouve = etudiantsAvecSuivi.filter((e) => e.suivi && ETAPES_TROUVE.includes(e.suivi.etapeActuelle)).length;
    const conventionsSignees = etudiantsAvecSuivi.filter((e) => e.suivi?.conventionSignee).length;
    const conventionsEnAttente = ontTrouve - conventionsSignees;
    const rapportsDeposes = etudiantsAvecSuivi.filter((e) => e.suivi?.rapportDepose).length;
    return {
      total,
      ontTrouve,
      enRecherche: total - ontTrouve,
      conventionsSignees,
      conventionsEnAttente: Math.max(0, conventionsEnAttente),
      nombreEntreprises: entreprises.length,
      propositionsAValider: propositions.length,
      rapportsDeposes,
    };
  }, [etudiants, etudiantsAvecSuivi, entreprises, propositions]);

  return (
    <div className="min-h-screen bg-[#0d1117] text-[#e6edf3]">
      <div className="max-w-6xl mx-auto px-4 md:px-10 py-8 md:py-12">

        <div className="mb-8">
          <h1 className="text-xl md:text-2xl font-medium mb-1">Suivi des stages</h1>
          <p className="text-[#8b949e] text-sm">Tableau de bord de gestion des stages BTS CPI.</p>
        </div>

        {/* ── STATS ── */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-8">
          <StatCard label="Étudiants" value={stats.total} />
          <StatCard label="Stage trouvé" value={stats.ontTrouve} color="text-green-400" />
          <StatCard label="En recherche" value={stats.enRecherche} color="text-[#e07b39]" />
          <StatCard label="Conventions signées" value={stats.conventionsSignees} color="text-[#00b4d8]" />
          <StatCard label="Conventions en attente" value={stats.conventionsEnAttente} color="text-[#e07b39]" />
          <StatCard label="Entreprises référencées" value={stats.nombreEntreprises} />
          <StatCard label="Propositions à valider" value={stats.propositionsAValider} color={stats.propositionsAValider > 0 ? 'text-[#9d95e8]' : undefined} />
          <StatCard label="Rapports déposés" value={stats.rapportsDeposes} />
        </div>

        {/* ── PROPOSITIONS À VALIDER ── */}
        {propositions.length > 0 && (
          <SectionPropositions propositions={propositions} userData={userData} />
        )}

        {/* ── SUIVI DES ÉTUDIANTS ── */}
        <SectionSuiviEtudiants
          etudiants={etudiantsAvecSuivi}
          entreprises={entreprises}
          chargement={chargement}
        />

        {/* ── ÉCHÉANCES ── */}
        <SectionEcheances echeances={echeances} />

        {/* ── DOCUMENTS ── */}
        <SectionDocumentsProf documents={documents} />

        {/* ── CARTE / GESTION DES ENTREPRISES ── */}
        <div className="-mx-4 md:-mx-10">
          <CarteEntreprisesStage />
        </div>

      </div>
    </div>
  );
}

function StatCard({ label, value, color }) {
  return (
    <div className="bg-[#1a1f27] border border-[#21262d] rounded-xl p-4">
      <p className={`text-2xl font-bold ${color || 'text-[#e6edf3]'}`}>{value}</p>
      <p className="text-[10px] text-[#8b949e] uppercase tracking-wide mt-1">{label}</p>
    </div>
  );
}

/* ═══════════════════════════════════════════════════════
   PROPOSITIONS D'ENTREPRISES — validation prof
   ═══════════════════════════════════════════════════════ */
function SectionPropositions({ propositions, userData }) {
  const [enCoursId, setEnCoursId] = useState(null);
  const [erreurs, setErreurs] = useState({});

  const valider = async (p) => {
    setEnCoursId(p.id);
    setErreurs((prev) => ({ ...prev, [p.id]: '' }));
    try {
      const res = await fetch(`/api/geocode?adresse=${encodeURIComponent(p.adresse)}`);
      const data = await res.json();
      if (!data?.lat || !data?.lng) {
        setErreurs((prev) => ({ ...prev, [p.id]: "Adresse introuvable — modifiez-la avant de valider (via l'ajout manuel)." }));
        return;
      }
      await addDoc(collection(db, 'entreprisesStage'), {
        nom: p.nom,
        adresse: p.adresse,
        secteur: p.secteur || 'Industrie',
        contact: p.contact || '',
        telephone: p.telephone || '',
        email: p.email || '',
        siteWeb: p.siteWeb || '',
        tuteur: '',
        commentaires: `Proposée par ${p.proposeParNom || 'un étudiant'}`,
        lat: data.lat,
        lng: data.lng,
        profId: userData?.uid || null,
        profNom: `${userData?.prenom || ''} ${userData?.nom || ''}`.trim(),
        createdAt: serverTimestamp(),
      });
      await updateDoc(doc(db, 'stagePropositions', p.id), { statut: 'validee', updatedAt: serverTimestamp() });
    } catch (err) {
      console.error(err);
      setErreurs((prev) => ({ ...prev, [p.id]: "Erreur lors de la validation." }));
    } finally {
      setEnCoursId(null);
    }
  };

  const refuser = async (p) => {
    setEnCoursId(p.id);
    try {
      await updateDoc(doc(db, 'stagePropositions', p.id), { statut: 'refusee', updatedAt: serverTimestamp() });
    } catch (err) {
      console.error(err);
    } finally {
      setEnCoursId(null);
    }
  };

  return (
    <section className="bg-[#161b22] border border-[#9d95e8]/30 rounded-xl p-5 md:p-6 mb-8">
      <h2 className="text-sm font-semibold text-[#e6edf3] mb-4">
        Propositions d'entreprises à valider
        <span className="ml-2 text-xs bg-[#9d95e8]/10 text-[#9d95e8] border border-[#9d95e8]/30 px-2 py-0.5 rounded">
          {propositions.length}
        </span>
      </h2>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        {propositions.map((p) => (
          <div key={p.id} className="bg-[#0d1117] border border-[#21262d] rounded-lg p-4">
            <h3 className="text-sm font-medium text-[#e6edf3] mb-1">{p.nom}</h3>
            <p className="text-xs text-[#8b949e] mb-1">{p.adresse}</p>
            <p className="text-xs text-[#8b949e] mb-2">{p.secteur}</p>
            <p className="text-[10px] text-[#8b949e] mb-3">Proposée par {p.proposeParNom || '—'}</p>
            {erreurs[p.id] && <p className="text-[10px] text-red-400 mb-2">{erreurs[p.id]}</p>}
            <div className="flex gap-2">
              <button
                onClick={() => valider(p)}
                disabled={enCoursId === p.id}
                className="flex-1 text-xs bg-green-500/10 text-green-400 border border-green-500/30 px-3 py-1.5 rounded-md hover:bg-green-500/20 transition-colors disabled:opacity-50"
              >
                {enCoursId === p.id ? '...' : 'Valider'}
              </button>
              <button
                onClick={() => refuser(p)}
                disabled={enCoursId === p.id}
                className="flex-1 text-xs bg-red-500/10 text-red-400 border border-red-500/30 px-3 py-1.5 rounded-md hover:bg-red-500/20 transition-colors disabled:opacity-50"
              >
                Refuser
              </button>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

/* ═══════════════════════════════════════════════════════
   SUIVI DES ÉTUDIANTS
   ═══════════════════════════════════════════════════════ */
function SectionSuiviEtudiants({ etudiants, entreprises, chargement }) {
  const [rechercheTexte, setRechercheTexte] = useState('');
  const [promotionFiltre, setPromotionFiltre] = useState('Toutes');
  const [statutFiltre, setStatutFiltre] = useState('Tous');
  const [conventionFiltre, setConventionFiltre] = useState('Toutes');

  const [modalOuvert, setModalOuvert] = useState(false);
  const [etudiantEnEdition, setEtudiantEnEdition] = useState(null);
  const [form, setForm] = useState(SUIVI_INITIAL);
  const [envoi, setEnvoi] = useState(false);

  const updateForm = (key, val) => setForm((prev) => ({ ...prev, [key]: val }));

  const ouvrirEdition = (etudiant) => {
    setEtudiantEnEdition(etudiant);
    const s = etudiant.suivi;
    setForm({
      entrepriseId: s?.entrepriseId || '',
      entrepriseNom: s?.entrepriseNom || '',
      ville: s?.ville || '',
      tuteur: s?.tuteur || '',
      etapeActuelle: s?.etapeActuelle || 'a_rechercher',
      conventionSignee: s?.conventionSignee || false,
      dateDebut: s?.dateDebut || '',
      dateFin: s?.dateFin || '',
      rapportDepose: s?.rapportDepose || false,
    });
    setModalOuvert(true);
  };

  const fermerModal = () => {
    setModalOuvert(false);
    setEtudiantEnEdition(null);
    setForm(SUIVI_INITIAL);
  };

  const handleSelectEntreprise = (id) => {
    const ent = entreprises.find((e) => e.id === id);
    setForm((prev) => ({
      ...prev,
      entrepriseId: id,
      entrepriseNom: ent?.nom || prev.entrepriseNom,
      tuteur: ent?.tuteur || prev.tuteur,
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!etudiantEnEdition) return;
    setEnvoi(true);
    try {
      await setDoc(doc(db, 'stagesEtudiants', etudiantEnEdition.id), {
        etudiantId: etudiantEnEdition.id,
        etudiantNom: `${etudiantEnEdition.prenom || ''} ${etudiantEnEdition.nom || ''}`.trim(),
        promotion: etudiantEnEdition.promotion || null,
        entrepriseId: form.entrepriseId || null,
        entrepriseNom: form.entrepriseNom.trim(),
        ville: form.ville.trim(),
        tuteur: form.tuteur.trim(),
        etapeActuelle: form.etapeActuelle,
        conventionSignee: form.conventionSignee,
        dateDebut: form.dateDebut || null,
        dateFin: form.dateFin || null,
        rapportDepose: form.rapportDepose,
        updatedAt: serverTimestamp(),
      }, { merge: true });
      fermerModal();
    } catch (err) {
      console.error(err);
    } finally {
      setEnvoi(false);
    }
  };

  const etudiantsFiltres = useMemo(() => {
    const rechercheLower = rechercheTexte.trim().toLowerCase();
    return etudiants.filter((e) => {
      const matchPromotion = promotionFiltre === 'Toutes' || e.promotion === promotionFiltre;
      const matchStatut = statutFiltre === 'Tous' || (e.suivi?.etapeActuelle || 'a_rechercher') === statutFiltre;
      const matchConvention =
        conventionFiltre === 'Toutes' ||
        (conventionFiltre === 'Signée' && e.suivi?.conventionSignee) ||
        (conventionFiltre === 'En attente' && !e.suivi?.conventionSignee);
      const matchRecherche =
        !rechercheLower ||
        `${e.prenom} ${e.nom}`.toLowerCase().includes(rechercheLower) ||
        e.suivi?.entrepriseNom?.toLowerCase().includes(rechercheLower) ||
        e.suivi?.ville?.toLowerCase().includes(rechercheLower);
      return matchPromotion && matchStatut && matchConvention && matchRecherche;
    });
  }, [etudiants, rechercheTexte, promotionFiltre, statutFiltre, conventionFiltre]);

  return (
    <section className="bg-[#161b22] border border-[#21262d] rounded-xl p-5 md:p-6 mb-8">
      <h2 className="text-sm font-semibold text-[#e6edf3] mb-4">Suivi des étudiants</h2>

      <div className="flex flex-wrap gap-3 mb-4">
        <input
          value={rechercheTexte}
          onChange={(e) => setRechercheTexte(e.target.value)}
          placeholder="Rechercher un étudiant, une entreprise, une ville..."
          className="flex-1 min-w-[200px] bg-[#0d1117] border border-[#21262d] rounded-lg px-3 py-2 text-xs text-[#e6edf3] focus:outline-none focus:border-[#00b4d8]"
        />
        <select
          value={promotionFiltre}
          onChange={(e) => setPromotionFiltre(e.target.value)}
          className="bg-[#0d1117] border border-[#21262d] rounded-lg px-3 py-2 text-xs text-[#e6edf3] focus:outline-none focus:border-[#00b4d8]"
        >
          <option value="Toutes">Toutes promotions</option>
          <option value="1ere">1ère année</option>
          <option value="2eme">2ème année</option>
        </select>
        <select
          value={statutFiltre}
          onChange={(e) => setStatutFiltre(e.target.value)}
          className="bg-[#0d1117] border border-[#21262d] rounded-lg px-3 py-2 text-xs text-[#e6edf3] focus:outline-none focus:border-[#00b4d8]"
        >
          <option value="Tous">Tous statuts</option>
          {ETAPES_PROGRESSION.map((e) => (
            <option key={e.key} value={e.key}>{e.label}</option>
          ))}
        </select>
        <select
          value={conventionFiltre}
          onChange={(e) => setConventionFiltre(e.target.value)}
          className="bg-[#0d1117] border border-[#21262d] rounded-lg px-3 py-2 text-xs text-[#e6edf3] focus:outline-none focus:border-[#00b4d8]"
        >
          <option value="Toutes">Convention : toutes</option>
          <option value="Signée">Signée</option>
          <option value="En attente">En attente</option>
        </select>
      </div>

      {chargement ? (
        <p className="text-xs text-[#8b949e]">Chargement...</p>
      ) : (
        <div className="overflow-x-auto border border-[#21262d] rounded-xl">
          <table className="w-full text-sm min-w-[860px]">
            <thead>
              <tr className="bg-[#0d1117] text-[#8b949e] text-xs uppercase tracking-wide">
                <th className="text-left px-4 py-3 font-medium">Étudiant</th>
                <th className="text-left px-4 py-3 font-medium">Promotion</th>
                <th className="text-left px-4 py-3 font-medium">Entreprise</th>
                <th className="text-left px-4 py-3 font-medium">Ville</th>
                <th className="text-left px-4 py-3 font-medium">Statut</th>
                <th className="text-left px-4 py-3 font-medium">Convention</th>
                <th className="text-left px-4 py-3 font-medium">Rapport</th>
                <th className="text-right px-4 py-3 font-medium">Actions</th>
              </tr>
            </thead>
            <tbody>
              {etudiantsFiltres.length === 0 ? (
                <tr>
                  <td colSpan={8} className="text-center py-10 text-[#8b949e] text-sm">
                    Aucun étudiant ne correspond à ces filtres.
                  </td>
                </tr>
              ) : (
                etudiantsFiltres.map((e) => (
                  <tr key={e.id} className="border-t border-[#21262d] hover:bg-[#0d1117]/50 transition-colors">
                    <td className="px-4 py-3 text-[#e6edf3] font-medium whitespace-nowrap">{e.prenom} {e.nom}</td>
                    <td className="px-4 py-3 text-[#8b949e]">{e.promotion === '1ere' ? '1ère' : e.promotion === '2eme' ? '2ème' : '—'}</td>
                    <td className="px-4 py-3 text-[#8b949e]">{e.suivi?.entrepriseNom || '—'}</td>
                    <td className="px-4 py-3 text-[#8b949e]">{e.suivi?.ville || '—'}</td>
                    <td className="px-4 py-3 text-[#8b949e] whitespace-nowrap">{etapeLabelFor(e.suivi?.etapeActuelle)}</td>
                    <td className="px-4 py-3">
                      {e.suivi?.conventionSignee ? (
                        <span className="text-[10px] text-green-400 bg-green-500/10 border border-green-500/30 px-2 py-0.5 rounded">Signée</span>
                      ) : (
                        <span className="text-[10px] text-[#8b949e] bg-[#8b949e]/10 border border-[#8b949e]/30 px-2 py-0.5 rounded">En attente</span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-[#8b949e]">{e.suivi?.rapportDepose ? '✓' : '—'}</td>
                    <td className="px-4 py-3 text-right">
                      <button
                        onClick={() => ouvrirEdition(e)}
                        className="text-xs bg-[#0d1117] border border-[#21262d] text-[#8b949e] hover:text-[#00b4d8] hover:border-[#00b4d8]/40 px-2.5 py-1.5 rounded-md transition-colors"
                      >
                        Modifier
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}

      {modalOuvert && etudiantEnEdition && (
        <div className="fixed inset-0 z-[1000] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <div className="bg-[#161b22] border border-[#21262d] rounded-2xl w-full max-w-lg max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between px-6 py-4 border-b border-[#21262d] sticky top-0 bg-[#161b22] z-10">
              <h3 className="text-base font-semibold text-[#e6edf3]">
                Suivi de {etudiantEnEdition.prenom} {etudiantEnEdition.nom}
              </h3>
              <button onClick={fermerModal} className="text-[#8b949e] hover:text-[#e6edf3] text-xl leading-none">×</button>
            </div>

            <form onSubmit={handleSubmit} className="p-6 flex flex-col gap-4">
              <div>
                <label className="text-xs text-[#8b949e] block mb-1.5">Entreprise (base référencée)</label>
                <select
                  value={form.entrepriseId}
                  onChange={(e) => handleSelectEntreprise(e.target.value)}
                  className="w-full bg-[#0d1117] border border-[#21262d] rounded-lg px-3 py-2 text-sm text-[#e6edf3] focus:outline-none focus:border-[#00b4d8]"
                >
                  <option value="">— Aucune / saisie libre —</option>
                  {entreprises.map((ent) => (
                    <option key={ent.id} value={ent.id}>{ent.nom}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="text-xs text-[#8b949e] block mb-1.5">Nom entreprise</label>
                <input
                  value={form.entrepriseNom}
                  onChange={(e) => updateForm('entrepriseNom', e.target.value)}
                  className="w-full bg-[#0d1117] border border-[#21262d] rounded-lg px-3 py-2 text-sm text-[#e6edf3] focus:outline-none focus:border-[#00b4d8]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs text-[#8b949e] block mb-1.5">Ville</label>
                  <input
                    value={form.ville}
                    onChange={(e) => updateForm('ville', e.target.value)}
                    className="w-full bg-[#0d1117] border border-[#21262d] rounded-lg px-3 py-2 text-sm text-[#e6edf3] focus:outline-none focus:border-[#00b4d8]"
                  />
                </div>
                <div>
                  <label className="text-xs text-[#8b949e] block mb-1.5">Tuteur</label>
                  <input
                    value={form.tuteur}
                    onChange={(e) => updateForm('tuteur', e.target.value)}
                    className="w-full bg-[#0d1117] border border-[#21262d] rounded-lg px-3 py-2 text-sm text-[#e6edf3] focus:outline-none focus:border-[#00b4d8]"
                  />
                </div>
              </div>

              <div>
                <label className="text-xs text-[#8b949e] block mb-1.5">Étape actuelle</label>
                <select
                  value={form.etapeActuelle}
                  onChange={(e) => updateForm('etapeActuelle', e.target.value)}
                  className="w-full bg-[#0d1117] border border-[#21262d] rounded-lg px-3 py-2 text-sm text-[#e6edf3] focus:outline-none focus:border-[#00b4d8]"
                >
                  {ETAPES_PROGRESSION.map((e) => (
                    <option key={e.key} value={e.key}>{e.label}</option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs text-[#8b949e] block mb-1.5">Date début stage</label>
                  <input
                    type="date"
                    value={form.dateDebut}
                    onChange={(e) => updateForm('dateDebut', e.target.value)}
                    className="w-full bg-[#0d1117] border border-[#21262d] rounded-lg px-3 py-2 text-sm text-[#e6edf3] focus:outline-none focus:border-[#00b4d8]"
                  />
                </div>
                <div>
                  <label className="text-xs text-[#8b949e] block mb-1.5">Date fin stage</label>
                  <input
                    type="date"
                    value={form.dateFin}
                    onChange={(e) => updateForm('dateFin', e.target.value)}
                    className="w-full bg-[#0d1117] border border-[#21262d] rounded-lg px-3 py-2 text-sm text-[#e6edf3] focus:outline-none focus:border-[#00b4d8]"
                  />
                </div>
              </div>

              <div className="flex gap-6">
                <label className="flex items-center gap-2 text-xs text-[#8b949e]">
                  <input
                    type="checkbox"
                    checked={form.conventionSignee}
                    onChange={(e) => updateForm('conventionSignee', e.target.checked)}
                    className="accent-[#00b4d8]"
                  />
                  Convention signée
                </label>
                <label className="flex items-center gap-2 text-xs text-[#8b949e]">
                  <input
                    type="checkbox"
                    checked={form.rapportDepose}
                    onChange={(e) => updateForm('rapportDepose', e.target.checked)}
                    className="accent-[#00b4d8]"
                  />
                  Rapport déposé
                </label>
              </div>

              <div className="flex gap-3 pt-2">
                <button
                  type="button"
                  onClick={fermerModal}
                  className="flex-1 border border-[#21262d] text-[#8b949e] text-sm py-2.5 rounded-lg hover:border-[#8b949e] transition-colors"
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  disabled={envoi}
                  className="flex-1 bg-[#00b4d8] text-[#0d1117] font-semibold text-sm py-2.5 rounded-lg hover:bg-[#0099bb] transition-colors disabled:opacity-50"
                >
                  {envoi ? 'Enregistrement...' : 'Enregistrer'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </section>
  );
}

/* ═══════════════════════════════════════════════════════
   ÉCHÉANCES
   ═══════════════════════════════════════════════════════ */
function SectionEcheances({ echeances }) {
  const [modalOuvert, setModalOuvert] = useState(false);
  const [form, setForm] = useState(ECHEANCE_INITIAL);
  const [envoi, setEnvoi] = useState(false);
  const [confirmSuppressionId, setConfirmSuppressionId] = useState(null);

  const updateForm = (key, val) => setForm((prev) => ({ ...prev, [key]: val }));

  const ouvrirAjout = () => {
    setForm(ECHEANCE_INITIAL);
    setModalOuvert(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.titre.trim() || !form.date) return;
    setEnvoi(true);
    try {
      await addDoc(collection(db, 'stageEcheances'), {
        titre: form.titre.trim(),
        date: form.date,
        promotion: form.promotion || null,
        createdAt: serverTimestamp(),
      });
      setModalOuvert(false);
      setForm(ECHEANCE_INITIAL);
    } catch (err) {
      console.error(err);
    } finally {
      setEnvoi(false);
    }
  };

  const handleSupprimer = async (id) => {
    try {
      await deleteDoc(doc(db, 'stageEcheances', id));
      setConfirmSuppressionId(null);
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <section className="bg-[#161b22] border border-[#21262d] rounded-xl p-5 md:p-6 mb-8">
      <div className="flex items-center justify-between flex-wrap gap-3 mb-4">
        <h2 className="text-sm font-semibold text-[#e6edf3]">Échéances</h2>
        <button
          onClick={ouvrirAjout}
          className="bg-[#00b4d8] text-[#0d1117] font-semibold text-xs px-4 py-2 rounded-lg hover:bg-[#0099bb] transition-colors"
        >
          + Ajouter une échéance
        </button>
      </div>

      {echeances.length === 0 ? (
        <p className="text-xs text-[#8b949e]">Aucune échéance publiée pour le moment.</p>
      ) : (
        <div className="flex flex-col gap-2">
          {echeances.map((e) => (
            <div key={e.id} className="flex items-center justify-between gap-4 bg-[#0d1117] border border-[#21262d] rounded-lg px-4 py-3">
              <div className="flex items-center gap-4">
                <span className="text-xs font-mono text-[#00b4d8] whitespace-nowrap">{formatDate(e.date)}</span>
                <span className="text-xs text-[#e6edf3]">{e.titre}</span>
                {e.promotion && (
                  <span className="text-[10px] text-[#8b949e] bg-[#8b949e]/10 border border-[#8b949e]/30 px-2 py-0.5 rounded">
                    {e.promotion === '1ere' ? '1ère année' : '2ème année'}
                  </span>
                )}
              </div>
              {confirmSuppressionId === e.id ? (
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => handleSupprimer(e.id)}
                    className="text-[10px] bg-red-500/10 text-red-400 border border-red-500/30 px-2.5 py-1 rounded-md hover:bg-red-500/20 transition-colors"
                  >
                    Confirmer
                  </button>
                  <button
                    onClick={() => setConfirmSuppressionId(null)}
                    className="text-[10px] border border-[#21262d] text-[#8b949e] px-2.5 py-1 rounded-md hover:border-[#8b949e] transition-colors"
                  >
                    Annuler
                  </button>
                </div>
              ) : (
                <button
                  onClick={() => setConfirmSuppressionId(e.id)}
                  className="text-[10px] bg-[#161b22] border border-[#21262d] text-[#8b949e] hover:text-red-400 hover:border-red-500/40 px-2.5 py-1 rounded-md transition-colors"
                >
                  Supprimer
                </button>
              )}
            </div>
          ))}
        </div>
      )}

      {modalOuvert && (
        <div className="fixed inset-0 z-[1000] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <div className="bg-[#161b22] border border-[#21262d] rounded-2xl w-full max-w-md">
            <div className="flex items-center justify-between px-6 py-4 border-b border-[#21262d]">
              <h3 className="text-base font-semibold text-[#e6edf3]">Ajouter une échéance</h3>
              <button onClick={() => setModalOuvert(false)} className="text-[#8b949e] hover:text-[#e6edf3] text-xl leading-none">×</button>
            </div>
            <form onSubmit={handleSubmit} className="p-6 flex flex-col gap-4">
              <div>
                <label className="text-xs text-[#8b949e] block mb-1.5">Titre *</label>
                <input
                  required
                  value={form.titre}
                  onChange={(e) => updateForm('titre', e.target.value)}
                  className="w-full bg-[#0d1117] border border-[#21262d] rounded-lg px-3 py-2 text-sm text-[#e6edf3] focus:outline-none focus:border-[#00b4d8]"
                  placeholder="Ex : Date limite pour trouver une entreprise"
                />
              </div>
              <div>
                <label className="text-xs text-[#8b949e] block mb-1.5">Date *</label>
                <input
                  required
                  type="date"
                  value={form.date}
                  onChange={(e) => updateForm('date', e.target.value)}
                  className="w-full bg-[#0d1117] border border-[#21262d] rounded-lg px-3 py-2 text-sm text-[#e6edf3] focus:outline-none focus:border-[#00b4d8]"
                />
              </div>
              <div>
                <label className="text-xs text-[#8b949e] block mb-1.5">Promotion concernée</label>
                <select
                  value={form.promotion}
                  onChange={(e) => updateForm('promotion', e.target.value)}
                  className="w-full bg-[#0d1117] border border-[#21262d] rounded-lg px-3 py-2 text-sm text-[#e6edf3] focus:outline-none focus:border-[#00b4d8]"
                >
                  <option value="">Toutes les promotions</option>
                  <option value="1ere">1ère année</option>
                  <option value="2eme">2ème année</option>
                </select>
              </div>
              <div className="flex gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setModalOuvert(false)}
                  className="flex-1 border border-[#21262d] text-[#8b949e] text-sm py-2.5 rounded-lg hover:border-[#8b949e] transition-colors"
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  disabled={envoi}
                  className="flex-1 bg-[#00b4d8] text-[#0d1117] font-semibold text-sm py-2.5 rounded-lg hover:bg-[#0099bb] transition-colors disabled:opacity-50"
                >
                  {envoi ? 'Enregistrement...' : 'Enregistrer'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </section>
  );
}

/* ═══════════════════════════════════════════════════════
   DOCUMENTS — gestion prof
   ═══════════════════════════════════════════════════════ */
function SectionDocumentsProf({ documents }) {
  const [modalOuvert, setModalOuvert] = useState(false);
  const [enEdition, setEnEdition] = useState(null);
  const [form, setForm] = useState(DOCUMENT_INITIAL);
  const [envoi, setEnvoi] = useState(false);
  const [confirmSuppressionId, setConfirmSuppressionId] = useState(null);

  const updateForm = (key, val) => setForm((prev) => ({ ...prev, [key]: val }));

  const ouvrirAjout = () => {
    setEnEdition(null);
    setForm(DOCUMENT_INITIAL);
    setModalOuvert(true);
  };

  const ouvrirEdition = (d) => {
    setEnEdition(d);
    setForm({
      titre: d.titre || '',
      description: d.description || '',
      categorie: d.categorie || 'autre',
      url: d.url || '',
      ordre: d.ordre || 0,
    });
    setModalOuvert(true);
  };

  const fermerModal = () => {
    setModalOuvert(false);
    setEnEdition(null);
    setForm(DOCUMENT_INITIAL);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.titre.trim() || !form.url.trim()) return;
    setEnvoi(true);
    try {
      const payload = {
        titre: form.titre.trim(),
        description: form.description.trim(),
        categorie: form.categorie,
        url: form.url.trim(),
        ordre: Number(form.ordre) || 0,
      };
      if (enEdition) {
        await updateDoc(doc(db, 'stageDocuments', enEdition.id), {
          ...payload,
          updatedAt: serverTimestamp(),
        });
      } else {
        await addDoc(collection(db, 'stageDocuments'), {
          ...payload,
          createdAt: serverTimestamp(),
        });
      }
      fermerModal();
    } catch (err) {
      console.error(err);
    } finally {
      setEnvoi(false);
    }
  };

  const handleSupprimer = async (id) => {
    try {
      await deleteDoc(doc(db, 'stageDocuments', id));
      setConfirmSuppressionId(null);
    } catch (err) {
      console.error(err);
    }
  };

  const documentsTries = useMemo(
    () => [...documents].sort((a, b) => (a.ordre || 0) - (b.ordre || 0) || (a.titre || '').localeCompare(b.titre || '')),
    [documents]
  );

  return (
    <section className="bg-[#161b22] border border-[#21262d] rounded-xl p-5 md:p-6 mb-8">
      <div className="flex items-center justify-between flex-wrap gap-3 mb-4">
        <h2 className="text-sm font-semibold text-[#e6edf3]">Documents (espace étudiant)</h2>
        <button
          onClick={ouvrirAjout}
          className="bg-[#00b4d8] text-[#0d1117] font-semibold text-xs px-4 py-2 rounded-lg hover:bg-[#0099bb] transition-colors"
        >
          + Ajouter un document
        </button>
      </div>

      {documentsTries.length === 0 ? (
        <p className="text-xs text-[#8b949e]">
          Aucun document ajouté. Les étudiants voient ici la bibliothèque officielle des ressources de stage (CV,
          lettre de motivation, convention, grille d'évaluation, exemples de rapport...).
        </p>
      ) : (
        <div className="overflow-x-auto border border-[#21262d] rounded-xl">
          <table className="w-full text-sm min-w-[720px]">
            <thead>
              <tr className="bg-[#0d1117] text-[#8b949e] text-xs uppercase tracking-wide">
                <th className="text-left px-4 py-3 font-medium">Titre</th>
                <th className="text-left px-4 py-3 font-medium">Catégorie</th>
                <th className="text-left px-4 py-3 font-medium">Ordre</th>
                <th className="text-right px-4 py-3 font-medium">Actions</th>
              </tr>
            </thead>
            <tbody>
              {documentsTries.map((d) => {
                const cat = categorieInfo(d.categorie);
                return (
                  <tr key={d.id} className="border-t border-[#21262d] hover:bg-[#0d1117]/50 transition-colors">
                    <td className="px-4 py-3 text-[#e6edf3] font-medium">{d.titre}</td>
                    <td className="px-4 py-3">
                      <span className={`text-[10px] px-2 py-0.5 rounded border ${cat.badgeColor}`}>
                        {cat.icon} {cat.label}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-[#8b949e]">{d.ordre || 0}</td>
                    <td className="px-4 py-3">
                      {confirmSuppressionId === d.id ? (
                        <div className="flex items-center justify-end gap-2">
                          <button
                            onClick={() => handleSupprimer(d.id)}
                            className="text-xs bg-red-500/10 text-red-400 border border-red-500/30 px-2.5 py-1 rounded-md hover:bg-red-500/20 transition-colors"
                          >
                            Confirmer
                          </button>
                          <button
                            onClick={() => setConfirmSuppressionId(null)}
                            className="text-xs border border-[#21262d] text-[#8b949e] px-2.5 py-1 rounded-md hover:border-[#8b949e] transition-colors"
                          >
                            Annuler
                          </button>
                        </div>
                      ) : (
                        <div className="flex items-center justify-end gap-2">
                          <button
                            onClick={() => ouvrirEdition(d)}
                            className="text-xs bg-[#0d1117] border border-[#21262d] text-[#8b949e] hover:text-[#00b4d8] hover:border-[#00b4d8]/40 px-2.5 py-1.5 rounded-md transition-colors"
                            title="Modifier"
                          >
                            ✏️
                          </button>
                          <button
                            onClick={() => setConfirmSuppressionId(d.id)}
                            className="text-xs bg-[#0d1117] border border-[#21262d] text-[#8b949e] hover:text-red-400 hover:border-red-500/40 px-2.5 py-1.5 rounded-md transition-colors"
                            title="Supprimer"
                          >
                            🗑️
                          </button>
                        </div>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {modalOuvert && (
        <div className="fixed inset-0 z-[1000] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <div className="bg-[#161b22] border border-[#21262d] rounded-2xl w-full max-w-lg max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between px-6 py-4 border-b border-[#21262d] sticky top-0 bg-[#161b22] z-10">
              <h3 className="text-base font-semibold text-[#e6edf3]">
                {enEdition ? 'Modifier le document' : 'Ajouter un document'}
              </h3>
              <button onClick={fermerModal} className="text-[#8b949e] hover:text-[#e6edf3] text-xl leading-none">×</button>
            </div>
            <form onSubmit={handleSubmit} className="p-6 flex flex-col gap-4">
              <div>
                <label className="text-xs text-[#8b949e] block mb-1.5">Titre *</label>
                <input
                  required
                  value={form.titre}
                  onChange={(e) => updateForm('titre', e.target.value)}
                  className="w-full bg-[#0d1117] border border-[#21262d] rounded-lg px-3 py-2 text-sm text-[#e6edf3] focus:outline-none focus:border-[#00b4d8]"
                  placeholder="Ex : Convention de stage vierge"
                />
              </div>

              <div>
                <label className="text-xs text-[#8b949e] block mb-1.5">Catégorie</label>
                <select
                  value={form.categorie}
                  onChange={(e) => updateForm('categorie', e.target.value)}
                  className="w-full bg-[#0d1117] border border-[#21262d] rounded-lg px-3 py-2 text-sm text-[#e6edf3] focus:outline-none focus:border-[#00b4d8]"
                >
                  {CATEGORIES_DOCUMENTS.map((c) => (
                    <option key={c.value} value={c.value}>{c.icon} {c.label}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="text-xs text-[#8b949e] block mb-1.5">Description</label>
                <textarea
                  value={form.description}
                  onChange={(e) => updateForm('description', e.target.value)}
                  rows={2}
                  className="w-full bg-[#0d1117] border border-[#21262d] rounded-lg px-3 py-2 text-sm text-[#e6edf3] focus:outline-none focus:border-[#00b4d8] resize-none"
                  placeholder="Courte description affichée sous le titre"
                />
              </div>

              <div>
                <label className="text-xs text-[#8b949e] block mb-1.5">Lien du document *</label>
                <input
                  required
                  value={form.url}
                  onChange={(e) => updateForm('url', e.target.value)}
                  className="w-full bg-[#0d1117] border border-[#21262d] rounded-lg px-3 py-2 text-sm text-[#e6edf3] focus:outline-none focus:border-[#00b4d8]"
                  placeholder="Lien Google Drive (comme pour tes PDF ailleurs sur le site)"
                />
              </div>

              <div>
                <label className="text-xs text-[#8b949e] block mb-1.5">Ordre d'affichage</label>
                <input
                  type="number"
                  value={form.ordre}
                  onChange={(e) => updateForm('ordre', e.target.value)}
                  className="w-full bg-[#0d1117] border border-[#21262d] rounded-lg px-3 py-2 text-sm text-[#e6edf3] focus:outline-none focus:border-[#00b4d8]"
                  placeholder="0"
                />
                <p className="text-[10px] text-[#8b949e] mt-1.5">
                  Plus petit = affiché en premier dans sa catégorie. Laisser à 0 si l'ordre n'a pas d'importance.
                </p>
              </div>

              <div className="flex gap-3 pt-2">
                <button
                  type="button"
                  onClick={fermerModal}
                  className="flex-1 border border-[#21262d] text-[#8b949e] text-sm py-2.5 rounded-lg hover:border-[#8b949e] transition-colors"
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  disabled={envoi}
                  className="flex-1 bg-[#00b4d8] text-[#0d1117] font-semibold text-sm py-2.5 rounded-lg hover:bg-[#0099bb] transition-colors disabled:opacity-50"
                >
                  {envoi ? 'Enregistrement...' : enEdition ? 'Mettre à jour' : 'Enregistrer'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </section>
  );
}