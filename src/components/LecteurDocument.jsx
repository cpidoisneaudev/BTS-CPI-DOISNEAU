"use client";

import { useEffect, useRef, useState } from "react";
import {
  IconArrowLeft, IconChevronLeft, IconChevronRight, IconDownload, IconExternalLink,
  IconX, IconMinus, IconPlus, IconMaximize, IconFileText, IconBox, IconPlayerPlay,
  IconFileZip, IconPhoto, IconFile, IconBrandGoogleDrive,
} from "@tabler/icons-react";

const IMAGES = ["jpg", "jpeg", "png", "gif", "webp"];
const CAO = ["sldprt", "sldasm", "slddrw", "catpart", "catproduct", "catdrawing", "step", "stp", "stl", "iges", "igs"];

// Famille de fichier → icône et couleurs (partagé avec la page Mes enseignements)
export function familleFichier(c) {
  const f = (c.fileFormat || "").toLowerCase();
  if (c.sourceType === "youtube") return { cle: "video", label: "Vidéo", icon: IconPlayerPlay, cls: "bg-[#fff0e8] text-[#d9480f]" };
  if (c.sourceType === "drive") return { cle: "drive", label: "Drive", icon: IconBrandGoogleDrive, cls: "bg-[#e6f4ea] text-[#137333]" };
  if (f === "pdf") return { cle: "pdf", label: "PDF", icon: IconFileText, cls: "bg-[#fdecec] text-[#c0392b]" };
  if (CAO.includes(f)) return { cle: "cao", label: f.toUpperCase(), icon: IconBox, cls: "bg-[#ebe9fb] text-[#4b43a0]" };
  if (["zip", "rar", "7z"].includes(f)) return { cle: "zip", label: f.toUpperCase(), icon: IconFileZip, cls: "bg-[#eef2f6] text-[#4b5d70]" };
  if (IMAGES.includes(f)) return { cle: "image", label: f.toUpperCase(), icon: IconPhoto, cls: "bg-[#e3f4ec] text-[#1f6b4f]" };
  return { cle: "autre", label: f ? f.toUpperCase() : "Fichier", icon: IconFile, cls: "bg-[#e4ecf8] text-[#2c5a94]" };
}

// Lien d'ouverture ou de téléchargement d'un fichier.
// Les fichiers enregistrés sans extension (ex. …/raw/upload/…/file_lp90pq) passent par notre relais
// /api/fichier, qui leur donne le bon type et un vrai nom (« Titre.pdf »).
export function lienFichier(c, telecharger = false) {
  // Gros fichier Google Drive : protégé → notre relais (compte robot) ; sinon Google directement
  if (c.sourceType === 'drive' && c.driveId) {
    if (c.driveProtege) return `/api/fichier?drive=${encodeURIComponent(c.driveId)}${telecharger ? '&dl=1' : ''}`;
    return telecharger
      ? `https://drive.google.com/uc?export=download&id=${c.driveId}`
      : `https://drive.google.com/file/d/${c.driveId}/view`;
  }
  if (!c.fileUrl) return null;
  // Fichier privé (devoir, examen, corrigé) : fileUrl est déjà l'adresse du relais
  if (c.protege) return telecharger ? `${c.fileUrl}&dl=1` : c.fileUrl;
  const dernier = c.fileUrl.split('?')[0].split('/').pop();
  const aExtension = dernier.includes('.');
  if (aExtension && !telecharger) return c.fileUrl;
  const ext = (aExtension ? dernier.split('.').pop() : c.fileFormat || '').toLowerCase();
  const nom = (c.titre || 'document').replace(/[\\/:*?"<>|]/g, '-').trim() + (ext ? `.${ext}` : '');
  return `/api/fichier?url=${encodeURIComponent(c.fileUrl)}&nom=${encodeURIComponent(nom)}${telecharger ? '&dl=1' : ''}`;
}

/* ---------- PDF avec pdf.js ---------- */

function LecteurPdf({ url, relais, enUneFois = false }) {
  const zoneRef = useRef(null);
  const [doc, setDoc] = useState(null);
  const [echec, setEchec] = useState(false);
  const [zoom, setZoom] = useState(1);
  const [page, setPage] = useState(1);
  const [progression, setProgression] = useState(null); // % téléchargé (gros fichiers Drive)

  // Chargement du document
  useEffect(() => {
    let annule = false;
    let tache; // le composant est recréé à chaque document (key={url}) : états déjà remis à zéro
    (async () => {
      try {
        const pdfjs = await import("pdfjs-dist");
        // Worker copié dans /public : même version que le paquet (figée dans package.json)
        pdfjs.GlobalWorkerOptions.workerSrc = "/pdf.worker.min.mjs";
        // 1) lien direct ; 2) si Cloudinary bloque la lecture depuis le site, passage par notre relais
        let d;
        try {
          // enUneFois : un seul téléchargement au lieu de dizaines de petites requêtes (fichiers Drive
          // passant par notre relais, où chaque requête coûte une vérification de session + Google)
          tache = pdfjs.getDocument({ url, ...(enUneFois && { disableRange: true, disableStream: false, disableAutoFetch: true }) });
          tache.onProgress = ({ loaded, total }) => { if (!annule && total) setProgression(Math.min(99, Math.round((loaded / total) * 100))); };
          d = await tache.promise;
        } catch (e) {
          // Fermé pendant le chargement, ou même adresse que le relais : inutile de retélécharger
          if (annule) return;
          if (url === relais) throw e;
          tache = pdfjs.getDocument({ url: relais, ...(enUneFois && { disableRange: true }) });
          d = await tache.promise;
        }
        if (!annule) setDoc(d);
      } catch (e) {
        console.error(e);
        if (!annule) setEchec(true);
      }
    })();
    return () => {
      annule = true;
      tache?.destroy();
    };
  }, [url, relais, enUneFois]);

  // Dessin des pages (redessinées à chaque zoom)
  useEffect(() => {
    if (!doc || !zoneRef.current) return;
    let annule = false;
    const zone = zoneRef.current;
    zone.innerHTML = "";
    const largeur = Math.min(zone.clientWidth - 48, 900);
    (async () => {
      for (let n = 1; n <= doc.numPages && !annule; n++) {
        const p = await doc.getPage(n);
        const base = p.getViewport({ scale: 1 });
        const echelle = (largeur / base.width) * zoom;
        const vue = p.getViewport({ scale: echelle * (window.devicePixelRatio || 1) });
        const canvas = document.createElement("canvas");
        canvas.width = vue.width;
        canvas.height = vue.height;
        canvas.style.width = `${base.width * echelle}px`;
        canvas.dataset.page = String(n);
        canvas.className = "block mx-auto mb-5 bg-white shadow-[0_10px_30px_rgba(15,44,76,0.15)]";
        if (annule) return;
        zone.appendChild(canvas);
        await p.render({ canvas, viewport: vue }).promise;
      }
    })().catch((e) => {
      // Normal quand on ferme le lecteur ou change de document pendant le dessin d'une page
      if (annule || e?.name === "RenderingCancelledException") return;
      console.error(e);
    });
    return () => { annule = true; };
  }, [doc, zoom]);

  // Numéro de la page visible
  useEffect(() => {
    const zone = zoneRef.current;
    if (!zone || !doc) return;
    const surDefilement = () => {
      const milieu = zone.scrollTop + zone.clientHeight / 3;
      const pages = [...zone.querySelectorAll("canvas")];
      const visible = pages.filter((c) => c.offsetTop <= milieu).pop();
      if (visible) setPage(Number(visible.dataset.page));
    };
    zone.addEventListener("scroll", surDefilement, { passive: true });
    return () => zone.removeEventListener("scroll", surDefilement);
  }, [doc]);

  if (echec) {
    // pdf.js n'a pas pu lire le fichier (fichier refusé par l'hébergeur, lien cassé, PDF abîmé…)
    return (
      <div className="h-full flex items-center justify-center p-6">
        <div className="bg-white border border-cpi-border rounded-2xl p-8 max-w-md text-center shadow-sm">
          <p className="font-display font-bold text-lg text-cpi-navy">Impossible d'afficher ce PDF ici</p>
          <p className="text-sm text-cpi-ink mt-2">Essayez de l'ouvrir dans un nouvel onglet ou de le télécharger.</p>
          <div className="flex flex-wrap justify-center gap-2 mt-5">
            <a href={relais} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 border border-cpi-border text-cpi-navy font-semibold text-sm px-4 py-2.5 rounded-lg hover:border-cpi-teal">
              <IconExternalLink size={17} /> Nouvel onglet
            </a>
            <a href={`${relais}&dl=1`} download target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 bg-cpi-teal text-white font-semibold text-sm px-4 py-2.5 rounded-lg hover:bg-[#15697b]">
              <IconDownload size={17} /> Télécharger
            </a>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="relative h-full">
      <div ref={zoneRef} className="h-full overflow-auto pt-6 pb-24 px-6" />
      {!doc && (
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-3">
          <div className="w-8 h-8 border-2 border-cpi-teal border-t-transparent rounded-full animate-spin" />
          {progression !== null && (
            <div className="w-48 text-center">
              <div className="h-1.5 rounded-full bg-cpi-border overflow-hidden">
                <div className="h-full bg-cpi-teal transition-[width]" style={{ width: `${progression}%` }} />
              </div>
              <p className="text-xs text-cpi-ink mt-1.5 tabular-nums">Chargement du document… {progression} %</p>
            </div>
          )}
        </div>
      )}
      {doc && (
        <div className="absolute bottom-5 left-1/2 -translate-x-1/2 flex items-center gap-1 bg-cpi-navy text-white rounded-full px-2 py-1.5 shadow-[0_10px_24px_rgba(15,44,76,0.3)] text-sm">
          <button type="button" aria-label="Dézoomer" onClick={() => setZoom((z) => Math.max(0.5, +(z - 0.25).toFixed(2)))} className="p-2 rounded-full hover:bg-white/10"><IconMinus size={16} /></button>
          <span className="w-14 text-center tabular-nums">{Math.round(zoom * 100)} %</span>
          <button type="button" aria-label="Zoomer" onClick={() => setZoom((z) => Math.min(3, +(z + 0.25).toFixed(2)))} className="p-2 rounded-full hover:bg-white/10"><IconPlus size={16} /></button>
          <span className="w-px h-5 bg-white/25 mx-1" />
          <span className="px-2 tabular-nums">Page {page} / {doc.numPages}</span>
          <span className="w-px h-5 bg-white/25 mx-1" />
          <button type="button" onClick={() => zoneRef.current?.parentElement?.requestFullscreen?.()} className="flex items-center gap-1.5 px-2 py-1.5 rounded-full hover:bg-white/10">
            <IconMaximize size={15} /> Plein écran
          </button>
        </div>
      )}
    </div>
  );
}

/* ---------- Fichier Google Drive (via notre relais) ---------- */

// Le fichier n'est jamais ouvert sur drive.google.com : seuls les comptes connectés du site
// peuvent le lire, même s'il est en « Accès limité » dans Drive (partagé avec le compte robot).
// protege : devoir, examen, corrigé → lu par notre relais (réservé aux comptes connectés, plus lent).
//   Sinon (cours, TD, TP) : aperçu de Google, quasi instantané, fichier partagé par lien.
// type : type du fichier enregistré à l'ajout de la ressource (driveType). S'il est connu, le
// lecteur télécharge tout de suite, sans demander d'abord au serveur de quel fichier il s'agit.
// onInfo : appelé avec les infos du fichier (utilisé par le formulaire d'ajout pour enregistrer le type).
export function LecteurDrive({ id, protege, type, onInfo }) {
  if (!protege) {
    return <iframe src={`https://drive.google.com/file/d/${id}/preview`} className="w-full h-full bg-white" allow="autoplay" title="Document Google Drive" />;
  }
  return <LecteurDriveProtege id={id} type={type} onInfo={onInfo} />;
}

function LecteurDriveProtege({ id, type, onInfo }) {
  const relais = `/api/fichier?drive=${encodeURIComponent(id)}`;
  const [info, setInfo] = useState(type ? { type } : null);
  const [erreur, setErreur] = useState(null);

  useEffect(() => {
    if (type) return;
    let annule = false;
    fetch(`${relais}&info=1`)
      .then(async (r) => {
        const d = await r.json().catch(() => ({}));
        if (annule) return;
        if (r.ok) { setInfo(d); onInfo?.(d); }
        else setErreur(d.robot ? `Ce fichier n'est pas encore partagé avec le site. Le professeur doit le partager (lecteur) avec : ${d.robot}` : "Fichier Drive indisponible pour le moment.");
      })
      .catch(() => { if (!annule) setErreur("Fichier Drive indisponible pour le moment."); });
    return () => { annule = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- onInfo change à chaque rendu du parent
  }, [relais, type]);

  if (erreur) {
    return (
      <div className="h-full flex items-center justify-center p-6">
        <div className="bg-white border border-cpi-border rounded-2xl p-8 max-w-md text-center shadow-sm">
          <p className="font-display font-bold text-lg text-cpi-navy">Document inaccessible</p>
          <p className="text-sm text-cpi-ink mt-2 break-words">{erreur}</p>
        </div>
      </div>
    );
  }
  if (!info) {
    return <div className="h-full flex items-center justify-center"><div className="w-8 h-8 border-2 border-cpi-teal border-t-transparent rounded-full animate-spin" /></div>;
  }
  if (info.type === "application/pdf") return <LecteurPdf key={relais} url={relais} relais={relais} enUneFois />;
  if (info.type?.startsWith("video/")) {
    return (
      <div className="h-full flex items-center justify-center p-6">
        <video src={relais} controls className="w-full max-w-5xl max-h-full rounded-xl bg-black" />
      </div>
    );
  }
  if (info.type?.startsWith("image/")) {
    return (
      <div className="h-full flex items-center justify-center p-6">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={relais} alt={info.nom || ""} className="max-w-full max-h-full object-contain rounded-lg shadow-lg bg-white" />
      </div>
    );
  }
  return (
    <div className="h-full flex items-center justify-center p-6">
      <div className="bg-white border border-cpi-border rounded-2xl p-8 max-w-md text-center shadow-sm">
        <span className="mx-auto w-16 h-16 rounded-2xl flex items-center justify-center bg-[#e6f4ea] text-[#137333]"><IconBrandGoogleDrive size={30} /></span>
        <p className="font-display font-bold text-lg text-cpi-navy mt-4">Aperçu non disponible</p>
        <p className="text-sm text-cpi-ink mt-2 break-words">{info.nom ? `${info.nom} : t` : "T"}éléchargez le fichier pour l'ouvrir.</p>
        <a href={`${relais}&dl=1`} className="mt-5 inline-flex items-center gap-2 bg-cpi-teal text-white font-semibold text-sm px-4 py-2.5 rounded-lg hover:bg-[#15697b]">
          <IconDownload size={17} /> Télécharger
        </a>
      </div>
    </div>
  );
}

/* ---------- Lecteur plein écran ---------- */

export default function LecteurDocument({ docs, index, onChange, onClose, sousTitre }) {
  const c = docs[index];

  // Échap pour fermer, flèches pour changer de document ; pas de défilement de la page derrière
  useEffect(() => {
    const touche = (e) => {
      if (e.key === "Escape") onClose();
      if (e.key === "ArrowRight" && index < docs.length - 1) onChange(index + 1);
      if (e.key === "ArrowLeft" && index > 0) onChange(index - 1);
    };
    document.addEventListener("keydown", touche);
    const ancien = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", touche);
      document.body.style.overflow = ancien;
    };
  }, [index, docs.length, onChange, onClose]);

  if (!c) return null;
  const fam = familleFichier(c);
  const format = (c.fileFormat || "").toLowerCase();
  const date = c.dateCreation?.toDate?.()?.toLocaleDateString("fr-FR");

  let contenu;
  if (c.sourceType === "drive" && c.driveId) {
    contenu = <LecteurDrive key={c.driveId} id={c.driveId} protege={c.driveProtege} type={c.driveType} />;
  } else if (c.sourceType === "youtube" && c.youtubeId) {
    contenu = (
      <div className="h-full flex items-center justify-center p-6">
        <iframe
          src={`https://www.youtube.com/embed/${c.youtubeId}`}
          className="w-full max-w-5xl aspect-video rounded-xl bg-black"
          allowFullScreen
          title={c.titre}
        />
      </div>
    );
  } else if (c.fileUrl && format === "pdf") {
    contenu = <LecteurPdf key={c.fileUrl} url={c.fileUrl} relais={c.protege ? c.fileUrl : `/api/fichier?url=${encodeURIComponent(c.fileUrl)}&nom=document.pdf`} />;
  } else if (c.fileUrl && IMAGES.includes(format)) {
    contenu = (
      <div className="h-full flex items-center justify-center p-6">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={c.fileUrl} alt={c.titre} className="max-w-full max-h-full object-contain rounded-lg shadow-lg bg-white" />
      </div>
    );
  } else {
    const Icon = fam.icon;
    contenu = (
      <div className="h-full flex items-center justify-center p-6">
        <div className="bg-white border border-cpi-border rounded-2xl p-8 max-w-md text-center shadow-sm">
          <span className={`mx-auto w-16 h-16 rounded-2xl flex items-center justify-center ${fam.cls}`}><Icon size={30} /></span>
          <p className="font-display font-bold text-lg text-cpi-navy mt-4">Aperçu non disponible</p>
          <p className="text-sm text-cpi-ink mt-2">
            {fam.cle === "cao"
              ? `Fichier ${fam.label} : téléchargez-le puis ouvrez-le dans votre logiciel de CAO.`
              : `Ce format (${fam.label}) ne s'affiche pas dans le navigateur. Téléchargez-le pour l'ouvrir.`}
          </p>
          {c.fileUrl && (
            <a href={lienFichier(c, true)} download target="_blank" rel="noopener noreferrer"
              className="inline-flex items-center gap-2 mt-5 bg-cpi-teal text-white font-semibold text-sm px-5 py-2.5 rounded-lg hover:bg-[#15697b]">
              <IconDownload size={18} /> Télécharger
            </a>
          )}
        </div>
      </div>
    );
  }

  return (
    <div role="dialog" aria-modal="true" aria-label={c.titre} className="fixed inset-0 z-[70] flex flex-col bg-[#e3e9ef]">
      {/* Barre du haut */}
      <div className="bg-cpi-navy text-white flex items-center gap-4 px-4 md:px-6 py-3">
        <button type="button" onClick={onClose} className="hidden md:flex items-center gap-2 text-sm text-white/80 hover:text-white pr-4 border-r border-white/20">
          <IconArrowLeft size={17} /> Retour
        </button>
        <div className="flex-1 min-w-0">
          <p className="font-display font-bold text-base md:text-lg truncate">{c.titre}</p>
          <p className="text-xs text-white/70 truncate">
            {sousTitre}{c.profNom ? ` · ${c.profNom}` : ""}{date ? ` · ${date}` : ""}
          </p>
        </div>
        {lienFichier(c) && (
          <>
            <a href={lienFichier(c)} target="_blank" rel="noopener noreferrer" className="hidden sm:inline-flex items-center gap-2 text-sm font-semibold px-3.5 py-2 rounded-lg border border-white/25 hover:bg-white/10">
              <IconExternalLink size={17} /> Nouvel onglet
            </a>
            <a href={lienFichier(c, true)} download target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 text-sm font-semibold px-3.5 py-2 rounded-lg bg-cpi-teal hover:bg-[#15697b]">
              <IconDownload size={17} /> <span className="hidden sm:inline">Télécharger</span>
            </a>
          </>
        )}
        <button type="button" onClick={onClose} aria-label="Fermer" className="p-2 rounded-lg border border-white/25 hover:bg-white/10"><IconX size={18} /></button>
      </div>

      <div className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-[300px_1fr]">
        {/* Documents de la même sélection */}
        <nav className="hidden lg:block bg-white border-r border-cpi-border overflow-y-auto p-3">
          <p className="text-[0.7rem] font-semibold uppercase tracking-wider text-cpi-ink/70 px-2 py-2">
            {docs.length} document{docs.length > 1 ? "s" : ""}
          </p>
          {docs.map((d, i) => {
            const f = familleFichier(d);
            const Icon = f.icon;
            return (
              <button key={d.id} type="button" onClick={() => onChange(i)}
                className={`w-full flex items-center gap-3 p-2.5 rounded-xl text-left text-sm transition-colors ${
                  i === index ? "bg-[#efeefc] shadow-[inset_3px_0_0_#6f63d0]" : "hover:bg-cpi-bg"
                }`}>
                <span className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 ${f.cls}`}><Icon size={18} /></span>
                <span className="min-w-0">
                  <span className="block text-cpi-navy font-medium leading-snug">{d.titre}</span>
                  <span className="block text-[0.7rem] text-cpi-ink mt-0.5">{f.label}</span>
                </span>
              </button>
            );
          })}
        </nav>

        <div className="relative min-h-0">
          {contenu}
          {index > 0 && (
            <button type="button" aria-label="Document précédent" onClick={() => onChange(index - 1)}
              className="absolute left-4 top-1/2 -translate-y-1/2 w-11 h-11 rounded-full bg-white border border-cpi-border shadow flex items-center justify-center text-cpi-navy hover:text-cpi-teal">
              <IconChevronLeft size={22} />
            </button>
          )}
          {index < docs.length - 1 && (
            <button type="button" aria-label="Document suivant" onClick={() => onChange(index + 1)}
              className="absolute right-4 top-1/2 -translate-y-1/2 w-11 h-11 rounded-full bg-white border border-cpi-border shadow flex items-center justify-center text-cpi-navy hover:text-cpi-teal">
              <IconChevronRight size={22} />
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
