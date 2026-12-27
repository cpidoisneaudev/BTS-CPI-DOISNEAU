// /dashboard/projet/page.js — V2 COMPLET
"use client";

import { useEffect, useState, useRef } from "react";
import { useRouter } from "next/navigation";
import {
  collection, onSnapshot, query, orderBy,
  getDocs, addDoc, serverTimestamp
} from "firebase/firestore";
import { db } from "@/lib/firebase";
import { useAuth } from "@/lib/AuthContext";

function useMediaQuery(q) {
  const [matches, setMatches] = useState(false);
  useEffect(() => {
    const media = window.matchMedia(q);
    setMatches(media.matches);
    const listener = () => setMatches(media.matches);
    media.addEventListener("change", listener);
    return () => media.removeEventListener("change", listener);
  }, [q]);
  return matches;
}

function typeBadgeStyle(type) {
  if (type === "Prototypage")       return { background: "rgba(27,127,149,0.18)", color: "#1b7f95", border: "1px solid rgba(27,127,149,0.35)" };
  if (type === "Collaboratif CPRP") return { background: "rgba(224,123,57,0.18)", color: "#c8621e", border: "1px solid rgba(224,123,57,0.35)" };
  if (type === "Projet final")      return { background: "rgba(157,149,232,0.18)", color: "#6f63d0", border: "1px solid rgba(157,149,232,0.35)" };
  return { background: "#d3dce5", color: "#4b5d70", border: "1px solid #c5d2df" };
}

function niveauBadge(niveau) {
  if (niveau === "Débutant")      return { background: "#dcf3e3", color: "#1a7f37" };
  if (niveau === "Intermédiaire") return { background: "#fbeed8", color: "#9a6700" };
  return                                 { background: "#fbe0e0", color: "#cf222e" };
}

async function uploadImageCloudinary(file) {
  const formData = new FormData();
  formData.append("file", file);
  formData.append("upload_preset", process.env.NEXT_PUBLIC_CLOUDINARY_UPLOAD_PRESET || "cpi_doisneau");
  formData.append("folder", "projets");
  const res = await fetch(
    `https://api.cloudinary.com/v1_1/${process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME || "dckfu8vbw"}/image/upload`,
    { method: "POST", body: formData }
  );
  const data = await res.json();
  return data.secure_url;
}

function ModalAjoutProjet({ onClose, onSuccess, userData }) {
  const [etape, setEtape] = useState(1);
  const [saving, setSaving] = useState(false);
  const [imagePreview, setImagePreview] = useState(null);
  const [imageFile, setImageFile] = useState(null);
  const [livrable, setLivrable] = useState("");
  const [travail, setTravail] = useState("");
  const fileInputRef = useRef(null);

  const [form, setForm] = useState({
    titre: "",
    type: "Prototypage",
    annee: new Date().getFullYear().toString(),
    groupe: "",
    niveau: "Intermédiaire",
    description: "",
    duree: "",
    livrables: [],
    travaux: [],
    statut: "publié",
  });

  const set = (k, v) => setForm(f => ({ ...f, [k]: v }));

  const handleImage = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    setImageFile(file);
    const reader = new FileReader();
    reader.onload = ev => setImagePreview(ev.target.result);
    reader.readAsDataURL(file);
  };

  const addLivrable = () => {
    if (!livrable.trim()) return;
    set("livrables", [...form.livrables, livrable.trim()]);
    setLivrable("");
  };

  const removeLivrable = (i) => set("livrables", form.livrables.filter((_, idx) => idx !== i));

  const addTravail = () => {
    if (!travail.trim()) return;
    set("travaux", [...form.travaux, travail.trim()]);
    setTravail("");
  };

  const removeTravail = (i) => set("travaux", form.travaux.filter((_, idx) => idx !== i));

  const handleSubmit = async () => {
    if (!form.titre.trim() || !form.description.trim()) return;
    setSaving(true);
    try {
      let imageUrl = "";
      if (imageFile) imageUrl = await uploadImageCloudinary(imageFile);
      await addDoc(collection(db, "projets"), {
        ...form,
        image: imageUrl,
        profId: userData?.uid || "",
        profNom: userData?.displayName || userData?.prenom + " " + userData?.nom || "",
        createdAt: serverTimestamp(),
      });
      onSuccess?.();
      onClose();
    } catch (err) {
      console.error(err);
    } finally {
      setSaving(false);
    }
  };

  const inputStyle = {
    width: "100%", padding: "9px 12px", borderRadius: 8, fontSize: 13,
    background: "#e8eef4", border: "1px solid #c5d2df", color: "#0f2c4c",
    outline: "none", boxSizing: "border-box",
  };
  const labelStyle = { fontSize: 11, color: "#4b5d70", fontWeight: 600, marginBottom: 5, display: "block", textTransform: "uppercase", letterSpacing: "0.05em" };
  const fieldStyle = { marginBottom: 14 };

  const TYPES = ["Prototypage", "Collaboratif CPRP", "Projet final"];
  const NIVEAUX = ["Débutant", "Intermédiaire", "Avancé"];
  const ANNEES = ["2022-2023", "2023-2024", "2024-2025", "2025-2026", "2026-2027"];
  const GROUPES = ["Groupe A", "Groupe B", "Groupe de 2", "Groupe de 3", "Groupe de 4", "Groupe de 5", "Binôme CPI / CPRP"];

  const typeColors = {
    "Prototypage":       { active: "#1b7f95", activeBg: "rgba(27,127,149,0.2)", border: "rgba(27,127,149,0.5)" },
    "Collaboratif CPRP": { active: "#c8621e", activeBg: "rgba(224,123,57,0.2)", border: "rgba(224,123,57,0.5)" },
    "Projet final":      { active: "#6f63d0", activeBg: "rgba(157,149,232,0.2)", border: "rgba(157,149,232,0.5)" },
  };

  const ETAPES = ["Informations", "Détails", "Livrables & Travaux"];

  return (
    <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.75)", zIndex: 1000, display: "flex", alignItems: "center", justifyContent: "center", padding: 16 }}
      onClick={e => e.target === e.currentTarget && onClose()}>
      <div style={{ background: "#ffffff", border: "1px solid #c5d2df", borderRadius: 16, width: "100%", maxWidth: 540, maxHeight: "90vh", overflow: "hidden", display: "flex", flexDirection: "column" }}>

        <div style={{ padding: "20px 24px 16px", borderBottom: "1px solid #d3dce5", display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <div>
            <h2 style={{ fontSize: 16, fontWeight: 700, color: "#0f2c4c", margin: 0 }}>Ajouter un projet étudiant</h2>
            <p style={{ fontSize: 11, color: "#6a7b8d", margin: "3px 0 0" }}>Étape {etape} / 3 — {ETAPES[etape - 1]}</p>
          </div>
          <button onClick={onClose} style={{ background: "none", border: "none", color: "#4b5d70", fontSize: 18, cursor: "pointer", lineHeight: 1 }}>✕</button>
        </div>

        <div style={{ height: 3, background: "#d3dce5" }}>
          <div style={{ height: "100%", background: "#1b7f95", width: `${(etape / 3) * 100}%`, transition: "width 0.3s ease", borderRadius: 2 }} />
        </div>

        <div style={{ flex: 1, overflowY: "auto", padding: "20px 24px" }}>

          {etape === 1 && (
            <div>
              <div style={fieldStyle}>
                <label style={labelStyle}>Type de projet *</label>
                <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                  {TYPES.map(t => {
                    const c = typeColors[t];
                    const isActive = form.type === t;
                    return (
                      <button key={t} onClick={() => set("type", t)}
                        style={{ padding: "7px 14px", borderRadius: 8, fontSize: 12, fontWeight: 600, cursor: "pointer", transition: "all 0.15s", border: `1px solid ${isActive ? c.border : "#c5d2df"}`, background: isActive ? c.activeBg : "transparent", color: isActive ? c.active : "#4b5d70" }}>
                        {t}
                      </button>
                    );
                  })}
                </div>
              </div>
              <div style={fieldStyle}>
                <label style={labelStyle}>Titre du projet *</label>
                <input style={inputStyle} value={form.titre} onChange={e => set("titre", e.target.value)} placeholder="Ex: Bras articulé Pick & Place" />
              </div>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12, marginBottom: 14 }}>
                <div>
                  <label style={labelStyle}>Année scolaire</label>
                  <select style={inputStyle} value={form.annee} onChange={e => set("annee", e.target.value)}>
                    {ANNEES.map(a => <option key={a} value={a}>{a}</option>)}
                  </select>
                </div>
                <div>
                  <label style={labelStyle}>Groupe</label>
                  <select style={inputStyle} value={form.groupe} onChange={e => set("groupe", e.target.value)}>
                    <option value="">-- Sélectionner --</option>
                    {GROUPES.map(g => <option key={g} value={g}>{g}</option>)}
                  </select>
                </div>
              </div>
              <div style={fieldStyle}>
                <label style={labelStyle}>Niveau de difficulté</label>
                <div style={{ display: "flex", gap: 8 }}>
                  {NIVEAUX.map(n => {
                    const colors = { "Débutant": "#1a7f37", "Intermédiaire": "#9a6700", "Avancé": "#cf222e" };
                    const isActive = form.niveau === n;
                    return (
                      <button key={n} onClick={() => set("niveau", n)}
                        style={{ flex: 1, padding: "7px 0", borderRadius: 8, fontSize: 11, fontWeight: 600, cursor: "pointer", transition: "all 0.15s", border: `1px solid ${isActive ? colors[n] + "88" : "#c5d2df"}`, background: isActive ? colors[n] + "22" : "transparent", color: isActive ? colors[n] : "#4b5d70" }}>
                        {n}
                      </button>
                    );
                  })}
                </div>
              </div>
              <div style={fieldStyle}>
                <label style={labelStyle}>Visibilité</label>
                <div style={{ display: "flex", gap: 8 }}>
                  {[{ v: "publié", label: "✅ Publié", color: "#1a7f37" }, { v: "brouillon", label: "🔒 Brouillon", color: "#4b5d70" }].map(({ v, label, color }) => (
                    <button key={v} onClick={() => set("statut", v)}
                      style={{ flex: 1, padding: "7px 0", borderRadius: 8, fontSize: 11, fontWeight: 600, cursor: "pointer", border: `1px solid ${form.statut === v ? color + "88" : "#c5d2df"}`, background: form.statut === v ? color + "22" : "transparent", color: form.statut === v ? color : "#4b5d70" }}>
                      {label}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {etape === 2 && (
            <div>
              <div style={fieldStyle}>
                <label style={labelStyle}>Description *</label>
                <textarea style={{ ...inputStyle, height: 90, resize: "vertical" }} value={form.description} onChange={e => set("description", e.target.value)} placeholder="Décrivez le projet, son contexte et ses objectifs..." />
              </div>
              <div style={fieldStyle}>
                <label style={labelStyle}>Durée</label>
                <input style={inputStyle} value={form.duree} onChange={e => set("duree", e.target.value)} placeholder="Ex: 6 semaines, 3 mois, 1 semestre..." />
              </div>
              <div style={fieldStyle}>
                <label style={labelStyle}>Image du projet</label>
                <div style={{ border: "1px dashed #c5d2df", borderRadius: 10, padding: 16, textAlign: "center", cursor: "pointer", background: "#e8eef4", position: "relative" }}
                  onClick={() => fileInputRef.current?.click()}>
                  {imagePreview ? (
                    <div style={{ position: "relative" }}>
                      <img src={imagePreview} alt="preview" style={{ width: "100%", height: 140, objectFit: "cover", borderRadius: 8, display: "block" }} />
                    </div>
                  ) : (
                    <>
                      <div style={{ fontSize: 28, marginBottom: 8 }}>🖼️</div>
                      <p style={{ fontSize: 12, color: "#6a7b8d", margin: 0 }}>Cliquez pour uploader une image</p>
                      <p style={{ fontSize: 10, color: "#8a99a8", margin: "4px 0 0" }}>JPG, PNG — max 5 Mo</p>
                    </>
                  )}
                  <input ref={fileInputRef} type="file" accept="image/*" style={{ display: "none" }} onChange={handleImage} />
                </div>
              </div>
            </div>
          )}

          {etape === 3 && (
            <div>
              <div style={fieldStyle}>
                <label style={labelStyle}>Livrables attendus</label>
                <div style={{ display: "flex", gap: 8, marginBottom: 8 }}>
                  <input style={{ ...inputStyle, flex: 1 }} value={livrable} onChange={e => setLivrable(e.target.value)}
                    onKeyDown={e => e.key === "Enter" && addLivrable()}
                    placeholder="Ex: Dossier de conception CAO..." />
                  <button onClick={addLivrable}
                    style={{ padding: "9px 14px", borderRadius: 8, background: "#1b7f95", border: "none", color: "#fff", fontSize: 13, cursor: "pointer", fontWeight: 600, flexShrink: 0 }}>+</button>
                </div>
                {form.livrables.length > 0 && (
                  <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                    {form.livrables.map((l, i) => (
                      <div key={i} style={{ display: "flex", alignItems: "center", gap: 8, background: "#e8eef4", border: "1px solid #d3dce5", borderRadius: 6, padding: "6px 10px" }}>
                        <span style={{ color: "#1a7f37", fontSize: 12 }}>✓</span>
                        <span style={{ flex: 1, fontSize: 12, color: "#34475a" }}>{l}</span>
                        <button onClick={() => removeLivrable(i)} style={{ background: "none", border: "none", color: "#cf222e", cursor: "pointer", fontSize: 14, lineHeight: 1, padding: 0 }}>✕</button>
                      </div>
                    ))}
                  </div>
                )}
                {form.livrables.length === 0 && <p style={{ fontSize: 11, color: "#8a99a8", margin: 0 }}>Aucun livrable ajouté</p>}
              </div>
              <div style={fieldStyle}>
                <label style={labelStyle}>Travaux à réaliser</label>
                <div style={{ display: "flex", gap: 8, marginBottom: 8 }}>
                  <input style={{ ...inputStyle, flex: 1 }} value={travail} onChange={e => setTravail(e.target.value)}
                    onKeyDown={e => e.key === "Enter" && addTravail()}
                    placeholder="Ex: Modélisation 3D sous SolidWorks..." />
                  <button onClick={addTravail}
                    style={{ padding: "9px 14px", borderRadius: 8, background: "#d3dce5", border: "1px solid #c5d2df", color: "#0f2c4c", fontSize: 13, cursor: "pointer", fontWeight: 600, flexShrink: 0 }}>+</button>
                </div>
                {form.travaux.length > 0 && (
                  <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                    {form.travaux.map((t, i) => (
                      <div key={i} style={{ display: "flex", alignItems: "center", gap: 8, background: "#e8eef4", border: "1px solid #d3dce5", borderRadius: 6, padding: "6px 10px" }}>
                        <span style={{ color: "#1b7f95", fontSize: 12 }}>→</span>
                        <span style={{ flex: 1, fontSize: 12, color: "#34475a" }}>{t}</span>
                        <button onClick={() => removeTravail(i)} style={{ background: "none", border: "none", color: "#cf222e", cursor: "pointer", fontSize: 14, lineHeight: 1, padding: 0 }}>✕</button>
                      </div>
                    ))}
                  </div>
                )}
                {form.travaux.length === 0 && <p style={{ fontSize: 11, color: "#8a99a8", margin: 0 }}>Aucun travail ajouté</p>}
              </div>
              <div style={{ background: "#e8eef4", border: "1px solid #d3dce5", borderRadius: 10, padding: "12px 14px" }}>
                <p style={{ fontSize: 11, color: "#6a7b8d", fontWeight: 600, textTransform: "uppercase", marginBottom: 8 }}>Récapitulatif</p>
                <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
                  {[
                    { label: "Titre", val: form.titre || "—" },
                    { label: "Type", val: form.type },
                    { label: "Année", val: form.annee },
                    { label: "Groupe", val: form.groupe || "—" },
                    { label: "Niveau", val: form.niveau },
                  ].map(({ label, val }) => (
                    <div key={label} style={{ display: "flex", gap: 8, fontSize: 12 }}>
                      <span style={{ color: "#6a7b8d", width: 60, flexShrink: 0 }}>{label}</span>
                      <span style={{ color: "#0f2c4c" }}>{val}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>

        <div style={{ padding: "14px 24px", borderTop: "1px solid #d3dce5", display: "flex", gap: 10, justifyContent: "space-between" }}>
          <button onClick={() => etape > 1 ? setEtape(e => e - 1) : onClose()}
            style={{ padding: "9px 18px", borderRadius: 8, background: "transparent", border: "1px solid #c5d2df", color: "#4b5d70", fontSize: 13, cursor: "pointer", fontWeight: 500 }}>
            {etape === 1 ? "Annuler" : "← Retour"}
          </button>
          {etape < 3 ? (
            <button onClick={() => setEtape(e => e + 1)}
              disabled={etape === 1 && !form.titre.trim()}
              style={{ padding: "9px 22px", borderRadius: 8, background: etape === 1 && !form.titre.trim() ? "#d3dce5" : "#1b7f95", border: "none", color: etape === 1 && !form.titre.trim() ? "#8a99a8" : "#fff", fontSize: 13, fontWeight: 600, cursor: etape === 1 && !form.titre.trim() ? "not-allowed" : "pointer" }}>
              Suivant →
            </button>
          ) : (
            <button onClick={handleSubmit} disabled={saving || !form.description.trim()}
              style={{ padding: "9px 22px", borderRadius: 8, background: saving ? "#d3dce5" : "#1b7f95", border: "none", color: saving ? "#8a99a8" : "#fff", fontSize: 13, fontWeight: 600, cursor: saving ? "not-allowed" : "pointer" }}>
              {saving ? "Enregistrement..." : "✓ Publier le projet"}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

export default function DashboardProjetPage() {
  const { user, userData } = useAuth();
  const router = useRouter();
  const isMobile = useMediaQuery("(max-width: 768px)");

  const [projets, setProjets] = useState([]);
  const [ressourcesCounts, setRessourcesCounts] = useState({});
  const [loadingProjets, setLoadingProjets] = useState(true);
  const [filtreActif, setFiltreActif] = useState("Tous");
  const [showModal, setShowModal] = useState(false);
  const [successMsg, setSuccessMsg] = useState(false);

  const isProf = userData?.role === "PROF" || userData?.role === "ADMIN";

  useEffect(() => { if (user === null) router.push("/login"); }, [user]);

  useEffect(() => {
    if (!user) return;
    const unsub = onSnapshot(
      query(collection(db, "projets"), orderBy("createdAt", "desc")),
      async (snap) => {
        const data = snap.docs.map(d => ({ id: d.id, ...d.data() }));
        const visibles = isProf ? data : data.filter(p => p.statut === "publié");
        setProjets(visibles);
        setLoadingProjets(false);
        const counts = {};
        await Promise.all(data.map(async (p) => {
          try {
            const r = await getDocs(collection(db, "projets", p.id, "ressources"));
            counts[p.id] = r.size;
          } catch { counts[p.id] = 0; }
        }));
        setRessourcesCounts(counts);
      }
    );
    return () => unsub();
  }, [user, isProf]);

  if (!user || !userData) return null;

  const FILTRES = ["Tous", "Prototypage", "Collaboratif CPRP", "Projet final"];

  const projetsFiltres = filtreActif === "Tous"
    ? projets
    : projets.filter(p => p.type === filtreActif);

  const handleSuccess = () => {
    setSuccessMsg(true);
    setTimeout(() => setSuccessMsg(false), 3000);
  };

  // ✅ IMAGES MODIFIÉES ICI
  const TYPES_INFO = [
    {
      icon: "🖨️",
      titre: "Projet de prototypage",
      desc: "Conception, fabrication de pièces, assemblage et tests pour valider la faisabilité.",
      tags: ["Impression 3D", "Assemblage", "Tests"],
      tagColor: "#1b7f95", tagBg: "rgba(27,127,149,0.2)",
      image: "/prototypage.jpg",
      accent: "#1b7f95", iconBg: "#dbe8f5",
    },
    {
      icon: "🤝",
      titre: "Projet collaboratif avec CPRP",
      desc: "Collaboration avec les techniciens d'usinage (CPRP) pour concevoir et fabriquer des sous-ensembles.",
      tags: ["CAO", "Usinage CNC", "Métrologie"],
      tagColor: "#c8621e", tagBg: "rgba(224,123,57,0.2)",
      image: "/collaboratif.jpg",
      accent: "#c8621e", iconBg: "#3a2010",
    },
    {
      icon: "🏆",
      titre: "Projet final U51 (6 mois)",
      desc: "Projet industriel complet répondant à un besoin réel d'entreprise ou de centre de recherche.",
      tags: ["CAO avancée", "Simulation", "Soutenance"],
      tagColor: "#6f63d0", tagBg: "rgba(157,149,232,0.2)",
      image: "/projetU51.jpg",
      accent: "#6f63d0", iconBg: "#1a1a3a",
    },
  ];

  return (
    <div style={{ minHeight: "100vh", background: "#e8eef4", color: "#0f2c4c", fontFamily: "sans-serif", overflowX: "hidden" }}>

      {showModal && (
        <ModalAjoutProjet
          onClose={() => setShowModal(false)}
          onSuccess={handleSuccess}
          userData={userData}
        />
      )}

      {successMsg && (
        <div style={{ position: "fixed", top: 80, right: 20, zIndex: 999, background: "#dcf3e3", border: "1px solid #1a7f37", borderRadius: 10, padding: "12px 18px", color: "#1a7f37", fontSize: 13, fontWeight: 600, boxShadow: "0 4px 20px rgba(0,0,0,0.4)", display: "flex", alignItems: "center", gap: 8 }}>
          ✓ Projet ajouté avec succès !
        </div>
      )}

      <div style={{ maxWidth: 1100, margin: "0 auto", padding: isMobile ? "16px 12px" : "32px 24px", boxSizing: "border-box", width: "100%" }}>

        {/* HERO */}
        <div style={{ borderRadius: 16, overflow: "hidden", position: "relative", marginBottom: 28, minHeight: isMobile ? 260 : 320 }}>
          <div style={{ position: "absolute", inset: 0, backgroundImage: "url('/hero_projets.png')", backgroundSize: "cover", backgroundPosition: "center", zIndex: 0 }} />
          <div style={{ position: "absolute", inset: 0, background: isMobile ? "rgba(255,255,255,0.85)" : "linear-gradient(90deg, rgba(255,255,255,0.97) 0%, rgba(255,255,255,0.85) 55%, rgba(255,255,255,0.35) 100%)", zIndex: 1 }} />
          <div style={{ position: "relative", zIndex: 2, padding: isMobile ? "28px 20px" : "52px 44px", maxWidth: 600 }}>
            <div style={{ display: "inline-flex", alignItems: "center", gap: 6, background: "rgba(27,127,149,0.2)", border: "1px solid rgba(27,127,149,0.4)", borderRadius: 99, padding: "4px 12px", fontSize: 10, color: "#1b7f95", fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.08em", marginBottom: 16 }}>
              🎓 Projets BTS CPI
            </div>
            <h1 style={{ fontSize: isMobile ? 24 : 36, fontWeight: 800, color: "#0f2c4c", marginBottom: 12, lineHeight: 1.2 }}>
              Concevoir. Prototyper.<br />
              <span style={{ color: "#1b7f95" }}>Innover.</span>
            </h1>
            <p style={{ fontSize: isMobile ? 13 : 15, color: "#4b5d70", marginBottom: 24, lineHeight: 1.7, maxWidth: 460 }}>
              Retrouvez ici tous les projets réalisés par les étudiants BTS CPI du Lycée Robert Doisneau — de l'idée au prototype, chaque projet témoigne d'un savoir-faire concret.
            </p>
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 24 }}>
              {[
                { label: "🎓 Apprendre en faisant", color: "#1a7f37", bg: "#dcf3e3" },
                { label: "🤝 Collaborer et innover", color: "#9a6700", bg: "#fbeed8" },
                { label: "🎯 Besoins industriels réels", color: "#1b7f95", bg: "rgba(27,127,149,0.18)" },
              ].map(({ label, color, bg }) => (
                <span key={label} style={{ display: "inline-flex", alignItems: "center", padding: "5px 12px", fontSize: 11, color, background: bg, borderRadius: 99, border: `1px solid ${color}33`, fontWeight: 500 }}>{label}</span>
              ))}
            </div>
            <div style={{ display: "flex", gap: isMobile ? 16 : 28, flexWrap: "wrap" }}>
              {[
                { val: projets.length, label: "Projets" },
                { val: "3", label: "Types" },
                { val: "2", label: "Promos" },
              ].map(({ val, label }) => (
                <div key={label}>
                  <div style={{ fontSize: isMobile ? 20 : 26, fontWeight: 800, color: "#0f2c4c" }}>{val}</div>
                  <div style={{ fontSize: 11, color: "#6a7b8d" }}>{label}</div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* 3 TYPES DE PROJETS */}
        <div style={{ marginBottom: 28 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 16 }}>
            <div style={{ width: 4, height: 18, background: "#1b7f95", borderRadius: 2 }} />
            <h2 style={{ fontSize: isMobile ? 14 : 17, fontWeight: 700, color: "#0f2c4c" }}>Nos 3 types de projets</h2>
          </div>
          <div style={{ display: "grid", gridTemplateColumns: isMobile ? "1fr" : "repeat(3, 1fr)", gap: 12 }}>
            {TYPES_INFO.map((type, i) => (
              <div key={i}
                style={{ borderRadius: 14, overflow: "hidden", border: "1px solid #d3dce5", cursor: "pointer", transition: "border-color 0.2s, transform 0.2s", position: "relative", minHeight: isMobile ? 170 : 210 }}
                onMouseEnter={e => { e.currentTarget.style.borderColor = type.accent; e.currentTarget.style.transform = "translateY(-3px)"; }}
                onMouseLeave={e => { e.currentTarget.style.borderColor = "#d3dce5"; e.currentTarget.style.transform = "translateY(0)"; }}>
                <div style={{ position: "absolute", inset: 0, backgroundImage: `url('${type.image}')`, backgroundSize: "cover", backgroundPosition: "center", zIndex: 0 }} />
                <div style={{ position: "absolute", inset: 0, background: "linear-gradient(135deg, rgba(255,255,255,0.95) 0%, rgba(255,255,255,0.6) 100%)", zIndex: 1 }} />
                <div style={{ position: "relative", zIndex: 2, padding: isMobile ? 16 : 20 }}>
                  <div style={{ width: 38, height: 38, borderRadius: 9, background: type.iconBg, border: `1px solid ${type.accent}44`, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 18, marginBottom: 12 }}>
                    {type.icon}
                  </div>
                  <h3 style={{ fontSize: isMobile ? 13 : 14, fontWeight: 700, color: "#0f2c4c", marginBottom: 6, lineHeight: 1.3 }}>{type.titre}</h3>
                  <p style={{ fontSize: 11, color: "#34475a", lineHeight: 1.6, marginBottom: 10 }}>{type.desc}</p>
                  <div style={{ display: "flex", gap: 5, flexWrap: "wrap" }}>
                    {type.tags.map(tag => (
                      <span key={tag} style={{ fontSize: 10, padding: "2px 8px", borderRadius: 4, background: type.tagBg, color: type.tagColor, fontWeight: 600, border: `1px solid ${type.accent}33` }}>{tag}</span>
                    ))}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* PROJETS RÉALISÉS */}
        <div style={{ marginBottom: 28 }}>
          <div style={{ display: "flex", alignItems: isMobile ? "flex-start" : "center", justifyContent: "space-between", marginBottom: 14, flexWrap: "wrap", gap: 10 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
              <div style={{ width: 4, height: 18, background: "#1b7f95", borderRadius: 2 }} />
              <h2 style={{ fontSize: isMobile ? 14 : 17, fontWeight: 700, color: "#0f2c4c" }}>
                Projets réalisés{" "}
                <span style={{ fontSize: 11, color: "#6a7b8d", fontWeight: 400 }}>(années précédentes)</span>
              </h2>
            </div>
            {isProf && (
              <button onClick={() => setShowModal(true)}
                style={{ display: "inline-flex", alignItems: "center", gap: 6, padding: "7px 16px", borderRadius: 8, background: "#1b7f95", border: "none", color: "#fff", fontSize: 12, fontWeight: 600, cursor: "pointer", flexShrink: 0 }}
                onMouseEnter={e => e.currentTarget.style.background = "#15697b"}
                onMouseLeave={e => e.currentTarget.style.background = "#1b7f95"}>
                + Ajouter un projet
              </button>
            )}
          </div>

          <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 16 }}>
            <div style={{ display: "flex", gap: 6, overflowX: "auto", flex: 1, paddingBottom: 2 }}>
              {FILTRES.map((f) => (
                <button key={f} onClick={() => setFiltreActif(f)}
                  style={{ padding: "5px 12px", borderRadius: 20, fontSize: 11, fontWeight: 500, border: "1px solid", cursor: "pointer", transition: "all 0.15s", flexShrink: 0,
                    background: filtreActif === f ? "#1b7f95" : "transparent",
                    borderColor: filtreActif === f ? "#1b7f95" : "#c5d2df",
                    color: filtreActif === f ? "#fff" : "#4b5d70",
                  }}>
                  {f}
                  {filtreActif === f && f !== "Tous" && (
                    <span style={{ marginLeft: 4, background: "rgba(255,255,255,0.25)", borderRadius: 99, padding: "0 5px", fontSize: 10 }}>
                      {projetsFiltres.length}
                    </span>
                  )}
                </button>
              ))}
            </div>
            {!isMobile && (
              <button
                onClick={() => router.push("/projet/tous")}
                style={{ display: "flex", alignItems: "center", gap: 5, padding: "5px 14px", borderRadius: 20, background: "transparent", border: "1px solid #c5d2df", color: "#4b5d70", fontSize: 11, fontWeight: 500, cursor: "pointer", whiteSpace: "nowrap", flexShrink: 0, transition: "all 0.15s" }}
                onMouseEnter={e => { e.currentTarget.style.borderColor = "#1b7f95"; e.currentTarget.style.color = "#1b7f95"; }}
                onMouseLeave={e => { e.currentTarget.style.borderColor = "#c5d2df"; e.currentTarget.style.color = "#4b5d70"; }}>
                Voir tous les projets →
              </button>
            )}
          </div>

          {loadingProjets ? (
            <div style={{ display: "grid", gridTemplateColumns: isMobile ? "1fr 1fr" : "repeat(4,1fr)", gap: 12 }}>
              {[1,2,3,4].map(i => (
                <div key={i} style={{ background: "#ffffff", border: "1px solid #d3dce5", borderRadius: 12, overflow: "hidden" }}>
                  <div style={{ width: "100%", aspectRatio: "4/3", background: "#d3dce5" }} />
                  <div style={{ padding: 12 }}>
                    <div style={{ height: 12, background: "#d3dce5", borderRadius: 4, marginBottom: 8 }} />
                    <div style={{ height: 10, background: "#d3dce5", borderRadius: 4, width: "60%" }} />
                  </div>
                </div>
              ))}
            </div>
          ) : projetsFiltres.length === 0 ? (
            <div style={{ background: "#ffffff", border: "1px dashed #d3dce5", borderRadius: 12, padding: "50px 20px", textAlign: "center" }}>
              <div style={{ fontSize: 36, marginBottom: 10 }}>📂</div>
              <p style={{ color: "#6a7b8d", fontSize: 13, marginBottom: 6 }}>
                {filtreActif === "Tous" ? "Aucun projet disponible pour l'instant." : `Aucun projet "${filtreActif}" pour l'instant.`}
              </p>
              {isProf && (
                <button onClick={() => setShowModal(true)}
                  style={{ marginTop: 10, padding: "8px 16px", borderRadius: 8, background: "#1b7f95", border: "none", color: "#fff", fontSize: 12, fontWeight: 600, cursor: "pointer" }}>
                  + Ajouter le premier projet
                </button>
              )}
            </div>
          ) : (
            <div style={{ display: "grid", gridTemplateColumns: isMobile ? "1fr 1fr" : "repeat(auto-fill, minmax(220px,1fr))", gap: isMobile ? 10 : 14 }}>
              {projetsFiltres.map(projet => {
                const typeBadge = typeBadgeStyle(projet.type);
                const niveauStyle = niveauBadge(projet.niveau);
                return (
                  <div key={projet.id}
                    onClick={() => router.push(`/projet/${projet.id}`)}
                    style={{ background: "#ffffff", border: "1px solid #d3dce5", borderRadius: 12, overflow: "hidden", cursor: "pointer", transition: "all 0.2s" }}
                    onMouseEnter={e => { e.currentTarget.style.borderColor = "#1b7f95"; e.currentTarget.style.transform = "translateY(-3px)"; e.currentTarget.style.boxShadow = "0 8px 24px rgba(27,127,149,0.12)"; }}
                    onMouseLeave={e => { e.currentTarget.style.borderColor = "#d3dce5"; e.currentTarget.style.transform = "translateY(0)"; e.currentTarget.style.boxShadow = "none"; }}>
                    <div style={{ width: "100%", aspectRatio: "4/3", background: "#e8eef4", position: "relative", overflow: "hidden" }}>
                      {projet.image
                        ? <img src={projet.image} alt={projet.titre} style={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }} />
                        : <div style={{ width: "100%", height: "100%", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 30, background: "linear-gradient(135deg,#ffffff,#eef3f8)" }}>🔧</div>
                      }
                      {projet.type && (
                        <div style={{ position: "absolute", bottom: 8, left: 8, fontSize: 9, padding: "3px 8px", borderRadius: 4, fontWeight: 700, ...typeBadge }}>
                          {projet.type}
                        </div>
                      )}
                      {projet.niveau && (
                        <div style={{ position: "absolute", top: 8, left: 8, fontSize: 9, padding: "3px 8px", borderRadius: 4, fontWeight: 600, background: niveauStyle.background, color: niveauStyle.color }}>
                          {projet.niveau}
                        </div>
                      )}
                      <div style={{ position: "absolute", top: 8, right: 8, width: 24, height: 24, borderRadius: 6, background: "rgba(255,255,255,0.7)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 11, color: "#4b5d70" }}>🔖</div>
                    </div>
                    <div style={{ padding: isMobile ? 10 : 12 }}>
                      <h3 style={{ fontSize: isMobile ? 11 : 13, fontWeight: 700, color: "#0f2c4c", marginBottom: 4, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{projet.titre}</h3>
                      <p style={{ fontSize: 11, color: "#4b5d70", lineHeight: 1.5, marginBottom: 8, display: "-webkit-box", WebkitLineClamp: 2, WebkitBoxOrient: "vertical", overflow: "hidden" }}>{projet.description}</p>
                      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", paddingTop: 8, borderTop: "1px solid #d3dce5" }}>
                        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                          {projet.annee && <span style={{ fontSize: 10, color: "#6a7b8d" }}>📅 {projet.annee}</span>}
                          {projet.groupe && <span style={{ fontSize: 10, color: "#6a7b8d" }}>👥 {projet.groupe}</span>}
                          {!projet.annee && !projet.groupe && projet.profNom && (
                            <span style={{ fontSize: 10, color: "#6a7b8d" }}>👤 {projet.profNom.split(" ")[0]}</span>
                          )}
                        </div>
                        <div style={{ width: 22, height: 22, borderRadius: "50%", background: "#dbe8f5", border: "1px solid #1b7f95", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 10, color: "#1b7f95" }}>→</div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* CTA BANNIÈRE */}
        <div style={{ borderRadius: 16, overflow: "hidden", position: "relative", marginBottom: 24, minHeight: isMobile ? 220 : 180 }}>
          <div style={{ position: "absolute", inset: 0, backgroundImage: "url('https://images.unsplash.com/photo-1504328345606-18bbc8c9d7d1?w=1400&q=80')", backgroundSize: "cover", backgroundPosition: "center", zIndex: 0 }} />
          <div style={{ position: "absolute", inset: 0, background: isMobile ? "rgba(255,255,255,0.9)" : "linear-gradient(90deg, rgba(13,17,13,0.96) 45%, rgba(255,255,255,0.5) 100%)", zIndex: 1 }} />
          <div style={{ position: "relative", zIndex: 2, padding: isMobile ? "28px 20px" : "40px 44px", maxWidth: 520 }}>
            <h2 style={{ fontSize: isMobile ? 18 : 24, fontWeight: 800, color: "#0f2c4c", marginBottom: 10, lineHeight: 1.25 }}>
              Vous avez une idée ?<br />Faisons-la devenir réalité !
            </h2>
            <p style={{ fontSize: isMobile ? 12 : 13, color: "#4b5d70", lineHeight: 1.7, marginBottom: 20, maxWidth: 400 }}>
              Proposez votre projet ou rejoignez une équipe pour relever de nouveaux défis et développer des solutions innovantes.
            </p>
            <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
              {isProf ? (
                <button onClick={() => setShowModal(true)}
                  style={{ display: "flex", alignItems: "center", gap: 6, padding: isMobile ? "9px 18px" : "11px 22px", borderRadius: 10, background: "#1b7f95", border: "none", color: "#fff", fontSize: 13, fontWeight: 600, cursor: "pointer" }}
                  onMouseEnter={e => e.currentTarget.style.background = "#15697b"}
                  onMouseLeave={e => e.currentTarget.style.background = "#1b7f95"}>
                  + Ajouter un projet →
                </button>
              ) : (
                <button
                  style={{ display: "flex", alignItems: "center", gap: 6, padding: isMobile ? "9px 18px" : "11px 22px", borderRadius: 10, background: "#1b7f95", border: "none", color: "#fff", fontSize: 13, fontWeight: 600, cursor: "pointer" }}
                  onMouseEnter={e => e.currentTarget.style.background = "#15697b"}
                  onMouseLeave={e => e.currentTarget.style.background = "#1b7f95"}>
                  Proposer une idée →
                </button>
              )}
              <button
                style={{ padding: isMobile ? "9px 18px" : "11px 22px", borderRadius: 10, background: "rgba(255,255,255,0.08)", border: "1px solid rgba(255,255,255,0.18)", color: "#0f2c4c", fontSize: 13, fontWeight: 500, cursor: "pointer" }}
                onMouseEnter={e => e.currentTarget.style.background = "rgba(255,255,255,0.14)"}
                onMouseLeave={e => e.currentTarget.style.background = "rgba(255,255,255,0.08)"}>
                Rejoindre un projet
              </button>
            </div>
          </div>
        </div>

      </div>
    </div>
  );
}