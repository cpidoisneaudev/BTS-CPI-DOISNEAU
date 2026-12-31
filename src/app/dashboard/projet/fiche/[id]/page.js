'use client';

// Fiche d'un projet réalisé, en page complète (espace privé).
// Remplace l'ancienne fenêtre /projet/[id] ; les outils d'édition des professeurs sont conservés.

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { collection, deleteDoc, doc, getDoc, onSnapshot, orderBy, query } from 'firebase/firestore';
import {
  IconArrowLeft, IconInfoCircle, IconBox, IconHammer, IconChartBar, IconFolder, IconLock, IconBuildingFactory2,
  IconTarget, IconFileText, IconListCheck, IconPhoto, IconPlayerPlay, IconMaximize, IconX, IconPencil, IconPlus,
  IconTrash, IconEye, IconDownload, IconClock, IconChevronLeft, IconChevronRight,
} from '@tabler/icons-react';
import { db } from '@/lib/firebase';
import { useAuth } from '@/lib/AuthContext';
import { typeDuProjet, equipeDuProjet } from '@/lib/projets';
import useProjets from '@/components/projets/useProjets';
import CarteProjet from '@/components/projets/CarteProjet';
import LecteurDocument, { familleFichier, lienFichier } from '@/components/LecteurDocument';
import { getYouTubeId, YouTubeViewer, RichContent, FormAjoutRessource, ModalEditionContenu } from '@/components/projets/EditionProjet';

const COULEURS = ['#1b7f95', '#c8621e', '#6f63d0', '#1a7f37', '#2c5a94'];
const initiales = (m) => `${(m.prenom || '')[0] || ''}${(m.nom || '')[0] || ''}`.toUpperCase() || '?';
// Anciens projets : certains champs ne sont pas au format attendu (texte au lieu de liste, objet au lieu de texte).
// On les remet en forme à la lecture pour que la fiche ne plante pas.
const enListe = (v) => (Array.isArray(v) ? v : typeof v === 'string' && v.trim() ? v.split(/\n+/).map((x) => x.trim()).filter(Boolean) : []);
const enTexte = (v) => (typeof v === 'string' || typeof v === 'number' ? v : v && typeof v === 'object' ? v.nom || v.titre || v.label || '' : '');
const normaliser = (p) => ({
  ...p,
  travaux: enListe(p.travaux).map(enTexte).filter(Boolean),
  livrables: enListe(p.livrables).map(enTexte).filter(Boolean),
  formations: enListe(p.formations).map(enTexte).filter(Boolean),
  membres: enListe(p.membres).filter((m) => m && typeof m === 'object'),
  photos: enListe(p.photos).map((x) => (typeof x === 'string' ? { url: x, caption: '' } : x)).filter((x) => x?.url),
  conceptionEtapes: enListe(p.conceptionEtapes).filter((x) => x && typeof x === 'object'),
  realisationVideos: enListe(p.realisationVideos).filter((x) => x && typeof x === 'object'),
  cahierDesCharges: typeof p.cahierDesCharges === 'string' ? p.cahierDesCharges : '',
  testsResultats: typeof p.testsResultats === 'string' ? p.testsResultats : '',
});
const nomComplet = (m) => [m.prenom, m.nom].filter(Boolean).join(' ');
// Ressource de projet → format attendu par le lecteur de documents du site
const versDoc = (r) => {
  const ext = (r.url || '').split('?')[0].split('.').pop().toLowerCase();
  return r.type === 'youtube'
    ? { ...r, sourceType: 'youtube', youtubeId: getYouTubeId(r.url) }
    : { ...r, sourceType: 'fichier', fileUrl: r.url, fileFormat: r.type === 'pdf' ? 'pdf' : ext.length <= 8 ? ext : r.type };
};

function Section({ id, lettre, titre, children }) {
  return (
    <section id={id} className="scroll-mt-24">
      <h2 className="flex items-center gap-2.5 font-display font-bold text-2xl text-cpi-navy mt-10 mb-3">
        <span className="w-8 h-8 rounded-lg bg-cpi-navy text-white text-sm font-sans flex items-center justify-center">{lettre}</span>{titre}
      </h2>
      {children}
    </section>
  );
}

function Bloc({ icon: Icon, titre, children, action }) {
  return (
    <div className="bg-white border border-cpi-border rounded-2xl p-5 min-w-0">
      <h3 className="flex items-center gap-2 font-semibold text-[15.5px] text-cpi-navy mb-2.5">
        <Icon size={17} className="text-cpi-teal" />{titre}{action && <span className="ml-auto">{action}</span>}
      </h3>
      <div className="text-[13.5px] text-cpi-ink leading-relaxed">{children}</div>
    </div>
  );
}

function Personne({ m, i }) {
  return (
    <span className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-cpi-navy">
      <span className="w-6 h-6 rounded-full text-white text-[10px] font-bold flex items-center justify-center" style={{ background: COULEURS[i % COULEURS.length] }}>{initiales(m)}</span>
      {nomComplet(m) || m.nom}
    </span>
  );
}

export default function FicheProjetPage() {
  const { id } = useParams();
  const router = useRouter();
  const { user, userData } = useAuth();
  const { projets } = useProjets();
  const estProf = userData?.role === 'PROF' || userData?.role === 'ADMIN';

  const [projet, setProjet] = useState(null);
  const [etat, setEtat] = useState('chargement'); // chargement | ok | introuvable | erreur
  const [ressources, setRessources] = useState([]);
  const [photo, setPhoto] = useState(0);
  const [pleinEcran, setPleinEcran] = useState(false);
  const [lecteur, setLecteur] = useState(null);
  const [video, setVideo] = useState(null);
  const [edition, setEdition] = useState(false);
  const [ajoutRessource, setAjoutRessource] = useState(false);
  // Adresse de la liste (avec ses filtres) mémorisée au clic sur la carte ; la page n'est rendue qu'une fois connecté (côté navigateur)
  const [retour] = useState(() => (typeof window !== 'undefined' && sessionStorage.getItem('projetsRetour')) || '/dashboard/projet');

  const charger = () =>
    getDoc(doc(db, 'projets', id))
      .then((snap) => {
        if (!snap.exists()) return setEtat('introuvable');
        setProjet(normaliser({ id: snap.id, ...snap.data() }));
        setEtat('ok');
      })
      .catch((e) => { console.error(e); setEtat('erreur'); });

  useEffect(() => {
    if (!user || !id) return;
    charger();
    return onSnapshot(
      query(collection(db, 'projets', id, 'ressources'), orderBy('createdAt', 'asc')),
      (snap) => setRessources(snap.docs.map((d) => ({ id: d.id, ...d.data() }))),
      (e) => console.error(e)
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user, id]);

  const supprimerRessource = async (rid) => {
    if (!confirm('Supprimer cette ressource du projet ? Cette action est définitive.')) return;
    try { await deleteDoc(doc(db, 'projets', id, 'ressources', rid)); }
    catch (e) { console.error(e); alert('Suppression impossible.'); }
  };

  // Suppression du projet : réservée à l'admin et au prof qui l'a créé
  const peutSupprimer = userData?.role === 'ADMIN' || (!!projet?.profId && projet.profId === (user?.uid || userData?.uid));
  const [suppression, setSuppression] = useState(false);
  const [descOuverte, setDescOuverte] = useState(false);
  const supprimerProjet = async () => {
    if (!confirm(`Supprimer définitivement le projet « ${projet.titre} » et ses ${ressources.length} ressource(s) ?\n\nCette action est irréversible.`)) return;
    setSuppression(true);
    try {
      // Firestore ne supprime pas les sous-collections avec le document : on retire d'abord les ressources
      await Promise.all(ressources.map((r) => deleteDoc(doc(db, 'projets', id, 'ressources', r.id))));
      await deleteDoc(doc(db, 'projets', id));
      router.replace(retour);
    } catch (e) {
      console.error(e);
      alert('Suppression impossible. Vérifiez votre connexion ou vos droits.');
      setSuppression(false);
    }
  };

  if (!userData) return null;
  if (etat === 'chargement') return <p className="p-10 text-center text-sm text-cpi-ink">Chargement du projet…</p>;
  // Un brouillon n'est visible que des enseignants
  if (etat !== 'ok' || (!estProf && projet.statut !== 'publié')) {
    return (
      <div className="max-w-xl mx-auto p-10 text-center">
        <p className="text-cpi-navy font-semibold">{etat === 'erreur' ? 'Impossible de charger ce projet.' : "Ce projet n'existe pas ou n'est pas publié."}</p>
        <Link href="/dashboard/projet" className="inline-flex items-center gap-2 mt-4 text-cpi-teal font-bold"><IconArrowLeft size={16} />Retour aux projets</Link>
      </div>
    );
  }

  const t = typeDuProjet(projet);
  const descLongue = String(enTexte(projet.description)).length > 280;
  const photos = projet.photos?.length ? projet.photos : projet.image ? [{ url: projet.image, caption: '' }] : [];
  const { etudiants, encadrants } = equipeDuProjet(projet);
  const etapes = projet.conceptionEtapes || [];
  const videos = projet.realisationVideos || [];
  const docs = ressources.map(versDoc);
  const autres = projets.filter((p) => p.id !== projet.id && typeDuProjet(p)?.cle === t?.cle).slice(0, 4);
  const reperes = [
    enTexte(projet.annee) && { val: enTexte(projet.annee), lib: 'promotion' },
    enTexte(projet.duree) && { val: enTexte(projet.duree), lib: 'durée' },
    enTexte(projet.groupe) && { val: enTexte(projet.groupe), lib: 'équipe' },
    t && { val: t.competences.map((c) => c.code).join(' · '), lib: 'compétences évaluées' },
  ].filter(Boolean);
  const sections = [
    ['presentation', 'Présentation', IconInfoCircle],
    ['conception', 'Conception', IconBox],
    ['realisation', 'Réalisation', IconHammer],
    ['resultats', 'Résultats', IconChartBar],
    ['ressources', 'Ressources', IconFolder],
  ];
  const vide = (texte) => <p className="text-cpi-ink/60 italic">{estProf ? `${texte} — à renseigner avec « Éditer le contenu ».` : 'Non renseigné.'}</p>;

  return (
    <div className="max-w-7xl mx-auto px-4 md:px-8 py-6 md:py-8">
      {/* Bandeau */}
      <section className="grid lg:grid-cols-[1.25fr_0.75fr] [&>*]:min-w-0 bg-cpi-navy rounded-2xl overflow-hidden text-white">
        <div className="p-7 md:p-9">
          <p className="text-xs text-white/70 flex flex-wrap items-center gap-1.5">
            <Link href={retour} className="inline-flex items-center gap-1 hover:text-white"><IconArrowLeft size={13} /> Projets</Link>
            {t && <>/ <Link href={`/dashboard/projet/${t.cle}`} className="hover:text-white">{t.court} · {t.unite}</Link></>}
            / <span className="text-white/90">{enTexte(projet.titre)}</span>
          </p>
          {t && <span className="inline-flex mt-4 text-[11.5px] font-extrabold px-2.5 py-1 rounded-md" style={{ background: t.fond, color: t.couleur }}>{t.label} · {t.unite}</span>}
          {projet.statut !== 'publié' && <span className="inline-flex mt-4 ml-2 text-[11.5px] font-extrabold px-2.5 py-1 rounded-md bg-white text-cpi-navy">Brouillon</span>}
          <h1 className="font-display font-black text-3xl md:text-4xl mt-3">{enTexte(projet.titre)}</h1>
          {enTexte(projet.description) && (
            <>
              {/* Description longue : repliée à 4 lignes, pour garder l'image et les repères visibles */}
              <p className={`text-white/90 leading-relaxed mt-2 max-w-2xl ${descLongue && !descOuverte ? 'line-clamp-4' : ''}`}>{enTexte(projet.description)}</p>
              {descLongue && (
                <button type="button" onClick={() => setDescOuverte(!descOuverte)} className="mt-1 text-[13px] font-semibold text-[#8fd3e3] underline underline-offset-2">
                  {descOuverte ? 'Réduire' : 'Lire la suite'}
                </button>
              )}
            </>
          )}
          {reperes.length > 0 && (
            <div className="flex flex-wrap gap-2.5 mt-5">
              {reperes.map((r) => (
                <div key={r.lib} className="bg-white/10 border border-white/20 rounded-xl px-3.5 py-2">
                  <p className="font-display font-bold text-lg">{r.val}</p><p className="text-[11.5px] text-white/75">{r.lib}</p>
                </div>
              ))}
            </div>
          )}
        </div>
        <div className="relative min-h-[240px] bg-cpi-band overflow-hidden">
          {photos.length > 0 ? (
            <>
              {/* Image entière (contain) posée sur une copie floutée d'elle-même qui remplit le cadre */}
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={photos[photo]?.url} alt="" aria-hidden="true" className="absolute inset-0 w-full h-full object-cover blur-xl scale-110 opacity-60" />
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={photos[photo]?.url} alt={photos[photo]?.caption || projet.titre} className="absolute inset-0 w-full h-full object-contain" />
              <button type="button" onClick={() => setPleinEcran(true)} className="absolute top-3 right-3 inline-flex items-center gap-1.5 bg-cpi-navy/75 text-white text-xs px-2.5 py-1.5 rounded-lg">
                <IconMaximize size={14} />Plein écran
              </button>
              {photos.length > 1 && (
                <div className="absolute bottom-3 left-3 right-3 flex gap-1.5 overflow-x-auto">
                  {photos.map((ph, i) => (
                    <button key={i} type="button" onClick={() => setPhoto(i)} aria-label={`Photo ${i + 1}`}
                      className={`w-16 h-11 shrink-0 rounded-lg border-2 bg-cover bg-center ${i === photo ? 'border-[#4fb3c8] ring-2 ring-[#4fb3c8]' : 'border-white'}`}
                      style={{ backgroundImage: `url(${ph.url})` }} />
                  ))}
                </div>
              )}
            </>
          ) : (
            <div className="absolute inset-0 flex items-center justify-center text-white/50"><IconPhoto size={44} /></div>
          )}
        </div>
      </section>

      {/* Équipe */}
      <section className="grid sm:grid-cols-2 lg:grid-cols-4 bg-white border border-cpi-border rounded-2xl mt-4 divide-y sm:divide-y-0 lg:divide-x divide-cpi-border">
        {[
          ['Étudiants', etudiants.length ? <div className="flex flex-wrap gap-2.5">{etudiants.map((m, i) => <Personne key={i} m={m} i={i} />)}</div> : null],
          ['Encadrants', encadrants.length ? <div className="flex flex-wrap gap-2.5">{encadrants.map((m, i) => <Personne key={i} m={m} i={i + 3} />)}</div> : null],
          ['Formations partenaires', projet.formations?.length ? <div className="flex flex-wrap gap-1.5">{projet.formations.map((f) => <span key={f} className="text-xs font-bold px-2 py-1 rounded-md border border-cpi-border text-cpi-navy">{f}</span>)}</div> : null],
          ['Partenaire industriel', enTexte(projet.partenaire) ? <span className="text-xs font-bold px-2 py-1 rounded-md border border-cpi-border text-cpi-navy">{enTexte(projet.partenaire)}</span> : null],
        ].map(([titre, contenu]) => (
          <div key={titre} className="p-4">
            <p className="text-[10.5px] uppercase tracking-wider text-cpi-ink/70 mb-2">{titre}</p>
            {contenu || <p className="text-[13px] text-cpi-ink/50">—</p>}
          </div>
        ))}
      </section>

      <nav className="flex flex-wrap gap-2 mt-5" aria-label="Sections de la fiche">
        {sections.map(([sid, l, Icon]) => (
          <a key={sid} href={`#${sid}`} className="inline-flex items-center gap-1.5 bg-white border border-cpi-border rounded-full px-3.5 py-1.5 text-[13px] font-semibold text-cpi-navy hover:border-cpi-teal">
            <Icon size={15} />{l}{sid === 'ressources' && <IconLock size={13} />}
          </a>
        ))}
        {estProf && (
          <button type="button" onClick={() => setEdition(true)} className="ml-auto inline-flex items-center gap-1.5 bg-cpi-teal text-white rounded-full px-4 py-1.5 text-[13px] font-bold hover:bg-[#15697b]">
            <IconPencil size={15} />Éditer le contenu
          </button>
        )}
        {peutSupprimer && (
          <button type="button" onClick={supprimerProjet} disabled={suppression} className={`${estProf ? '' : 'ml-auto '}inline-flex items-center gap-1.5 bg-white border border-red-300 text-red-700 rounded-full px-4 py-1.5 text-[13px] font-bold hover:bg-red-50 disabled:opacity-60`}>
            <IconTrash size={15} />{suppression ? 'Suppression…' : 'Supprimer le projet'}
          </button>
        )}
      </nav>

      <Section id="presentation" lettre="A" titre="Présentation">
        <div className="grid lg:grid-cols-[1.3fr_1fr] gap-4 items-start [&>*]:min-w-0">
          <Bloc icon={IconBuildingFactory2} titre="Contexte, problématique et cahier des charges">
            {projet.cahierDesCharges ? <RichContent html={projet.cahierDesCharges} /> : vide('Cahier des charges')}
          </Bloc>
          <div className="flex flex-col gap-4 min-w-0">
            {projet.travaux?.length > 0 && (
              <Bloc icon={IconTarget} titre="Travaux et compétences mobilisées">
                <div className="flex flex-wrap gap-1.5">{projet.travaux.map((x) => <span key={x} className="text-xs font-bold px-2 py-1 rounded-md bg-[#eef3f8] text-cpi-navy">{x}</span>)}</div>
              </Bloc>
            )}
            {projet.livrables?.length > 0 && (
              <Bloc icon={IconListCheck} titre="Livrables">
                <ul className="space-y-1">{projet.livrables.map((l) => <li key={l} className="flex gap-2"><span className="text-cpi-teal">✓</span>{l}</li>)}</ul>
              </Bloc>
            )}
            {t && (
              <Bloc icon={IconFileText} titre="Compétences évaluées (référentiel)">
                {t.competences.map((c) => (
                  <p key={c.code} className="flex gap-2 items-start py-1"><span className="text-[11px] font-extrabold text-white bg-cpi-navy rounded px-1.5 py-0.5">{c.code}</span>{c.texte}</p>
                ))}
              </Bloc>
            )}
          </div>
        </div>
      </Section>

      <Section id="conception" lettre="B" titre="Conception">
        {etapes.length ? (
          <div className="grid md:grid-cols-2 gap-4 [&>*]:min-w-0">
            {etapes.map((e, i) => (
              <Bloc key={i} icon={IconBox} titre={`${i + 1}. ${e.titre || 'Étape'}`}>
                {e.description && <p className="whitespace-pre-line">{e.description}</p>}
                {e.fichierUrl && (
                  <a href={e.fichierUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 mt-2 text-cpi-teal font-semibold">
                    <IconFileText size={15} />{e.fichierNom || 'Document associé'}
                  </a>
                )}
              </Bloc>
            ))}
          </div>
        ) : <div className="bg-white border border-cpi-border rounded-2xl p-5 text-[13.5px]">{vide('Étapes de conception')}</div>}
      </Section>

      <Section id="realisation" lettre="C" titre="Réalisation">
        {videos.length || photos.length > 1 ? (
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {videos.map((v, i) => {
              const yt = getYouTubeId(v.youtubeUrl);
              return (
                <button key={`v${i}`} type="button" onClick={() => setVideo(v)} className="relative h-44 rounded-xl overflow-hidden bg-cpi-navy text-left">
                  {yt && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={`https://i.ytimg.com/vi/${yt}/hqdefault.jpg`} alt="" className="absolute inset-0 w-full h-full object-cover opacity-80" />
                  )}
                  <span className="absolute inset-0 flex items-center justify-center text-white"><IconPlayerPlay size={36} /></span>
                  <span className="absolute bottom-0 inset-x-0 bg-gradient-to-t from-black/70 to-transparent text-white text-xs font-semibold p-2">{v.titre || 'Vidéo'}</span>
                </button>
              );
            })}
            {photos.slice(1).map((ph, i) => (
              <button key={`p${i}`} type="button" onClick={() => { setPhoto(i + 1); setPleinEcran(true); }} className="h-44 rounded-xl overflow-hidden border border-cpi-border bg-white p-1.5 hover:border-cpi-teal" aria-label={ph.caption || `Photo ${i + 2}`}>
                {/* Image entière (schémas, plans) : pas de recadrage */}
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={ph.url} alt={ph.caption || ''} className="w-full h-full object-contain" />
              </button>
            ))}
          </div>
        ) : <div className="bg-white border border-cpi-border rounded-2xl p-5 text-[13.5px]">{vide('Photos et vidéos du prototype')}</div>}
      </Section>

      <Section id="resultats" lettre="D" titre="Résultats">
        <div className="bg-white border border-cpi-border rounded-2xl p-5 text-[13.5px]">
          {projet.testsResultats ? <RichContent html={projet.testsResultats} /> : vide('Essais, résultats et bilan')}
        </div>
      </Section>

      <Section id="ressources" lettre="E" titre="Ressources">
        <div className="bg-white border border-cpi-border rounded-2xl p-5">
          <div className="flex items-center justify-between mb-3">
            <p className="text-[13px] text-cpi-ink flex items-center gap-1.5"><IconLock size={14} />Réservées aux comptes connectés · {docs.length} fichier{docs.length > 1 ? 's' : ''}</p>
            {estProf && (
              <button type="button" onClick={() => setAjoutRessource(true)} className="inline-flex items-center gap-1.5 bg-cpi-teal text-white text-[13px] font-bold px-3 py-1.5 rounded-lg hover:bg-[#15697b]">
                <IconPlus size={15} />Ajouter
              </button>
            )}
          </div>
          {docs.length ? (
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
              {docs.map((d, i) => {
                const f = familleFichier(d);
                const telecharger = d.sourceType !== 'youtube' && lienFichier(d, true);
                return (
                  <div key={d.id} className="flex items-center gap-2.5 border border-cpi-border rounded-xl p-2.5">
                    <span className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 ${f.cls}`}><f.icon size={18} /></span>
                    <button type="button" onClick={() => setLecteur(i)} className="flex-1 min-w-0 text-left">
                      <span className="block text-[13px] font-semibold text-cpi-navy truncate">{d.titre}</span>
                      <span className="text-[11.5px] text-cpi-ink/70">{f.label}</span>
                    </button>
                    <button type="button" onClick={() => setLecteur(i)} aria-label={`Ouvrir ${d.titre}`} className="p-1.5 text-cpi-ink hover:text-cpi-teal"><IconEye size={17} /></button>
                    {telecharger && <a href={telecharger} aria-label={`Télécharger ${d.titre}`} className="p-1.5 text-cpi-ink hover:text-cpi-teal"><IconDownload size={17} /></a>}
                    {estProf && <button type="button" onClick={() => supprimerRessource(d.id)} aria-label={`Supprimer ${d.titre}`} className="p-1.5 text-cpi-ink/60 hover:text-red-700"><IconTrash size={16} /></button>}
                  </div>
                );
              })}
            </div>
          ) : <div className="text-[13.5px]">{vide('Ressources')}</div>}
        </div>
      </Section>

      {autres.length > 0 && t && (
        <Section id="autres" lettre="F" titre={`Autres projets · ${t.court}`}>
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">{autres.map((p) => <CarteProjet key={p.id} projet={p} />)}</div>
        </Section>
      )}

      <div className="flex flex-wrap gap-3 mt-8">
        <Link href={retour} className="inline-flex items-center gap-2 bg-cpi-navy text-white font-bold text-sm px-5 py-3 rounded-xl hover:bg-cpi-teal">
          <IconArrowLeft size={16} /> Retour aux projets
        </Link>
        {enTexte(projet.duree) && <span className="inline-flex items-center gap-1.5 text-xs text-cpi-ink"><IconClock size={14} />Durée : {enTexte(projet.duree)}</span>}
      </div>

      {/* Plein écran de la galerie */}
      {pleinEcran && photos.length > 0 && (
        <div className="fixed inset-0 z-[80] bg-black/90 flex items-center justify-center p-4" role="dialog" aria-label="Galerie en plein écran" onClick={() => setPleinEcran(false)}>
          <button type="button" aria-label="Fermer" className="absolute top-4 right-4 w-10 h-10 rounded-lg bg-white/15 text-white flex items-center justify-center"><IconX size={22} /></button>
          {photos.length > 1 && (
            <>
              <button type="button" aria-label="Photo précédente" onClick={(e) => { e.stopPropagation(); setPhoto((photo - 1 + photos.length) % photos.length); }} className="absolute left-4 w-11 h-11 rounded-full bg-white/15 text-white flex items-center justify-center"><IconChevronLeft size={24} /></button>
              <button type="button" aria-label="Photo suivante" onClick={(e) => { e.stopPropagation(); setPhoto((photo + 1) % photos.length); }} className="absolute right-4 w-11 h-11 rounded-full bg-white/15 text-white flex items-center justify-center"><IconChevronRight size={24} /></button>
            </>
          )}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={photos[photo]?.url} alt={photos[photo]?.caption || ''} className="max-w-full max-h-[85vh] object-contain rounded-lg" onClick={(e) => e.stopPropagation()} />
        </div>
      )}

      {lecteur !== null && docs[lecteur] && (
        <LecteurDocument docs={docs} index={lecteur} onChange={setLecteur} onClose={() => setLecteur(null)} sousTitre={projet.titre} />
      )}
      {video && <YouTubeViewer url={video.youtubeUrl} titre={video.titre} onClose={() => setVideo(null)} />}
      {ajoutRessource && <FormAjoutRessource projetId={id} user={user} userData={userData} onClose={() => setAjoutRessource(false)} />}
      {edition && (
        <ModalEditionContenu projet={projet} projetId={id} user={user} userData={userData}
          onClose={() => setEdition(false)} onSaved={() => { setEdition(false); charger(); router.refresh(); }} />
      )}
    </div>
  );
}