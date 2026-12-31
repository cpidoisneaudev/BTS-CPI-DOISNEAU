'use client';

// Outils d'édition d'un projet (repris tels quels de l'ancienne fiche /projet/[id]) :
// ajout de ressource, édition du contenu (cahier des charges, conception, vidéos, photos, infos), lecteur YouTube.

import { useEffect, useState, useRef } from 'react';
import { useRouter, useParams } from 'next/navigation';
import {
  doc, getDoc, updateDoc, collection, onSnapshot, addDoc, deleteDoc,
  serverTimestamp, orderBy, query
} from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { useAuth } from '@/lib/AuthContext';

function useIsMobile() {
  const [v, setV] = useState(false);
  useEffect(() => {
    const c = () => setV(window.innerWidth < 768);
    c(); window.addEventListener('resize', c);
    return () => window.removeEventListener('resize', c);
  }, []);
  return v;
}

export function getYouTubeId(url) {
  if (!url) return null;
  const m = url.match(/(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/embed\/)([^&\n?#]+)/);
  return m ? m[1] : null;
}

function typeBadge(type) {
  if (type === 'Prototypage')       return { bg: 'rgba(27,127,149,0.25)', color: '#1b7f95', border: 'rgba(27,127,149,0.5)' };
  if (type === 'Collaboratif CPRP') return { bg: 'rgba(224,123,57,0.25)', color: '#c8621e', border: 'rgba(224,123,57,0.5)' };
  if (type === 'Projet final')      return { bg: 'rgba(157,149,232,0.25)', color: '#6f63d0', border: 'rgba(157,149,232,0.5)' };
  return { bg: 'rgba(27,127,149,0.2)', color: '#1b7f95', border: 'rgba(27,127,149,0.4)' };
}

// ── YouTube Viewer ─────────────────────────────────────────────────────────────
export function YouTubeViewer({ url, titre, onClose }) {
  const ytId = getYouTubeId(url);
  return (
    <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.95)', zIndex: 400, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: 16 }}>
      <div style={{ width: '100%', maxWidth: 900, display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
        <p style={{ color: '#0f2c4c', fontSize: 14, fontWeight: 600, flex: 1, marginRight: 12, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{titre}</p>
        <button onClick={onClose} style={{ width: 36, height: 36, borderRadius: 8, background: '#d3dce5', border: '1px solid #c5d2df', color: '#0f2c4c', fontSize: 18, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>✕</button>
      </div>
      <div style={{ width: '100%', maxWidth: 900, background: '#000', borderRadius: 12, overflow: 'hidden' }}>
        <div style={{ position: 'relative', paddingBottom: '56.25%', height: 0 }}>
          <iframe src={`https://www.youtube.com/embed/${ytId}?autoplay=1`} allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowFullScreen style={{ position: 'absolute', top: 0, left: 0, width: '100%', height: '100%', border: 'none' }} />
        </div>
      </div>
    </div>
  );
}

// ── Carousel Photos ────────────────────────────────────────────────────────────
function CarouselPhotos({ photos, onPhotoClick }) {
  const [idx, setIdx] = useState(0);
  if (!photos || photos.length === 0) return null;
  const prev = () => setIdx(i => (i - 1 + photos.length) % photos.length);
  const next = () => setIdx(i => (i + 1) % photos.length);
  const photo = photos[idx];
  return (
    <div style={{ position: 'relative', borderRadius: 10, overflow: 'hidden', background: '#e8eef4', aspectRatio: '16/9' }}>
      <img
        src={typeof photo === 'string' ? photo : photo.url}
        alt={typeof photo === 'string' ? '' : (photo.caption || '')}
        style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block', cursor: 'pointer' }}
        onClick={() => onPhotoClick && onPhotoClick(typeof photo === 'string' ? photo : photo.url)}
      />
      {photos.length > 1 && (
        <>
          {/* Flèches */}
          <button onClick={prev} style={{ position: 'absolute', left: 8, top: '50%', transform: 'translateY(-50%)', width: 32, height: 32, borderRadius: '50%', background: 'rgba(0,0,0,0.6)', border: '1px solid rgba(255,255,255,0.2)', color: '#fff', fontSize: 14, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', backdropFilter: 'blur(4px)' }}>‹</button>
          <button onClick={next} style={{ position: 'absolute', right: 8, top: '50%', transform: 'translateY(-50%)', width: 32, height: 32, borderRadius: '50%', background: 'rgba(0,0,0,0.6)', border: '1px solid rgba(255,255,255,0.2)', color: '#fff', fontSize: 14, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', backdropFilter: 'blur(4px)' }}>›</button>
          {/* Dots */}
          <div style={{ position: 'absolute', bottom: 10, left: 0, right: 0, display: 'flex', justifyContent: 'center', gap: 5 }}>
            {photos.map((_, i) => (
              <div key={i} onClick={() => setIdx(i)} style={{ width: i === idx ? 18 : 6, height: 6, borderRadius: 3, background: i === idx ? '#fff' : 'rgba(255,255,255,0.4)', cursor: 'pointer', transition: 'all 0.2s' }} />
            ))}
          </div>
          {/* Compteur */}
          <div style={{ position: 'absolute', top: 8, right: 8, background: 'rgba(0,0,0,0.6)', borderRadius: 99, padding: '2px 8px', fontSize: 11, color: '#fff', backdropFilter: 'blur(4px)' }}>
            {idx + 1}/{photos.length}
          </div>
        </>
      )}
    </div>
  );
}

// ── Carousel Vidéos ────────────────────────────────────────────────────────────
function CarouselVideos({ videos, onPlay }) {
  const [idx, setIdx] = useState(0);
  if (!videos || videos.length === 0) return (
    <div style={{ textAlign: 'center', padding: '40px 0', color: '#6a7b8d' }}>
      <div style={{ fontSize: 32, marginBottom: 8 }}>🎬</div>
      <p style={{ fontSize: 13 }}>Aucune vidéo de réalisation disponible.</p>
    </div>
  );
  const prev = () => setIdx(i => (i - 1 + videos.length) % videos.length);
  const next = () => setIdx(i => (i + 1) % videos.length);
  const vid = videos[idx];
  const ytId = getYouTubeId(vid.url || vid.youtubeUrl);
  return (
    <div>
      {/* Vidéo principale */}
      <div style={{ position: 'relative', borderRadius: 12, overflow: 'hidden', cursor: 'pointer', marginBottom: 14 }} onClick={() => onPlay(vid)}>
        <img src={`https://img.youtube.com/vi/${ytId}/mqdefault.jpg`} alt={vid.titre} style={{ width: '100%', aspectRatio: '16/9', objectFit: 'cover', display: 'block' }} />
        <div style={{ position: 'absolute', inset: 0, background: 'rgba(0,0,0,0.35)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <div style={{ width: 56, height: 56, borderRadius: '50%', background: '#ff0000cc', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 20 }}>▶</div>
        </div>
        <div style={{ position: 'absolute', bottom: 0, left: 0, right: 0, padding: '24px 16px 12px', background: 'linear-gradient(transparent,rgba(0,0,0,0.85))' }}>
          <p style={{ color: '#fff', fontSize: 14, fontWeight: 600 }}>{vid.titre}</p>
        </div>
        {videos.length > 1 && (
          <>
            <button onClick={e => { e.stopPropagation(); prev(); }} style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', width: 36, height: 36, borderRadius: '50%', background: 'rgba(0,0,0,0.65)', border: '1px solid rgba(255,255,255,0.2)', color: '#fff', fontSize: 16, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>‹</button>
            <button onClick={e => { e.stopPropagation(); next(); }} style={{ position: 'absolute', right: 10, top: '50%', transform: 'translateY(-50%)', width: 36, height: 36, borderRadius: '50%', background: 'rgba(0,0,0,0.65)', border: '1px solid rgba(255,255,255,0.2)', color: '#fff', fontSize: 16, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>›</button>
          </>
        )}
      </div>
      {/* Miniatures */}
      {videos.length > 1 && (
        <div style={{ display: 'flex', gap: 8, overflowX: 'auto', paddingBottom: 4 }}>
          {videos.map((v, i) => {
            const id = getYouTubeId(v.url || v.youtubeUrl);
            return (
              <div key={i} onClick={() => setIdx(i)} style={{ flexShrink: 0, width: 100, borderRadius: 8, overflow: 'hidden', border: `2px solid ${i === idx ? '#1b7f95' : 'transparent'}`, cursor: 'pointer', position: 'relative' }}>
                <img src={`https://img.youtube.com/vi/${id}/mqdefault.jpg`} alt={v.titre} style={{ width: '100%', aspectRatio: '16/9', objectFit: 'cover', display: 'block' }} />
                <div style={{ position: 'absolute', inset: 0, background: 'rgba(0,0,0,0.3)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <div style={{ width: 20, height: 20, borderRadius: '50%', background: 'rgba(255,0,0,0.8)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 8 }}>▶</div>
                </div>
              </div>
            );
          })}
        </div>
      )}
      {/* Compteur */}
      {videos.length > 1 && (
        <div style={{ textAlign: 'center', marginTop: 8, fontSize: 12, color: '#6a7b8d' }}>{idx + 1} / {videos.length} vidéos</div>
      )}
    </div>
  );
}

// ── Éditeur Riche simple ───────────────────────────────────────────────────────
// Mise en forme commune à l'éditeur et à l'affichage (tableaux, listes, titres)
export const STYLE_RICHE =
  '[&_table]:w-full [&_table]:border-collapse [&_table]:my-3 [&_th]:border [&_th]:border-[#c5d2df] [&_th]:bg-[#eef3f8] ' +
  '[&_th]:px-2.5 [&_th]:py-1.5 [&_th]:text-left [&_th]:font-semibold [&_th]:text-[#0f2c4c] [&_td]:border [&_td]:border-[#c5d2df] ' +
  '[&_td]:px-2.5 [&_td]:py-1.5 [&_td]:align-top [&_ul]:list-disc [&_ul]:pl-5 [&_ol]:list-decimal [&_ol]:pl-5 ' +
  '[&_h2]:text-base [&_h2]:font-bold [&_h2]:text-[#0f2c4c] [&_h2]:mt-3 [&_h3]:font-semibold [&_h3]:text-[#0f2c4c] [&_h3]:mt-2 [&_p]:my-1';

// Ligne vide d'un tableau, avec autant de cellules que la ligne modèle
const ligneVide = (modele) => {
  const tr = document.createElement('tr');
  for (let i = 0; i < modele.children.length; i++) {
    const td = document.createElement('td');
    td.innerHTML = '<br>';
    tr.appendChild(td);
  }
  return tr;
};

// Bouton de la barre d'outils. onMouseDown + preventDefault : le clic ne fait pas perdre la sélection dans le texte
function Btn({ onClick, title, children, style }) {
  return (
    <button type="button" title={title} onMouseDown={(e) => e.preventDefault()} onClick={onClick}
      style={{ padding: '4px 10px', borderRadius: 6, border: '1px solid #c5d2df', background: '#d3dce5', color: '#4b5d70', fontSize: 12, cursor: 'pointer', ...style }}>
      {children}
    </button>
  );
}

// Collage depuis Word, Excel ou une page web : on ne garde que la structure (titres, gras, listes, tableaux)
// et on jette les styles, classes et balises Word (mso, o:p, span, font…) qui cassaient la mise en page.
const BALISES_OK = new Set(['P', 'BR', 'B', 'STRONG', 'I', 'EM', 'U', 'H2', 'H3', 'UL', 'OL', 'LI', 'TABLE', 'THEAD', 'TBODY', 'TR', 'TH', 'TD']);
const STRUCTURE_TABLEAU = new Set(['TABLE', 'THEAD', 'TBODY', 'TR']);
export function nettoyerHTML(html) {
  const doc = new DOMParser().parseFromString(html, 'text/html');
  const sortie = document.createElement('div');
  const copier = (src, dest) => {
    src.childNodes.forEach((n) => {
      if (n.nodeType === 3) {
        if ((dest === sortie || STRUCTURE_TABLEAU.has(dest.tagName)) && !n.textContent.trim()) return;
        dest.appendChild(document.createTextNode(n.textContent.replace(/[\r\n\t ]+/g, ' ')));
        return;
      }
      if (n.nodeType !== 1) return; // commentaires Word
      const tag = n.tagName;
      if (['STYLE', 'SCRIPT', 'META', 'TITLE', 'LINK'].includes(tag) || tag.includes(':')) return;
      if (BALISES_OK.has(tag)) {
        const el = document.createElement(tag === 'B' ? 'STRONG' : tag);
        ['colspan', 'rowspan'].forEach((a) => { if (n.getAttribute(a)) el.setAttribute(a, n.getAttribute(a)); });
        copier(n, el);
        dest.appendChild(el);
      } else copier(n, dest); // span, font, div… : on garde seulement le contenu
    });
  };
  copier(doc.body, sortie);
  // Paragraphes vides laissés par Word (<o:p>&nbsp;</o:p>)
  sortie.querySelectorAll('p').forEach((p) => { if (!p.textContent.trim() && !p.querySelector('br, table')) p.remove(); });
  // Word met chaque case dans un <p> : on l'enlève pour des lignes compactes
  sortie.querySelectorAll('td > p:only-child, th > p:only-child').forEach((p) => p.replaceWith(...p.childNodes));
  // Tableau sans en-tête (cas de Word) : la 1re ligne devient l'en-tête
  sortie.querySelectorAll('table').forEach((t) => {
    if (t.querySelector('th')) return;
    const tr = t.querySelector('tr');
    if (!tr || t.querySelectorAll('tr').length < 2) return;
    const thead = document.createElement('thead');
    const ligne = document.createElement('tr');
    [...tr.children].forEach((td) => {
      const th = document.createElement('th');
      th.innerHTML = td.innerHTML.replace(/<\/?strong>/g, '');
      ['colspan', 'rowspan'].forEach((a) => { if (td.getAttribute(a)) th.setAttribute(a, td.getAttribute(a)); });
      ligne.appendChild(th);
    });
    thead.appendChild(ligne);
    tr.remove();
    t.prepend(thead);
  });
  return sortie.innerHTML;
}

function RichEditor({ value, onChange }) {
  const ref = useRef(null);
  // Contenu chargé une seule fois : le réécrire à chaque frappe ferait sauter le curseur et casserait les tableaux
  useEffect(() => {
    if (ref.current) ref.current.innerHTML = value || '';
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const sync = () => onChange(ref.current?.innerHTML || '');
  const exec = (cmd, val = null) => { ref.current?.focus(); document.execCommand(cmd, false, val); sync(); };
  const coller = (e) => {
    const html = e.clipboardData?.getData('text/html');
    if (!html) return; // texte brut : collage normal
    e.preventDefault();
    exec('insertHTML', nettoyerHTML(html));
  };

  // Cellule où se trouve le curseur (pour ajouter ou retirer une ligne)
  const celluleCourante = () => {
    const n = window.getSelection()?.anchorNode;
    const el = n?.nodeType === 1 ? n : n?.parentElement;
    return el && ref.current?.contains(el) ? el.closest('td,th') : null;
  };

  const insererTableau = () => {
    const lignes = parseInt(prompt('Nombre de lignes (sans la ligne d\'en-tête) ?', '3'), 10);
    const colonnes = parseInt(prompt('Nombre de colonnes ?', '3'), 10);
    if (!(lignes > 0 && lignes <= 30 && colonnes > 0 && colonnes <= 8)) return;
    const th = Array.from({ length: colonnes }, (_, i) => `<th>Colonne ${i + 1}</th>`).join('');
    const td = '<tr>' + '<td><br></td>'.repeat(colonnes) + '</tr>';
    exec('insertHTML', `<table><thead><tr>${th}</tr></thead><tbody>${td.repeat(lignes)}</tbody></table><p><br></p>`);
  };
  const ajouterLigne = () => {
    const c = celluleCourante();
    if (!c) return alert('Placez d\'abord le curseur dans une cellule du tableau.');
    const tr = c.closest('tr');
    const nouvelle = ligneVide(tr);
    if (tr.parentElement.tagName === 'THEAD') tr.closest('table').querySelector('tbody')?.prepend(nouvelle);
    else tr.after(nouvelle);
    sync();
  };
  const supprimerLigne = () => {
    const c = celluleCourante();
    if (!c) return alert('Placez d\'abord le curseur dans une cellule du tableau.');
    const tr = c.closest('tr');
    const table = tr.closest('table');
    tr.remove();
    if (!table.querySelector('tbody tr')) table.remove();
    sync();
  };

  return (
    <div style={{ border: '1px solid #c5d2df', borderRadius: 10, overflow: 'hidden', background: '#e8eef4' }}>
      {/* Toolbar */}
      <div style={{ display: 'flex', gap: 4, padding: '8px 10px', borderBottom: '1px solid #d3dce5', background: '#ffffff', flexWrap: 'wrap' }}>
        <Btn onClick={() => exec('bold')} title="Gras"><b>G</b></Btn>
        <Btn onClick={() => exec('italic')} title="Italique"><i>I</i></Btn>
        <Btn onClick={() => exec('underline')} title="Souligné"><u>U</u></Btn>
        <div style={{ width: 1, background: '#c5d2df', margin: '0 4px' }} />
        <Btn onClick={() => exec('formatBlock', 'h2')} title="Titre">H2</Btn>
        <Btn onClick={() => exec('formatBlock', 'h3')} title="Sous-titre">H3</Btn>
        <Btn onClick={() => exec('formatBlock', 'p')} title="Paragraphe">¶</Btn>
        <div style={{ width: 1, background: '#c5d2df', margin: '0 4px' }} />
        <Btn onClick={() => exec('insertUnorderedList')} title="Liste à puces">• Liste</Btn>
        <Btn onClick={() => exec('insertOrderedList')} title="Liste numérotée">1. Liste</Btn>
        <div style={{ width: 1, background: '#c5d2df', margin: '0 4px' }} />
        <Btn onClick={insererTableau} title="Insérer un tableau à l'endroit du curseur">▦ Tableau</Btn>
        <Btn onClick={ajouterLigne} title="Ajouter une ligne sous la ligne du curseur">+ Ligne</Btn>
        <Btn onClick={supprimerLigne} title="Supprimer la ligne du curseur">− Ligne</Btn>
        <div style={{ width: 1, background: '#c5d2df', margin: '0 4px' }} />
        <Btn onClick={() => exec('removeFormat')} title="Retirer la mise en forme" style={{ color: '#cf222e' }}>✕ Format</Btn>
      </div>
      {/* Zone édition */}
      <div
        ref={ref}
        contentEditable
        suppressContentEditableWarning
        onInput={sync}
        onPaste={coller}
        className={STYLE_RICHE}
        style={{ padding: 16, minHeight: 200, color: '#0f2c4c', fontSize: 13, lineHeight: 1.8, outline: 'none', background: '#fff' }}
      />
    </div>
  );
}

// ── Affichage HTML riche ───────────────────────────────────────────────────────
export function RichContent({ html }) {
  if (!html) return null;
  return (
    <div
      dangerouslySetInnerHTML={{ __html: html }}
      className={`${STYLE_RICHE} overflow-x-auto`}
      style={{ fontSize: 13, color: '#34475a', lineHeight: 1.8 }}
    />
  );
}

// ── Modal ajout ressource classique ───────────────────────────────────────────
export function FormAjoutRessource({ projetId, user, userData, onClose }) {
  const [form, setForm] = useState({ titre: '', type: 'pdf', url: '', duree: '', pages: '', niveau: 'Débutant' });
  const [uploading, setUploading] = useState(false);

  const handleUpload = async (file) => {
    if (!file) return;
    setUploading(true);
    try {
      const fd = new FormData(); fd.append('file', file);
      const res = await fetch('/api/ressource/upload', { method: 'POST', body: fd });
      const data = await res.json();
      setForm(p => ({ ...p, url: data.url }));
    } catch { alert('Erreur upload'); }
    finally { setUploading(false); }
  };

  const handleSubmit = async () => {
    if (!form.titre.trim() || !form.url.trim()) { alert('Titre et fichier requis'); return; }
    setUploading(true);
    try {
      await addDoc(collection(db, 'projets', projetId, 'ressources'), {
        titre: form.titre.trim(), type: form.type, url: form.url,
        niveau: form.niveau, duree: form.duree, pages: form.pages,
        profId: user.uid, profNom: `${userData.prenom} ${userData.nom}`,
        createdAt: serverTimestamp(),
      });
      onClose();
    } catch (e) { console.error(e); alert('Erreur'); }
    finally { setUploading(false); }
  };

  const inp = { width: '100%', padding: '8px 12px', background: '#e8eef4', border: '1px solid #c5d2df', borderRadius: 8, color: '#0f2c4c', fontSize: 13, outline: 'none', boxSizing: 'border-box' };

  return (
    <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.85)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 300, padding: 16 }}>
      <div style={{ background: '#ffffff', border: '1px solid #d3dce5', borderRadius: 14, width: '100%', maxWidth: 460, maxHeight: '90vh', overflowY: 'auto' }}>
        <div style={{ position: 'sticky', top: 0, background: '#ffffff', borderBottom: '1px solid #d3dce5', padding: '14px 18px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <h3 style={{ color: '#0f2c4c', fontSize: 14, fontWeight: 600 }}>Ajouter une ressource</h3>
          <button onClick={onClose} style={{ background: 'none', border: 'none', color: '#4b5d70', fontSize: 18, cursor: 'pointer' }}>✕</button>
        </div>
        <div style={{ padding: 18, display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div>
            <label style={{ fontSize: 12, color: '#4b5d70', display: 'block', marginBottom: 5 }}>Titre *</label>
            <input style={inp} value={form.titre} onChange={e => setForm(p => ({ ...p, titre: e.target.value }))} placeholder="Ex: Dossier technique" />
          </div>
          <div>
            <label style={{ fontSize: 12, color: '#4b5d70', display: 'block', marginBottom: 5 }}>Type *</label>
            <div style={{ display: 'flex', gap: 8 }}>
              {['pdf', 'youtube', 'zip'].map(t => (
                <button key={t} onClick={() => setForm(p => ({ ...p, type: t, url: '' }))}
                  style={{ flex: 1, padding: '7px 4px', borderRadius: 8, fontSize: 12, cursor: 'pointer', background: form.type === t ? '#1b7f95' : '#d3dce5', border: `1px solid ${form.type === t ? '#1b7f95' : '#c5d2df'}`, color: form.type === t ? '#fff' : '#4b5d70' }}>
                  {t === 'pdf' ? '📄 PDF' : t === 'youtube' ? '▶ YouTube' : '📦 ZIP'}
                </button>
              ))}
            </div>
          </div>
          {form.type === 'youtube' ? (
            <div>
              <label style={{ fontSize: 12, color: '#4b5d70', display: 'block', marginBottom: 5 }}>URL YouTube *</label>
              <input style={inp} value={form.url} onChange={e => setForm(p => ({ ...p, url: e.target.value }))} placeholder="https://youtube.com/watch?v=..." />
            </div>
          ) : (
            <div>
              <label style={{ fontSize: 12, color: '#4b5d70', display: 'block', marginBottom: 5 }}>Fichier *</label>
              <label style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '8px 12px', background: '#e8eef4', border: '1px solid #c5d2df', borderRadius: 8, cursor: 'pointer' }}>
                <span style={{ fontSize: 13, color: form.url ? '#1a7f37' : '#4b5d70' }}>
                  {uploading ? 'Upload...' : form.url ? '✓ Fichier chargé' : `Choisir un ${form.type.toUpperCase()}`}
                </span>
                <input type="file" accept={form.type === 'pdf' ? '.pdf' : '.zip,.rar,.7z,.sldprt,.sldasm,.CATPart,.CATProduct'} onChange={e => handleUpload(e.target.files?.[0])} disabled={uploading} style={{ display: 'none' }} />
              </label>
            </div>
          )}
          <div style={{ display: 'flex', gap: 10 }}>
            <button onClick={onClose} style={{ flex: 1, padding: 9, borderRadius: 8, background: '#d3dce5', border: '1px solid #c5d2df', color: '#34475a', fontSize: 13, cursor: 'pointer' }}>Annuler</button>
            <button onClick={handleSubmit} disabled={uploading} style={{ flex: 1, padding: 9, borderRadius: 8, background: uploading ? '#dbe8f5' : '#1b7f95', border: 'none', color: '#fff', fontSize: 13, fontWeight: 600, cursor: uploading ? 'wait' : 'pointer' }}>
              {uploading ? 'Ajout...' : 'Ajouter'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

// ── Modal Édition Contenu (PROF) ───────────────────────────────────────────────
export function ModalEditionContenu({ projet, projetId, user, userData, onClose, onSaved }) {
  const [tab, setTab] = useState('cahier');
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);

  // États des champs
  const [cahier, setCahier] = useState(projet.cahierDesCharges || '');
  const [tests, setTests] = useState(projet.testsResultats || '');

  // Conception — étapes
  const [etapes, setEtapes] = useState(
    projet.conceptionEtapes?.length > 0 ? projet.conceptionEtapes : []
  );
  const [newEtape, setNewEtape] = useState({ titre: '', description: '', fichierUrl: '', fichierNom: '' });
  const [uploadingEtape, setUploadingEtape] = useState(false);

  // Réalisation — vidéos
  const [videos, setVideos] = useState(
    projet.realisationVideos?.length > 0 ? projet.realisationVideos : []
  );
  const [newVideo, setNewVideo] = useState({ titre: '', youtubeUrl: '' });

  // Photos du hero (carousel)
  const [photos, setPhotos] = useState(
    projet.photos?.length > 0 ? projet.photos : (projet.image ? [{ url: projet.image, caption: '' }] : [])
  );
  const [uploadingPhoto, setUploadingPhoto] = useState(false);

  // Infos générales
  const [infos, setInfos] = useState({
    description: projet.description || '',
    duree: projet.duree || '',
    annee: projet.annee || '',
    groupe: projet.groupe || '',
    type: projet.type || 'Prototypage',
    niveau: projet.niveau || 'Intermédiaire',
    statut: projet.statut || 'publié',
    livrables: projet.livrables || [],
    travaux: projet.travaux || [],
  });
  const [newLivrable, setNewLivrable] = useState('');
  const [newTravail, setNewTravail] = useState('');
  const [uploadingImage, setUploadingImage] = useState(false);

  const setInfo = (k, v) => setInfos(p => ({ ...p, [k]: v }));

  const addLivrable = () => {
    if (!newLivrable.trim()) return;
    setInfo('livrables', [...infos.livrables, newLivrable.trim()]);
    setNewLivrable('');
  };
  const removeLivrable = (i) => setInfo('livrables', infos.livrables.filter((_, j) => j !== i));

  const addTravail = () => {
    if (!newTravail.trim()) return;
    setInfo('travaux', [...infos.travaux, newTravail.trim()]);
    setNewTravail('');
  };
  const removeTravail = (i) => setInfo('travaux', infos.travaux.filter((_, j) => j !== i));

  const handleUploadImagePrincipale = async (file) => {
    if (!file) return;
    setUploadingImage(true);
    try {
      const fd = new FormData(); fd.append('file', file);
      const res = await fetch('/api/ressource/upload', { method: 'POST', body: fd });
      const data = await res.json();
      // Met à jour la première photo (image principale)
      setPhotos(prev => {
        const updated = [...prev];
        if (updated.length > 0) updated[0] = { url: data.url, caption: '' };
        else updated.push({ url: data.url, caption: '' });
        return updated;
      });
    } catch { alert('Erreur upload image'); }
    finally { setUploadingImage(false); }
  };

  const inp = { width: '100%', padding: '8px 12px', background: '#e8eef4', border: '1px solid #c5d2df', borderRadius: 8, color: '#0f2c4c', fontSize: 13, outline: 'none', boxSizing: 'border-box' };

  // Upload photo
  const handleUploadPhoto = async (file) => {
    if (!file) return;
    setUploadingPhoto(true);
    try {
      const fd = new FormData(); fd.append('file', file);
      const res = await fetch('/api/ressource/upload', { method: 'POST', body: fd });
      const data = await res.json();
      setPhotos(p => [...p, { url: data.url, caption: file.name.replace(/\.[^.]+$/, '') }]);
    } catch { alert('Erreur upload photo'); }
    finally { setUploadingPhoto(false); }
  };

  // Upload fichier étape
  const handleUploadFichierEtape = async (file) => {
    if (!file) return;
    setUploadingEtape(true);
    try {
      const fd = new FormData(); fd.append('file', file);
      const res = await fetch('/api/ressource/upload', { method: 'POST', body: fd });
      const data = await res.json();
      setNewEtape(p => ({ ...p, fichierUrl: data.url, fichierNom: file.name }));
    } catch { alert('Erreur upload'); }
    finally { setUploadingEtape(false); }
  };

  const addEtape = () => {
    if (!newEtape.titre.trim()) return;
    setEtapes(p => [...p, { ...newEtape }]);
    setNewEtape({ titre: '', description: '', fichierUrl: '', fichierNom: '' });
  };

  const removeEtape = (i) => setEtapes(p => p.filter((_, j) => j !== i));

  const addVideo = () => {
    if (!newVideo.titre.trim() || !newVideo.youtubeUrl.trim()) return;
    setVideos(p => [...p, { ...newVideo }]);
    setNewVideo({ titre: '', youtubeUrl: '' });
  };

  const removeVideo = (i) => setVideos(p => p.filter((_, j) => j !== i));
  const removePhoto = (i) => setPhotos(p => p.filter((_, j) => j !== i));

  const handleSave = async () => {
    setSaving(true);
    try {
      await updateDoc(doc(db, 'projets', projetId), {
        description: infos.description,
        duree: infos.duree,
        annee: infos.annee,
        groupe: infos.groupe,
        type: infos.type,
        niveau: infos.niveau,
        statut: infos.statut,
        livrables: infos.livrables,
        travaux: infos.travaux,
        image: photos[0]?.url || projet.image || '',
        cahierDesCharges: cahier,
        testsResultats: tests,
        conceptionEtapes: etapes,
        realisationVideos: videos,
        photos: photos,
        updatedAt: serverTimestamp(),
      });
      onSaved();
      onClose();
    } catch (e) { console.error(e); alert('Erreur de sauvegarde'); }
    finally { setSaving(false); }
  };

  const TABS = [
    { id: 'infos',       label: '📝 Infos générales' },
    { id: 'cahier',      label: '📄 Cahier des charges' },
    { id: 'conception',  label: '⚙️ Conception' },
    { id: 'realisation', label: '🎬 Réalisation' },
    { id: 'tests',       label: '✅ Tests & Résultats' },
    { id: 'photos',      label: '🖼 Photos' },
  ];

  const TYPES = ['Prototypage', 'Collaboratif CPRP', 'Projet final'];
  const NIVEAUX = ['Débutant', 'Intermédiaire', 'Avancé'];
  const ANNEES = ['2022-2023', '2023-2024', '2024-2025', '2025-2026', '2026-2027'];
  const GROUPES = ['Groupe A', 'Groupe B', 'Groupe de 2', 'Groupe de 3', 'Groupe de 4', 'Groupe de 5', 'Binôme CPI / CPRP'];
  const typeColors = {
    'Prototypage':       { active: '#1b7f95', activeBg: 'rgba(27,127,149,0.2)', border: 'rgba(27,127,149,0.5)' },
    'Collaboratif CPRP': { active: '#c8621e', activeBg: 'rgba(224,123,57,0.2)',  border: 'rgba(224,123,57,0.5)' },
    'Projet final':      { active: '#6f63d0', activeBg: 'rgba(157,149,232,0.2)', border: 'rgba(157,149,232,0.5)' },
  };
  const niveauColors = { 'Débutant': '#1a7f37', 'Intermédiaire': '#9a6700', 'Avancé': '#cf222e' };

  return (
    <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.9)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 500, padding: 16 }}>
      <div style={{ background: '#ffffff', border: '1px solid #c5d2df', borderRadius: 16, width: '100%', maxWidth: 700, maxHeight: '92vh', display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>

        {/* Header */}
        <div style={{ padding: '16px 20px', borderBottom: '1px solid #d3dce5', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexShrink: 0 }}>
          <div>
            <h2 style={{ color: '#0f2c4c', fontSize: 15, fontWeight: 700, marginBottom: 2 }}>✏️ Éditer le contenu</h2>
            <p style={{ color: '#6a7b8d', fontSize: 12 }}>{projet.titre}</p>
          </div>
          <button onClick={onClose} style={{ width: 32, height: 32, borderRadius: 8, background: '#d3dce5', border: '1px solid #c5d2df', color: '#0f2c4c', fontSize: 16, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>✕</button>
        </div>

        {/* Tabs */}
        <div style={{ display: 'flex', gap: 0, borderBottom: '1px solid #d3dce5', overflowX: 'auto', flexShrink: 0, background: '#e8eef4' }}>
          {TABS.map(t => (
            <button key={t.id} onClick={() => setTab(t.id)}
              style={{ padding: '10px 14px', fontSize: 12, fontWeight: 500, background: 'none', border: 'none', cursor: 'pointer', color: tab === t.id ? '#0f2c4c' : '#6a7b8d', borderBottom: `2px solid ${tab === t.id ? '#1b7f95' : 'transparent'}`, whiteSpace: 'nowrap', transition: 'all 0.15s' }}>
              {t.label}
            </button>
          ))}
        </div>

        {/* Contenu scrollable */}
        <div style={{ flex: 1, overflowY: 'auto', padding: 20, display: 'flex', flexDirection: 'column', gap: 16 }}>

          {/* INFOS GÉNÉRALES */}
          {tab === 'infos' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
              <p style={{ fontSize: 12, color: '#4b5d70', marginBottom: -4 }}>Modifiez les informations de base du projet. Ces données alimentent la fiche projet et les filtres.</p>

              {/* Description */}
              <div>
                <label style={{ fontSize: 11, color: '#4b5d70', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.05em', display: 'block', marginBottom: 6 }}>Description / Résumé *</label>
                <textarea
                  value={infos.description}
                  onChange={e => setInfo('description', e.target.value)}
                  style={{ width: '100%', padding: '9px 12px', background: '#e8eef4', border: '1px solid #c5d2df', borderRadius: 8, color: '#0f2c4c', fontSize: 13, outline: 'none', boxSizing: 'border-box', minHeight: 90, resize: 'vertical', lineHeight: 1.6 }}
                  placeholder="Décrivez le projet, son contexte et ses objectifs..." />
              </div>

              {/* Type + Durée */}
              <div>
                <label style={{ fontSize: 11, color: '#4b5d70', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.05em', display: 'block', marginBottom: 8 }}>Type de projet</label>
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                  {TYPES.map(t => {
                    const c = typeColors[t];
                    return (
                      <button key={t} onClick={() => setInfo('type', t)}
                        style={{ padding: '7px 14px', borderRadius: 8, fontSize: 12, fontWeight: 600, cursor: 'pointer', border: `1px solid ${infos.type === t ? c.border : '#c5d2df'}`, background: infos.type === t ? c.activeBg : 'transparent', color: infos.type === t ? c.active : '#4b5d70' }}>
                        {t}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Année + Groupe + Durée */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 12 }}>
                <div>
                  <label style={{ fontSize: 11, color: '#4b5d70', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.05em', display: 'block', marginBottom: 6 }}>Année scolaire</label>
                  <select value={infos.annee} onChange={e => setInfo('annee', e.target.value)} style={{ width: '100%', padding: '8px 10px', background: '#e8eef4', border: '1px solid #c5d2df', borderRadius: 8, color: '#0f2c4c', fontSize: 12, outline: 'none' }}>
                    {ANNEES.map(a => <option key={a} value={a}>{a}</option>)}
                  </select>
                </div>
                <div>
                  <label style={{ fontSize: 11, color: '#4b5d70', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.05em', display: 'block', marginBottom: 6 }}>Groupe</label>
                  <select value={infos.groupe} onChange={e => setInfo('groupe', e.target.value)} style={{ width: '100%', padding: '8px 10px', background: '#e8eef4', border: '1px solid #c5d2df', borderRadius: 8, color: '#0f2c4c', fontSize: 12, outline: 'none' }}>
                    <option value="">-- Sélectionner --</option>
                    {GROUPES.map(g => <option key={g} value={g}>{g}</option>)}
                  </select>
                </div>
                <div>
                  <label style={{ fontSize: 11, color: '#4b5d70', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.05em', display: 'block', marginBottom: 6 }}>Durée</label>
                  <input value={infos.duree} onChange={e => setInfo('duree', e.target.value)} style={{ width: '100%', padding: '8px 10px', background: '#e8eef4', border: '1px solid #c5d2df', borderRadius: 8, color: '#0f2c4c', fontSize: 12, outline: 'none', boxSizing: 'border-box' }} placeholder="Ex: 6 semaines" />
                </div>
              </div>

              {/* Niveau + Statut */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                <div>
                  <label style={{ fontSize: 11, color: '#4b5d70', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.05em', display: 'block', marginBottom: 8 }}>Niveau</label>
                  <div style={{ display: 'flex', gap: 6 }}>
                    {NIVEAUX.map(n => (
                      <button key={n} onClick={() => setInfo('niveau', n)}
                        style={{ flex: 1, padding: '7px 4px', borderRadius: 8, fontSize: 11, fontWeight: 600, cursor: 'pointer', border: `1px solid ${infos.niveau === n ? niveauColors[n] + '88' : '#c5d2df'}`, background: infos.niveau === n ? niveauColors[n] + '22' : 'transparent', color: infos.niveau === n ? niveauColors[n] : '#4b5d70' }}>
                        {n}
                      </button>
                    ))}
                  </div>
                </div>
                <div>
                  <label style={{ fontSize: 11, color: '#4b5d70', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.05em', display: 'block', marginBottom: 8 }}>Visibilité</label>
                  <div style={{ display: 'flex', gap: 6 }}>
                    {[{ v: 'publié', label: '✅ Publié', color: '#1a7f37' }, { v: 'brouillon', label: '🔒 Brouillon', color: '#4b5d70' }].map(({ v, label, color }) => (
                      <button key={v} onClick={() => setInfo('statut', v)}
                        style={{ flex: 1, padding: '7px 4px', borderRadius: 8, fontSize: 11, fontWeight: 600, cursor: 'pointer', border: `1px solid ${infos.statut === v ? color + '88' : '#c5d2df'}`, background: infos.statut === v ? color + '22' : 'transparent', color: infos.statut === v ? color : '#4b5d70' }}>
                        {label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Livrables (Objectifs) */}
              <div>
                <label style={{ fontSize: 11, color: '#4b5d70', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.05em', display: 'block', marginBottom: 8 }}>Livrables attendus <span style={{ color: '#6a7b8d', fontWeight: 400, textTransform: 'none', fontSize: 11 }}>(= Objectifs affichés)</span></label>
                <div style={{ display: 'flex', gap: 8, marginBottom: 8 }}>
                  <input value={newLivrable} onChange={e => setNewLivrable(e.target.value)} onKeyDown={e => e.key === 'Enter' && addLivrable()}
                    style={{ flex: 1, padding: '8px 12px', background: '#e8eef4', border: '1px solid #c5d2df', borderRadius: 8, color: '#0f2c4c', fontSize: 13, outline: 'none' }}
                    placeholder="Ex: Fichiers CAO, Mise en plan, Calculs RDM..." />
                  <button onClick={addLivrable} style={{ padding: '8px 14px', borderRadius: 8, background: '#1b7f95', border: 'none', color: '#fff', fontSize: 13, cursor: 'pointer', fontWeight: 600, flexShrink: 0 }}>+</button>
                </div>
                {infos.livrables.length > 0 ? (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
                    {infos.livrables.map((l, i) => (
                      <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 8, background: '#e8eef4', border: '1px solid #d3dce5', borderRadius: 7, padding: '7px 10px' }}>
                        <span style={{ color: '#1a7f37', fontSize: 12, flexShrink: 0 }}>✓</span>
                        <span style={{ flex: 1, fontSize: 12, color: '#34475a' }}>{l}</span>
                        <button onClick={() => removeLivrable(i)} style={{ background: 'none', border: 'none', color: '#cf222e', cursor: 'pointer', fontSize: 14, padding: 0, lineHeight: 1 }}>✕</button>
                      </div>
                    ))}
                  </div>
                ) : <p style={{ fontSize: 11, color: '#8a99a8' }}>Aucun livrable — ils apparaîtront dans "Objectifs"</p>}
              </div>

              {/* Travaux (Compétences + Étapes) */}
              <div>
                <label style={{ fontSize: 11, color: '#4b5d70', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.05em', display: 'block', marginBottom: 8 }}>Travaux à réaliser <span style={{ color: '#6a7b8d', fontWeight: 400, textTransform: 'none', fontSize: 11 }}>(= Compétences + Étapes du projet)</span></label>
                <div style={{ display: 'flex', gap: 8, marginBottom: 8 }}>
                  <input value={newTravail} onChange={e => setNewTravail(e.target.value)} onKeyDown={e => e.key === 'Enter' && addTravail()}
                    style={{ flex: 1, padding: '8px 12px', background: '#e8eef4', border: '1px solid #c5d2df', borderRadius: 8, color: '#0f2c4c', fontSize: 13, outline: 'none' }}
                    placeholder="Ex: Modélisation 3D SolidWorks, Calcul RDM..." />
                  <button onClick={addTravail} style={{ padding: '8px 14px', borderRadius: 8, background: '#d3dce5', border: '1px solid #c5d2df', color: '#0f2c4c', fontSize: 13, cursor: 'pointer', fontWeight: 600, flexShrink: 0 }}>+</button>
                </div>
                {infos.travaux.length > 0 ? (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
                    {infos.travaux.map((t, i) => {
                      const label = typeof t === 'string' ? t : t.titre;
                      return (
                        <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 8, background: '#e8eef4', border: '1px solid #d3dce5', borderRadius: 7, padding: '7px 10px' }}>
                          <span style={{ color: '#1b7f95', fontSize: 12, flexShrink: 0 }}>→</span>
                          <span style={{ flex: 1, fontSize: 12, color: '#34475a' }}>{label}</span>
                          <button onClick={() => removeTravail(i)} style={{ background: 'none', border: 'none', color: '#cf222e', cursor: 'pointer', fontSize: 14, padding: 0, lineHeight: 1 }}>✕</button>
                        </div>
                      );
                    })}
                  </div>
                ) : <p style={{ fontSize: 11, color: '#8a99a8' }}>Aucun travail — ils apparaîtront dans "Compétences" et "Étapes"</p>}
              </div>

              {/* Image principale */}
              <div>
                <label style={{ fontSize: 11, color: '#4b5d70', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.05em', display: 'block', marginBottom: 8 }}>Image principale du projet</label>
                <div style={{ display: 'flex', gap: 12, alignItems: 'flex-start' }}>
                  {photos[0]?.url && (
                    <img src={photos[0].url} alt="preview" style={{ width: 100, height: 75, objectFit: 'cover', borderRadius: 8, border: '1px solid #c5d2df', flexShrink: 0 }} />
                  )}
                  <label style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 6, padding: '16px 12px', background: '#e8eef4', border: '2px dashed #c5d2df', borderRadius: 8, cursor: 'pointer' }}
                    onMouseEnter={e => e.currentTarget.style.borderColor = '#1b7f95'}
                    onMouseLeave={e => e.currentTarget.style.borderColor = '#c5d2df'}>
                    <span style={{ fontSize: 20 }}>{uploadingImage ? '⏳' : '🖼️'}</span>
                    <span style={{ fontSize: 12, color: '#1b7f95', fontWeight: 500 }}>{uploadingImage ? 'Upload...' : photos[0]?.url ? "Changer l'image" : 'Choisir une image'}</span>
                    <input type="file" accept="image/*" onChange={e => handleUploadImagePrincipale(e.target.files?.[0])} disabled={uploadingImage} style={{ display: 'none' }} />
                  </label>
                </div>
                <p style={{ fontSize: 11, color: '#6a7b8d', marginTop: 6 }}>💡 Cette image apparaît aussi dans le carousel du hero. Vous pouvez ajouter d'autres photos dans l'onglet "🖼 Photos".</p>
              </div>
            </div>
          )}

          {/* CAHIER DES CHARGES */}
          {tab === 'cahier' && (
            <div>
              <p style={{ fontSize: 12, color: '#4b5d70', marginBottom: 10 }}>Rédigez le cahier des charges du projet. Vous pouvez utiliser la mise en forme (titres, listes, gras...).</p>
              <RichEditor value={cahier} onChange={setCahier} />
            </div>
          )}

          {/* CONCEPTION — ÉTAPES */}
          {tab === 'conception' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <p style={{ fontSize: 12, color: '#4b5d70' }}>Décrivez les étapes de conception du projet. Vous pouvez joindre un fichier à chaque étape.</p>

              {/* Liste des étapes existantes */}
              {etapes.map((e, i) => (
                <div key={i} style={{ background: '#e8eef4', border: '1px solid #d3dce5', borderRadius: 10, padding: 14, display: 'flex', gap: 12, alignItems: 'flex-start' }}>
                  <div style={{ width: 26, height: 26, borderRadius: '50%', background: '#dbe8f5', border: '1px solid #1b7f95', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 11, fontWeight: 700, color: '#1b7f95', flexShrink: 0 }}>{i + 1}</div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontSize: 13, fontWeight: 600, color: '#0f2c4c', marginBottom: 4 }}>{e.titre}</div>
                    {e.description && <div style={{ fontSize: 12, color: '#4b5d70', lineHeight: 1.6, marginBottom: 4 }}>{e.description}</div>}
                    {e.fichierNom && (
                      <div style={{ display: 'inline-flex', alignItems: 'center', gap: 5, padding: '3px 8px', background: '#1b7f9522', border: '1px solid #1b7f9544', borderRadius: 6, fontSize: 11, color: '#1b7f95' }}>
                        📎 {e.fichierNom}
                      </div>
                    )}
                  </div>
                  <button onClick={() => removeEtape(i)} style={{ width: 24, height: 24, borderRadius: 5, background: 'rgba(218,54,51,0.2)', border: '1px solid rgba(218,54,51,0.4)', color: '#cf222e', fontSize: 12, cursor: 'pointer', flexShrink: 0 }}>✕</button>
                </div>
              ))}

              {/* Ajouter une étape */}
              <div style={{ background: '#e8eef4', border: '1px dashed #c5d2df', borderRadius: 10, padding: 16, display: 'flex', flexDirection: 'column', gap: 10 }}>
                <p style={{ fontSize: 12, color: '#1b7f95', fontWeight: 600, marginBottom: 2 }}>+ Nouvelle étape</p>
                <input style={inp} value={newEtape.titre} onChange={e => setNewEtape(p => ({ ...p, titre: e.target.value }))} placeholder="Titre de l'étape *" />
                <textarea style={{ ...inp, minHeight: 70, resize: 'vertical' }} value={newEtape.description} onChange={e => setNewEtape(p => ({ ...p, description: e.target.value }))} placeholder="Description (optionnel)" />
                <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
                  <label style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '7px 12px', background: '#d3dce5', border: '1px solid #c5d2df', borderRadius: 8, cursor: 'pointer', fontSize: 12, color: newEtape.fichierNom ? '#1a7f37' : '#4b5d70', flex: 1 }}>
                    {uploadingEtape ? '⏳ Upload...' : newEtape.fichierNom ? `📎 ${newEtape.fichierNom}` : '📎 Joindre un fichier (PDF, CAO...)'}
                    <input type="file" accept=".pdf,.zip,.sldprt,.sldasm,.CATPart,.CATProduct,.dwg,.dxf" onChange={e => handleUploadFichierEtape(e.target.files?.[0])} disabled={uploadingEtape} style={{ display: 'none' }} />
                  </label>
                  <button onClick={addEtape} disabled={!newEtape.titre.trim()} style={{ padding: '7px 16px', borderRadius: 8, background: newEtape.titre.trim() ? '#1b7f95' : '#d3dce5', border: 'none', color: '#fff', fontSize: 12, fontWeight: 600, cursor: newEtape.titre.trim() ? 'pointer' : 'default' }}>
                    Ajouter
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* RÉALISATION — VIDÉOS */}
          {tab === 'realisation' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <p style={{ fontSize: 12, color: '#4b5d70' }}>Ajoutez les vidéos de réalisation du projet (YouTube). Elles seront affichées en carousel.</p>

              {/* Vidéos existantes */}
              {videos.map((v, i) => {
                const ytId = getYouTubeId(v.youtubeUrl || v.url);
                return (
                  <div key={i} style={{ display: 'flex', gap: 12, background: '#e8eef4', border: '1px solid #d3dce5', borderRadius: 10, padding: 12, alignItems: 'center' }}>
                    {ytId && <img src={`https://img.youtube.com/vi/${ytId}/mqdefault.jpg`} alt={v.titre} style={{ width: 80, borderRadius: 6, aspectRatio: '16/9', objectFit: 'cover', flexShrink: 0 }} />}
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ fontSize: 13, fontWeight: 600, color: '#0f2c4c', marginBottom: 2 }}>{v.titre}</div>
                      <div style={{ fontSize: 11, color: '#6a7b8d', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{v.youtubeUrl || v.url}</div>
                    </div>
                    <button onClick={() => removeVideo(i)} style={{ width: 24, height: 24, borderRadius: 5, background: 'rgba(218,54,51,0.2)', border: '1px solid rgba(218,54,51,0.4)', color: '#cf222e', fontSize: 12, cursor: 'pointer', flexShrink: 0 }}>✕</button>
                  </div>
                );
              })}

              {/* Ajouter une vidéo */}
              <div style={{ background: '#e8eef4', border: '1px dashed #c5d2df', borderRadius: 10, padding: 16, display: 'flex', flexDirection: 'column', gap: 10 }}>
                <p style={{ fontSize: 12, color: '#1b7f95', fontWeight: 600, marginBottom: 2 }}>+ Nouvelle vidéo</p>
                <input style={inp} value={newVideo.titre} onChange={e => setNewVideo(p => ({ ...p, titre: e.target.value }))} placeholder="Titre de la vidéo *" />
                <input style={inp} value={newVideo.youtubeUrl} onChange={e => setNewVideo(p => ({ ...p, youtubeUrl: e.target.value }))} placeholder="URL YouTube * (https://youtube.com/watch?v=...)" />
                <button onClick={addVideo} disabled={!newVideo.titre.trim() || !newVideo.youtubeUrl.trim()} style={{ padding: '8px 16px', borderRadius: 8, background: (newVideo.titre.trim() && newVideo.youtubeUrl.trim()) ? '#1b7f95' : '#d3dce5', border: 'none', color: '#fff', fontSize: 12, fontWeight: 600, cursor: (newVideo.titre.trim() && newVideo.youtubeUrl.trim()) ? 'pointer' : 'default', alignSelf: 'flex-end' }}>
                  Ajouter la vidéo
                </button>
              </div>
            </div>
          )}

          {/* TESTS & RÉSULTATS */}
          {tab === 'tests' && (
            <div>
              <p style={{ fontSize: 12, color: '#4b5d70', marginBottom: 10 }}>Décrivez les tests effectués et les résultats obtenus.</p>
              <RichEditor value={tests} onChange={setTests} />
            </div>
          )}

          {/* PHOTOS — CAROUSEL */}
          {tab === 'photos' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <p style={{ fontSize: 12, color: '#4b5d70' }}>Ajoutez plusieurs photos du projet. Elles seront affichées en carousel dans le hero et l'onglet Aperçu.</p>

              {/* Grille photos */}
              {photos.length > 0 && (
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 8 }}>
                  {photos.map((p, i) => (
                    <div key={i} style={{ position: 'relative', borderRadius: 8, overflow: 'hidden', aspectRatio: '4/3', background: '#e8eef4' }}>
                      <img src={p.url || p} alt={p.caption || ''} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                      <div style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(0,0,0,0.0)', transition: 'background 0.2s' }}
                        onMouseEnter={e => e.currentTarget.style.background = 'rgba(0,0,0,0.5)'}
                        onMouseLeave={e => e.currentTarget.style.background = 'rgba(0,0,0,0)'}>
                        <button onClick={() => removePhoto(i)} style={{ position: 'absolute', top: 4, right: 4, width: 24, height: 24, borderRadius: 5, background: 'rgba(218,54,51,0.85)', border: 'none', color: '#fff', fontSize: 12, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>✕</button>
                        <div style={{ position: 'absolute', bottom: 4, left: 4, fontSize: 11, color: 'rgba(255,255,255,0.7)', background: 'rgba(0,0,0,0.5)', padding: '1px 6px', borderRadius: 4 }}>#{i + 1}</div>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {/* Upload photo */}
              <label style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 8, padding: '24px 16px', background: '#e8eef4', border: '2px dashed #c5d2df', borderRadius: 10, cursor: 'pointer', transition: 'border-color 0.15s' }}
                onMouseEnter={e => e.currentTarget.style.borderColor = '#1b7f95'}
                onMouseLeave={e => e.currentTarget.style.borderColor = '#c5d2df'}>
                <div style={{ fontSize: 28 }}>{uploadingPhoto ? '⏳' : '🖼'}</div>
                <p style={{ fontSize: 13, color: '#1b7f95', fontWeight: 600 }}>{uploadingPhoto ? 'Upload en cours...' : 'Cliquer pour ajouter une photo'}</p>
                <p style={{ fontSize: 11, color: '#6a7b8d' }}>JPG, PNG, WebP — plusieurs uploads possibles</p>
                <input type="file" accept="image/*" onChange={e => handleUploadPhoto(e.target.files?.[0])} disabled={uploadingPhoto} style={{ display: 'none' }} multiple />
              </label>

              {photos.length === 0 && (
                <p style={{ textAlign: 'center', fontSize: 12, color: '#6a7b8d' }}>Aucune photo ajoutée. L'image principale du projet sera utilisée par défaut.</p>
              )}
            </div>
          )}
        </div>

        {/* Footer — Boutons */}
        <div style={{ padding: '14px 20px', borderTop: '1px solid #d3dce5', display: 'flex', justifyContent: 'flex-end', gap: 10, flexShrink: 0, background: '#ffffff' }}>
          <button onClick={onClose} style={{ padding: '9px 20px', borderRadius: 8, background: '#d3dce5', border: '1px solid #c5d2df', color: '#34475a', fontSize: 13, cursor: 'pointer' }}>Annuler</button>
          <button onClick={handleSave} disabled={saving} style={{ padding: '9px 24px', borderRadius: 8, background: saving ? '#dbe8f5' : '#1b7f95', border: 'none', color: '#fff', fontSize: 13, fontWeight: 600, cursor: saving ? 'wait' : 'pointer' }}>
            {saving ? '⏳ Sauvegarde...' : '✓ Sauvegarder'}
          </button>
        </div>
      </div>
    </div>
  );
}

// ── Avatar ─────────────────────────────────────────────────────────────────────
function Avatar({ nom, prenom, role, size = 48 }) {
  const initiale = (prenom?.[0] || '') + (nom?.[0] || '');
  const colors = ['#1b7f95', '#7c3aed', '#059669', '#dc2626', '#d97706', '#0891b2'];
  const ci = (prenom?.charCodeAt(0) || 0) % colors.length;
  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6 }}>
      <div style={{ width: size, height: size, borderRadius: '50%', background: colors[ci], border: '2px solid #d3dce5', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: size * 0.33, fontWeight: 700, color: '#fff', flexShrink: 0 }}>
        {initiale || '?'}
      </div>
      {nom && <div style={{ textAlign: 'center' }}>
        <div style={{ fontSize: 11, fontWeight: 600, color: '#0f2c4c', whiteSpace: 'nowrap' }}>{prenom} {nom?.[0]}.</div>
        {role && <div style={{ fontSize: 10, color: '#4b5d70', marginTop: 1, whiteSpace: 'nowrap' }}>{role}</div>}
      </div>}
    </div>
  );
}

// ══ PAGE PRINCIPALE ═══════════════════════════════════════════════════════════