// logiciels/[id]/page.js
"use client";

import { useEffect, useState, useRef } from "react";
import { useParams, useRouter } from "next/navigation";
import {
  collection, onSnapshot, addDoc, deleteDoc,
  doc, serverTimestamp, query, orderBy
} from "firebase/firestore";
import { db } from "@/lib/firebase";
import { useAuth } from "@/lib/AuthContext";

const LOGICIELS_META = {
  solidworks: { label: "SolidWorks", sub: "Conception 3D", logo: "https://cdn.worldvectorlogo.com/logos/solidworks.svg", logoBg: "#c00d0d", accent: "#e05555" },
  catia:      { label: "CATIA V5",   sub: "CAO avancée",   logo: "https://logodix.com/logo/1810230.jpg",                logoBg: "#003087", accent: "#4a7fd4" },
  rdm6:       { label: "RDM6",       sub: "Simulation mécanique", logo: null,                                           logoBg: "#1a6b3c", accent: "#1a7f37" },
};

const NIVEAUX = ["Débutant", "Intermédiaire", "Avancé"];

const badgeStyle = (niveau) => {
  if (niveau === "Débutant")      return { bg: "#dcf3e3", color: "#1a7f37" };
  if (niveau === "Intermédiaire") return { bg: "#fbeed8", color: "#9a6700" };
  return                                 { bg: "#fbe0e0", color: "#cf222e" };
};

function getYouTubeId(url) {
  if (!url) return null;
  const patterns = [
    /(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/embed\/)([^&\n?#]+)/,
    /^([a-zA-Z0-9_-]{11})$/,
  ];
  for (const pattern of patterns) {
    const match = url.match(pattern);
    if (match) return match[1];
  }
  return null;
}

function useIsMobile() {
  const [isMobile, setIsMobile] = useState(false);
  useEffect(() => {
    const check = () => setIsMobile(window.innerWidth < 768);
    check();
    window.addEventListener("resize", check);
    return () => window.removeEventListener("resize", check);
  }, []);
  return isMobile;
}

// ── Modal confirmation ─────────────────────────────────────────────────────────
function ModalConfirm({ message, onConfirm, onCancel }) {
  return (
    <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.7)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 200, padding: 16 }}>
      <div style={{ background: "#ffffff", border: "1px solid #c5d2df", borderRadius: 12, padding: 24, maxWidth: 360, width: "100%" }}>
        <p style={{ color: "#0f2c4c", fontSize: 14, marginBottom: 20, lineHeight: 1.5 }}>{message}</p>
        <div style={{ display: "flex", gap: 10 }}>
          <button onClick={onCancel} style={{ flex: 1, padding: "8px 16px", borderRadius: 8, background: "#d3dce5", border: "1px solid #c5d2df", color: "#34475a", fontSize: 13, cursor: "pointer" }}>Annuler</button>
          <button onClick={onConfirm} style={{ flex: 1, padding: "8px 16px", borderRadius: 8, background: "#cf222e", border: "none", color: "#fff", fontSize: 13, fontWeight: 600, cursor: "pointer" }}>Supprimer</button>
        </div>
      </div>
    </div>
  );
}

// ── Viewer ressource ───────────────────────────────────────────────────────────
function RessourceViewer({ ressource, onClose }) {
  if (!ressource) return null;
  const ytId = ressource.type === "youtube" ? getYouTubeId(ressource.url) : null;
  const badge = badgeStyle(ressource.niveau || "Débutant");
  return (
    <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.88)", zIndex: 190, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", padding: 12 }}>
      <div style={{ width: "100%", maxWidth: 960, display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 10 }}>
        <div style={{ flex: 1, minWidth: 0, paddingRight: 12 }}>
          <p style={{ color: "#0f2c4c", fontSize: 14, fontWeight: 600, wordBreak: "break-word" }}>{ressource.titre}</p>
          <div style={{ display: "flex", gap: 8, marginTop: 4, flexWrap: "wrap" }}>
            {ressource.niveau && <span style={{ fontSize: 11, padding: "2px 8px", borderRadius: 4, background: badge.bg, color: badge.color, fontWeight: 500 }}>{ressource.niveau}</span>}
            {ressource.duree && <span style={{ fontSize: 11, color: "#6a7b8d" }}>⏱ {ressource.duree}</span>}
          </div>
        </div>
        <button onClick={onClose} style={{ width: 36, height: 36, flexShrink: 0, borderRadius: 8, background: "#d3dce5", border: "1px solid #c5d2df", color: "#0f2c4c", fontSize: 18, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center" }}>✕</button>
      </div>
      <div style={{ width: "100%", maxWidth: 960, background: "#000", borderRadius: 12, overflow: "hidden", border: "1px solid #d3dce5" }}>
        {ytId ? (
          <div style={{ position: "relative", paddingBottom: "56.25%", height: 0 }}>
            <iframe src={`https://www.youtube.com/embed/${ytId}?autoplay=1`} allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowFullScreen style={{ position: "absolute", top: 0, left: 0, width: "100%", height: "100%", border: "none" }} />
          </div>
        ) : ressource.type === "pdf" ? (
          <iframe src={`https://docs.google.com/viewer?url=${encodeURIComponent(ressource.url)}&embedded=true`} style={{ width: "100%", height: "65vh", border: "none" }} />
        ) : null}
      </div>
      {ressource.type === "pdf" && (
        <a href={ressource.url} target="_blank" rel="noopener noreferrer" style={{ marginTop: 12, padding: "8px 20px", borderRadius: 8, background: "#1b7f95", color: "#fff", fontSize: 13, fontWeight: 500, textDecoration: "none" }}>⬇ Télécharger le PDF</a>
      )}
    </div>
  );
}

// ── Card ressource ─────────────────────────────────────────────────────────────
function RessourceCard({ ressource, onOpen, onDelete, isProf }) {
  const ytId = ressource.type === "youtube" ? getYouTubeId(ressource.url) : null;
  const badge = badgeStyle(ressource.niveau || "Débutant");
  const thumbnail = ytId ? `https://img.youtube.com/vi/${ytId}/mqdefault.jpg` : null;
  return (
    <div
      style={{ background: "#ffffff", border: "1px solid #d3dce5", borderRadius: 10, overflow: "hidden", transition: "border-color 0.2s", position: "relative" }}
      onMouseEnter={e => e.currentTarget.style.borderColor = "#c5d2df"}
      onMouseLeave={e => e.currentTarget.style.borderColor = "#d3dce5"}
    >
      <div onClick={() => onOpen(ressource)} style={{ width: "100%", aspectRatio: "16/9", background: "#e8eef4", position: "relative", cursor: "pointer", overflow: "hidden", display: "flex", alignItems: "center", justifyContent: "center" }}>
        {thumbnail
          ? <img src={thumbnail} alt={ressource.titre} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
          : <div style={{ width: "100%", height: "100%", background: "linear-gradient(135deg,#ffffff,#eef3f8)", display: "flex", alignItems: "center", justifyContent: "center" }}><span style={{ fontSize: 32 }}>📄</span></div>
        }
        <div style={{ position: "absolute", inset: 0, background: "rgba(0,0,0,0.35)", display: "flex", alignItems: "center", justifyContent: "center" }}>
          <div style={{ width: 40, height: 40, borderRadius: "50%", background: ressource.type === "youtube" ? "#ff0000cc" : "#1b7f95", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 16 }}>{ressource.type === "youtube" ? "▶" : "📖"}</div>
        </div>
        {(ressource.duree || ressource.pages) && <div style={{ position: "absolute", bottom: 8, right: 8, background: "rgba(0,0,0,0.75)", color: "#fff", padding: "2px 6px", borderRadius: 4, fontSize: 10, fontWeight: 600 }}>{ressource.duree || `${ressource.pages}p`}</div>}
        <div style={{ position: "absolute", top: 8, left: 8, background: ressource.type === "youtube" ? "#ff0000cc" : "#1b7f9599", color: "#fff", padding: "2px 8px", borderRadius: 4, fontSize: 10, fontWeight: 600 }}>{ressource.type === "youtube" ? "▶ YouTube" : "📄 PDF"}</div>
      </div>
      <div style={{ padding: "10px 12px" }}>
        <p style={{ fontSize: 12, fontWeight: 500, color: "#0f2c4c", marginBottom: 4, lineHeight: 1.4, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{ressource.titre}</p>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <span style={{ fontSize: 10, padding: "2px 7px", borderRadius: 4, background: badge.bg, color: badge.color, fontWeight: 500 }}>{ressource.niveau || "—"}</span>
          {ressource.profNom && <span style={{ fontSize: 10, color: "#6a7b8d" }}>{ressource.profNom}</span>}
        </div>
      </div>
      {isProf && (
        <button onClick={e => { e.stopPropagation(); onDelete(ressource); }} style={{ position: "absolute", top: 8, right: 8, width: 26, height: 26, borderRadius: 6, background: "rgba(218,54,51,0.85)", border: "none", color: "#fff", fontSize: 12, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center" }}>✕</button>
      )}
    </div>
  );
}

// ── Formulaire ajout ressource ─────────────────────────────────────────────────
function FormAjoutRessource({ logicielId, atelierId, user, userData, onClose }) {
  const [form, setForm] = useState({ titre: "", type: "youtube", url: "", duree: "", pages: "", niveau: "Débutant", file: null });
  const [uploading, setUploading] = useState(false);

  const handleUpload = async (file) => {
    if (!file) return;
    setUploading(true);
    try {
      const formData = new FormData();
      formData.append("file", file);
      const res = await fetch("/api/ressource/upload", { method: "POST", body: formData });
      const data = await res.json();
      setForm(prev => ({ ...prev, url: data.url }));
    } catch { alert("Erreur upload fichier"); }
    finally { setUploading(false); }
  };

  const handleSubmit = async () => {
    if (!form.titre.trim()) { alert("Titre requis"); return; }
    if (form.type === "youtube" && !form.url.trim()) { alert("URL YouTube requise"); return; }
    if (form.type === "pdf" && !form.url) { alert("Fichier PDF requis"); return; }
    setUploading(true);
    try {
      await addDoc(collection(db, "logiciels", logicielId, "ateliers", atelierId, "ressources"), {
        titre: form.titre.trim(), type: form.type, url: form.url,
        niveau: form.niveau,
        duree: form.type === "youtube" ? form.duree : "",
        pages: form.type === "pdf" ? form.pages : "",
        profId: user.uid,
        profNom: `${userData.prenom} ${userData.nom}`,
        createdAt: serverTimestamp(),
      });
      onClose();
    } catch { alert("Erreur ajout ressource"); }
    finally { setUploading(false); }
  };

  const inp = { width: "100%", padding: "8px 12px", background: "#e8eef4", border: "1px solid #c5d2df", borderRadius: 8, color: "#0f2c4c", fontSize: 13, outline: "none", boxSizing: "border-box" };

  return (
    <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.7)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 200, padding: 16 }}>
      <div style={{ background: "#ffffff", border: "1px solid #d3dce5", borderRadius: 14, width: "100%", maxWidth: 480, maxHeight: "90vh", overflowY: "auto" }}>
        <div style={{ position: "sticky", top: 0, background: "#ffffff", borderBottom: "1px solid #d3dce5", padding: "16px 20px", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <h3 style={{ color: "#0f2c4c", fontSize: 15, fontWeight: 600 }}>Ajouter une ressource</h3>
          <button onClick={onClose} style={{ background: "none", border: "none", color: "#4b5d70", fontSize: 18, cursor: "pointer" }}>✕</button>
        </div>
        <div style={{ padding: 20, display: "flex", flexDirection: "column", gap: 16 }}>
          <div>
            <label style={{ fontSize: 12, color: "#4b5d70", display: "block", marginBottom: 6 }}>Titre *</label>
            <input style={inp} value={form.titre} onChange={e => setForm(p => ({ ...p, titre: e.target.value }))} placeholder="Ex: Introduction à l'esquisse" />
          </div>
          <div>
            <label style={{ fontSize: 12, color: "#4b5d70", display: "block", marginBottom: 6 }}>Type *</label>
            <div style={{ display: "flex", gap: 8 }}>
              {["youtube", "pdf"].map(t => (
                <button key={t} onClick={() => setForm(p => ({ ...p, type: t, url: "", file: null }))} style={{ flex: 1, padding: "8px", borderRadius: 8, fontSize: 13, fontWeight: 500, cursor: "pointer", background: form.type === t ? "#1b7f95" : "#d3dce5", border: `1px solid ${form.type === t ? "#1b7f95" : "#c5d2df"}`, color: form.type === t ? "#fff" : "#4b5d70" }}>
                  {t === "youtube" ? "▶ YouTube" : "📄 PDF"}
                </button>
              ))}
            </div>
          </div>
          {form.type === "youtube" ? (
            <div>
              <label style={{ fontSize: 12, color: "#4b5d70", display: "block", marginBottom: 6 }}>URL YouTube *</label>
              <input style={inp} value={form.url} onChange={e => setForm(p => ({ ...p, url: e.target.value }))} placeholder="https://youtube.com/watch?v=..." />
            </div>
          ) : (
            <div>
              <label style={{ fontSize: 12, color: "#4b5d70", display: "block", marginBottom: 6 }}>Fichier PDF *</label>
              <label style={{ display: "flex", alignItems: "center", gap: 10, padding: "8px 12px", background: "#e8eef4", border: "1px solid #c5d2df", borderRadius: 8, cursor: "pointer" }}>
                <span style={{ fontSize: 13, color: form.url ? "#1a7f37" : "#4b5d70" }}>{uploading ? "Upload en cours..." : form.url ? "✓ Fichier chargé" : "Choisir un PDF"}</span>
                <input type="file" accept=".pdf" onChange={e => handleUpload(e.target.files?.[0])} disabled={uploading} style={{ display: "none" }} />
              </label>
            </div>
          )}
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
            <div>
              <label style={{ fontSize: 12, color: "#4b5d70", display: "block", marginBottom: 6 }}>{form.type === "youtube" ? "Durée" : "Nb pages"}</label>
              <input style={inp} value={form.type === "youtube" ? form.duree : form.pages} onChange={e => setForm(p => form.type === "youtube" ? { ...p, duree: e.target.value } : { ...p, pages: e.target.value })} placeholder={form.type === "youtube" ? "14:30" : "8"} />
            </div>
            <div>
              <label style={{ fontSize: 12, color: "#4b5d70", display: "block", marginBottom: 6 }}>Niveau</label>
              <select value={form.niveau} onChange={e => setForm(p => ({ ...p, niveau: e.target.value }))} style={inp}>
                {NIVEAUX.map(n => <option key={n}>{n}</option>)}
              </select>
            </div>
          </div>
          <div style={{ display: "flex", gap: 10, marginTop: 4 }}>
            <button onClick={onClose} style={{ flex: 1, padding: "9px", borderRadius: 8, background: "#d3dce5", border: "1px solid #c5d2df", color: "#34475a", fontSize: 13, cursor: "pointer" }}>Annuler</button>
            <button onClick={handleSubmit} disabled={uploading} style={{ flex: 1, padding: "9px", borderRadius: 8, background: uploading ? "#dbe8f5" : "#1b7f95", border: "none", color: "#fff", fontSize: 13, fontWeight: 600, cursor: uploading ? "wait" : "pointer" }}>{uploading ? "Ajout..." : "Ajouter"}</button>
          </div>
        </div>
      </div>
    </div>
  );
}

// ── Sidebar ateliers ───────────────────────────────────────────────────────────
function SidebarAteliers({ ateliers, selectedAtelier, setSelectedAtelier, isProf, meta, showFormAtelier, setShowFormAtelier, newAtelierNom, setNewAtelierNom, creatingAtelier, handleCreateAtelier, setConfirmDelete, isMobile, onClose }) {
  return (
    <>
      {/* Overlay cliquable sur mobile */}
      {isMobile && (
        <div onClick={onClose} style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.5)", zIndex: 60 }} />
      )}
      <div style={{
        // Desktop : dans le flux | Mobile : overlay depuis la gauche
        ...(isMobile ? {
          position: "fixed", top: 0, left: 0, bottom: 0, zIndex: 70,
          width: 260,
        } : {
          width: 240, flexShrink: 0,
        }),
        background: "#ffffff",
        borderRight: "1px solid #d3dce5",
        display: "flex", flexDirection: "column",
        overflowY: "auto",
      }}>
        {/* Header sidebar mobile */}
        {isMobile && (
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "16px 12px 8px", borderBottom: "1px solid #d3dce5" }}>
            <span style={{ fontSize: 13, fontWeight: 600, color: "#0f2c4c" }}>Ateliers</span>
            <button onClick={onClose} style={{ background: "none", border: "none", color: "#4b5d70", fontSize: 20, cursor: "pointer", lineHeight: 1 }}>✕</button>
          </div>
        )}

        <div style={{ padding: "16px 12px" }}>
          {!isMobile && (
            <p style={{ fontSize: 10, fontWeight: 700, color: "#6a7b8d", textTransform: "uppercase", letterSpacing: "0.08em", marginBottom: 10, paddingLeft: 8 }}>Ateliers</p>
          )}

          {ateliers.length === 0 ? (
            <p style={{ fontSize: 12, color: "#6a7b8d", padding: "8px", textAlign: "center" }}>Aucun atelier</p>
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: 2 }}>
              {ateliers.map((atelier, i) => (
                <div key={atelier.id} style={{ display: "flex", alignItems: "center", borderRadius: 8, overflow: "hidden", background: selectedAtelier === atelier.id ? "#1f2937" : "transparent", border: selectedAtelier === atelier.id ? `1px solid ${meta.accent}44` : "1px solid transparent" }}>
                  <button
                    onClick={() => { setSelectedAtelier(atelier.id); if (isMobile) onClose(); }}
                    style={{ flex: 1, padding: "8px 10px", background: "none", border: "none", color: selectedAtelier === atelier.id ? "#0f2c4c" : "#4b5d70", fontSize: 13, textAlign: "left", cursor: "pointer", display: "flex", alignItems: "center", gap: 8 }}
                  >
                    <span style={{ width: 20, height: 20, borderRadius: 4, background: selectedAtelier === atelier.id ? meta.accent : "#d3dce5", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 9, fontWeight: 700, color: "#fff", flexShrink: 0 }}>{i + 1}</span>
                    <span style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{atelier.nom}</span>
                  </button>
                  {isProf && (
                    <button onClick={() => setConfirmDelete({ type: "atelier", item: atelier })} style={{ padding: "0 8px", height: "100%", background: "none", border: "none", color: "#6a7b8d", fontSize: 12, cursor: "pointer", flexShrink: 0 }}
                      onMouseEnter={e => e.currentTarget.style.color = "#cf222e"}
                      onMouseLeave={e => e.currentTarget.style.color = "#6a7b8d"}
                    >✕</button>
                  )}
                </div>
              ))}
            </div>
          )}

          {isProf && (
            <div style={{ marginTop: 12 }}>
              {showFormAtelier ? (
                <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                  <input autoFocus value={newAtelierNom} onChange={e => setNewAtelierNom(e.target.value)}
                    onKeyDown={e => { if (e.key === "Enter") handleCreateAtelier(); if (e.key === "Escape") setShowFormAtelier(false); }}
                    placeholder="Nom de l'atelier"
                    style={{ width: "100%", padding: "7px 10px", background: "#e8eef4", border: "1px solid #c5d2df", borderRadius: 8, color: "#0f2c4c", fontSize: 12, outline: "none", boxSizing: "border-box" }}
                  />
                  <div style={{ display: "flex", gap: 6 }}>
                    <button onClick={() => setShowFormAtelier(false)} style={{ flex: 1, padding: "5px", borderRadius: 6, background: "#d3dce5", border: "none", color: "#4b5d70", fontSize: 11, cursor: "pointer" }}>Annuler</button>
                    <button onClick={handleCreateAtelier} disabled={creatingAtelier || !newAtelierNom.trim()} style={{ flex: 1, padding: "5px", borderRadius: 6, background: meta.accent, border: "none", color: "#fff", fontSize: 11, fontWeight: 600, cursor: "pointer" }}>{creatingAtelier ? "..." : "Créer"}</button>
                  </div>
                </div>
              ) : (
                <button onClick={() => setShowFormAtelier(true)}
                  style={{ width: "100%", padding: "7px 10px", background: "none", border: "1px dashed #c5d2df", borderRadius: 8, color: "#6a7b8d", fontSize: 12, cursor: "pointer", display: "flex", alignItems: "center", gap: 6, justifyContent: "center", transition: "border-color 0.15s, color 0.15s" }}
                  onMouseEnter={e => { e.currentTarget.style.borderColor = meta.accent; e.currentTarget.style.color = meta.accent; }}
                  onMouseLeave={e => { e.currentTarget.style.borderColor = "#c5d2df"; e.currentTarget.style.color = "#6a7b8d"; }}
                >+ Nouvel atelier</button>
              )}
            </div>
          )}
        </div>
      </div>
    </>
  );
}

// ── PAGE PRINCIPALE ────────────────────────────────────────────────────────────
export default function LogicielDetailPage() {
  const { id } = useParams();
  const { user, userData } = useAuth();
  const router = useRouter();
  const isMobile = useIsMobile();

  const [ateliers, setAteliers] = useState([]);
  const [selectedAtelier, setSelectedAtelier] = useState(null);
  const [ressources, setRessources] = useState([]);
  const [loadingRessources, setLoadingRessources] = useState(false);

  const [showFormRessource, setShowFormRessource] = useState(false);
  const [showFormAtelier, setShowFormAtelier] = useState(false);
  const [newAtelierNom, setNewAtelierNom] = useState("");
  const [creatingAtelier, setCreatingAtelier] = useState(false);

  const [viewerRessource, setViewerRessource] = useState(null);
  const [confirmDelete, setConfirmDelete] = useState(null);

  // Sur mobile : sidebar fermée par défaut, ouverte sur desktop
  const [sidebarOpen, setSidebarOpen] = useState(false);
  useEffect(() => { setSidebarOpen(!isMobile); }, [isMobile]);

  const meta = LOGICIELS_META[id] || { label: id, sub: "", logo: null, logoBg: "#333", accent: "#1b7f95" };
  const isProf = userData?.role === "PROF" || userData?.role === "ADMIN";

  useEffect(() => { if (user === null) router.push("/login"); }, [user]);

  useEffect(() => {
    if (!id) return;
    const q = query(collection(db, "logiciels", id, "ateliers"), orderBy("createdAt", "asc"));
    const unsub = onSnapshot(q, (snap) => {
      const data = snap.docs.map(d => ({ id: d.id, ...d.data() }));
      setAteliers(data);
      if (!selectedAtelier && data.length > 0) setSelectedAtelier(data[0].id);
    });
    return () => unsub();
  }, [id]);

  useEffect(() => {
    if (!selectedAtelier || !id) return;
    setLoadingRessources(true);
    const q = query(collection(db, "logiciels", id, "ateliers", selectedAtelier, "ressources"), orderBy("createdAt", "asc"));
    const unsub = onSnapshot(q, (snap) => {
      setRessources(snap.docs.map(d => ({ id: d.id, ...d.data() })));
      setLoadingRessources(false);
    });
    return () => unsub();
  }, [selectedAtelier, id]);

  const handleCreateAtelier = async () => {
    if (!newAtelierNom.trim()) return;
    setCreatingAtelier(true);
    try {
      const docRef = await addDoc(collection(db, "logiciels", id, "ateliers"), { nom: newAtelierNom.trim(), profId: user.uid, createdAt: serverTimestamp() });
      setSelectedAtelier(docRef.id);
      setNewAtelierNom("");
      setShowFormAtelier(false);
    } catch { alert("Erreur création atelier"); }
    finally { setCreatingAtelier(false); }
  };

  const handleDeleteAtelier = async (atelier) => {
    try {
      await deleteDoc(doc(db, "logiciels", id, "ateliers", atelier.id));
      if (selectedAtelier === atelier.id) setSelectedAtelier(ateliers.find(a => a.id !== atelier.id)?.id || null);
    } catch { alert("Erreur suppression atelier"); }
    setConfirmDelete(null);
  };

  const handleDeleteRessource = async (ressource) => {
    try { await deleteDoc(doc(db, "logiciels", id, "ateliers", selectedAtelier, "ressources", ressource.id)); }
    catch { alert("Erreur suppression ressource"); }
    setConfirmDelete(null);
  };

  if (!user || !userData) return null;

  const atelierActif = ateliers.find(a => a.id === selectedAtelier);

  return (
    <div style={{ minHeight: "100vh", background: "#e8eef4", color: "#0f2c4c", fontFamily: "sans-serif", display: "flex", flexDirection: "column" }}>

      {/* ── HEADER ── */}
      <div style={{ background: "#ffffff", borderBottom: "1px solid #d3dce5", padding: isMobile ? "12px 16px" : "16px 24px", display: "flex", alignItems: "center", gap: 12, flexWrap: "nowrap" }}>
        
        {/* Bouton retour */}
        <button onClick={() => router.push("/logiciels")} style={{ display: "flex", alignItems: "center", gap: 4, background: "none", border: "none", color: "#4b5d70", fontSize: 13, cursor: "pointer", padding: "4px 6px", borderRadius: 6, flexShrink: 0, whiteSpace: "nowrap" }}
          onMouseEnter={e => e.currentTarget.style.color = "#0f2c4c"}
          onMouseLeave={e => e.currentTarget.style.color = "#4b5d70"}
        >← Retour</button>

        {/* Logo + titre */}
        <div style={{ display: "flex", alignItems: "center", gap: 10, flex: 1, minWidth: 0 }}>
          <div style={{ width: 36, height: 36, borderRadius: 8, background: meta.logoBg, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0, overflow: "hidden" }}>
            {meta.logo ? <img src={meta.logo} alt={meta.label} style={{ width: "100%", height: "100%", objectFit: "cover" }} /> : <span style={{ fontSize: 11, fontWeight: 800, color: "#fff" }}>RDM</span>}
          </div>
          <div style={{ minWidth: 0 }}>
            <h1 style={{ fontSize: isMobile ? 14 : 18, fontWeight: 600, color: "#0f2c4c", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{meta.label}</h1>
            {!isMobile && <p style={{ fontSize: 12, color: "#6a7b8d" }}>{meta.sub}</p>}
          </div>
        </div>

        {/* Stats — cachées sur très petit écran */}
        {!isMobile && (
          <div style={{ display: "flex", gap: 20, alignItems: "center", flexShrink: 0 }}>
            <div style={{ textAlign: "center" }}>
              <div style={{ fontSize: 16, fontWeight: 700, color: "#0f2c4c" }}>{ateliers.length}</div>
              <div style={{ fontSize: 10, color: "#6a7b8d" }}>Ateliers</div>
            </div>
            <div style={{ textAlign: "center" }}>
              <div style={{ fontSize: 16, fontWeight: 700, color: "#0f2c4c" }}>{ressources.length}</div>
              <div style={{ fontSize: 10, color: "#6a7b8d" }}>Ressources</div>
            </div>
          </div>
        )}

        {/* Bouton toggle sidebar — toujours visible */}
        <button
          onClick={() => setSidebarOpen(o => !o)}
          style={{ padding: isMobile ? "6px 10px" : "6px 12px", borderRadius: 8, background: sidebarOpen && !isMobile ? "#1f2937" : "#d3dce5", border: "1px solid #c5d2df", color: "#34475a", fontSize: 12, cursor: "pointer", flexShrink: 0, whiteSpace: "nowrap" }}
        >
          ☰ {isMobile ? "" : "Ateliers"}
        </button>
      </div>

      {/* ── BODY ── */}
      <div style={{ display: "flex", flex: 1, overflow: "hidden", position: "relative" }}>

        {/* Sidebar — desktop dans le flux, mobile en overlay */}
        {sidebarOpen && (
          <SidebarAteliers
            ateliers={ateliers}
            selectedAtelier={selectedAtelier}
            setSelectedAtelier={setSelectedAtelier}
            isProf={isProf}
            meta={meta}
            showFormAtelier={showFormAtelier}
            setShowFormAtelier={setShowFormAtelier}
            newAtelierNom={newAtelierNom}
            setNewAtelierNom={setNewAtelierNom}
            creatingAtelier={creatingAtelier}
            handleCreateAtelier={handleCreateAtelier}
            setConfirmDelete={setConfirmDelete}
            isMobile={isMobile}
            onClose={() => setSidebarOpen(false)}
          />
        )}

        {/* Contenu principal */}
        <div style={{ flex: 1, overflowY: "auto", padding: isMobile ? "16px 12px" : "24px", minWidth: 0 }}>
          {ateliers.length === 0 ? (
            <div style={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", height: "60vh", gap: 16, textAlign: "center" }}>
              <div style={{ width: 64, height: 64, borderRadius: 16, background: "#ffffff", border: "1px solid #d3dce5", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 28 }}>🎓</div>
              <h2 style={{ fontSize: 18, fontWeight: 500, color: "#0f2c4c" }}>Aucun atelier disponible</h2>
              <p style={{ fontSize: 13, color: "#6a7b8d", maxWidth: 360 }}>
                {isProf ? "Créez votre premier atelier depuis la barre latérale." : "Les ressources seront bientôt disponibles."}
              </p>
            </div>
          ) : !selectedAtelier ? null : (
            <>
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 20, flexWrap: "wrap", gap: 10 }}>
                <div>
                  <h2 style={{ fontSize: isMobile ? 16 : 20, fontWeight: 600, color: "#0f2c4c" }}>{atelierActif?.nom || "Atelier"}</h2>
                  <p style={{ fontSize: 12, color: "#6a7b8d", marginTop: 2 }}>{ressources.length} ressource{ressources.length !== 1 ? "s" : ""}</p>
                </div>
                {isProf && (
                  <button onClick={() => setShowFormRessource(true)}
                    style={{ display: "flex", alignItems: "center", gap: 8, padding: "8px 14px", borderRadius: 8, background: "#1b7f95", border: "none", color: "#fff", fontSize: 12, fontWeight: 500, cursor: "pointer", whiteSpace: "nowrap" }}
                    onMouseEnter={e => e.currentTarget.style.background = "#15697b"}
                    onMouseLeave={e => e.currentTarget.style.background = "#1b7f95"}
                  >+ Ajouter une ressource</button>
                )}
              </div>

              {loadingRessources ? (
                <div style={{ display: "flex", justifyContent: "center", paddingTop: 60 }}>
                  <div style={{ width: 32, height: 32, borderRadius: "50%", border: "2px solid #1b7f95", borderTopColor: "transparent", animation: "spin 0.7s linear infinite" }} />
                </div>
              ) : ressources.length === 0 ? (
                <div style={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", height: "40vh", gap: 12, textAlign: "center" }}>
                  <span style={{ fontSize: 40 }}>📂</span>
                  <p style={{ fontSize: 14, color: "#6a7b8d" }}>Aucune ressource dans cet atelier.</p>
                  {isProf && <button onClick={() => setShowFormRessource(true)} style={{ padding: "8px 20px", borderRadius: 8, background: "#1b7f95", border: "none", color: "#fff", fontSize: 13, cursor: "pointer" }}>+ Ajouter la première ressource</button>}
                </div>
              ) : (
                /* ✅ Grille responsive : 1 col mobile, 2 col tablette, 3+ desktop */
                <div style={{ display: "grid", gridTemplateColumns: isMobile ? "1fr 1fr" : "repeat(auto-fill, minmax(220px, 1fr))", gap: isMobile ? 10 : 16 }}>
                  {ressources.map(r => (
                    <RessourceCard key={r.id} ressource={r} onOpen={setViewerRessource} onDelete={r => setConfirmDelete({ type: "ressource", item: r })} isProf={isProf} />
                  ))}
                </div>
              )}
            </>
          )}
        </div>
      </div>

      {/* ── MODALS ── */}
      {viewerRessource && <RessourceViewer ressource={viewerRessource} onClose={() => setViewerRessource(null)} />}
      {showFormRessource && selectedAtelier && <FormAjoutRessource logicielId={id} atelierId={selectedAtelier} user={user} userData={userData} onClose={() => setShowFormRessource(false)} />}
      {confirmDelete && (
        <ModalConfirm
          message={confirmDelete.type === "atelier" ? `Supprimer l'atelier "${confirmDelete.item.nom}" et toutes ses ressources ?` : `Supprimer la ressource "${confirmDelete.item.titre}" ?`}
          onConfirm={() => confirmDelete.type === "atelier" ? handleDeleteAtelier(confirmDelete.item) : handleDeleteRessource(confirmDelete.item)}
          onCancel={() => setConfirmDelete(null)}
        />
      )}

      <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
    </div>
  );
}