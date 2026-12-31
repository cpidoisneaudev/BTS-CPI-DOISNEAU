// /dashboard/projet/page.js — V3 : refonte « Nos projets » (formulaire d'ajout conservé)
"use client";

import { useEffect, useMemo, useState, useRef } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import {
  IconHome, IconLock, IconCalendar, IconTarget, IconArrowRight, IconRulerMeasure, IconBuildingFactory, IconCpu, IconTool,
  IconAlertTriangle, IconFileText, IconPencil, IconUsers, IconCircleCheck, IconSettingsCog, IconPlus, IconSearch,
  IconUsersGroup, IconBuilding, IconSchool, IconChevronDown,
} from "@tabler/icons-react";
import { TYPES_PROJET, typeDuProjet } from "@/lib/projets";
import CarteProjet from "@/components/projets/CarteProjet";
import useProjets from "@/components/projets/useProjets";
import {
  collection, onSnapshot, query, orderBy,
  getDocs, addDoc, serverTimestamp
} from "firebase/firestore";
import { auth, db } from "@/lib/firebase";
import { useAuth } from "@/lib/AuthContext";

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
        // Identifiant du compte connecté : exigé par les règles Firestore (chacun gère ses projets)
        profId: auth.currentUser?.uid || userData?.uid || "",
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


// ─────────────────────────────────────────────────────────────────────────────
// Page « Nos projets » (espace privé) — refonte 2026 : charte du site, 3 types
// d'épreuves, formations, partenariats, galerie filtrable (filtres dans l'adresse).
// ─────────────────────────────────────────────────────────────────────────────

const FORMATIONS = [
  { nom: 'BTS CPI', texte: 'Conception, modélisation, dimensionnement et validation des solutions techniques.', icon: IconRulerMeasure, couleur: '#1b7f95' },
  { nom: 'BTS CPRP', texte: 'Industrialisation, optimisation des procédés et fabrication mécanique.', icon: IconBuildingFactory, couleur: '#c8621e' },
  { nom: 'BTS CIEL', texte: 'Électronique, informatique, programmation et systèmes connectés.', icon: IconCpu, couleur: '#6f63d0' },
  { nom: 'Bac Pro TPRPM', texte: 'Usinage et réalisation des pièces mécaniques.', icon: IconTool, couleur: '#1a7f37' },
];
const APPORTS = [
  { icon: IconAlertTriangle, texte: 'Problématiques industrielles réelles' },
  { icon: IconFileText, texte: 'Cahiers des charges' },
  { icon: IconPencil, texte: 'Études de conception' },
  { icon: IconUsers, texte: 'Revues de projet' },
  { icon: IconCircleCheck, texte: 'Développement et validation de solutions techniques' },
];
const NB_INITIAL = 8;
const valeursDistinctes = (liste, champ) =>
  [...new Set(liste.flatMap((p) => (Array.isArray(p[champ]) ? p[champ] : [p[champ]])).filter(Boolean))].sort((a, b) => String(b).localeCompare(String(a), 'fr', { numeric: true }));

function Selecteur({ icon: Icon, label, valeur, options, onChange }) {
  if (!options.length) return null;
  return (
    <label className="flex items-center gap-2 border border-cpi-border rounded-xl px-3 py-2 text-[13px] font-semibold text-cpi-navy bg-white">
      <Icon size={16} className="text-cpi-teal shrink-0" />
      <select value={valeur} onChange={(e) => onChange(e.target.value)} aria-label={label} className="bg-transparent outline-none cursor-pointer">
        <option value="">{label} : tous</option>
        {options.map((o) => <option key={o} value={o}>{o}</option>)}
      </select>
    </label>
  );
}

export default function DashboardProjetPage() {
  const { userData } = useAuth();
  const router = useRouter();
  const params = useSearchParams();
  const { projets, chargement, erreur, estProf } = useProjets();
  const [showModal, setShowModal] = useState(false);
  const [succes, setSucces] = useState(false);

  // Filtres lus dans l'adresse : ils restent en place au retour d'une fiche projet
  const filtres = {
    type: params.get('type') || '',
    q: params.get('q') || '',
    promo: params.get('promo') || '',
    partenaire: params.get('partenaire') || '',
    formation: params.get('formation') || '',
    tous: params.get('tous') === '1',
  };
  const setFiltre = (cle, val) => {
    const p = new URLSearchParams(params.toString());
    if (val) p.set(cle, val); else p.delete(cle);
    router.replace(`/dashboard/projet${p.toString() ? `?${p}` : ''}`, { scroll: false });
  };

  // Position de défilement rendue au retour d'une fiche
  useEffect(() => {
    if (chargement) return;
    const y = Number(sessionStorage.getItem('projetsScroll') || 0);
    if (y) { window.scrollTo(0, y); sessionStorage.removeItem('projetsScroll'); }
  }, [chargement]);
  const memoriserPosition = () => {
    sessionStorage.setItem('projetsScroll', String(window.scrollY));
    sessionStorage.setItem('projetsRetour', `/dashboard/projet${params.toString() ? `?${params}` : ''}`);
  };

  const publies = projets.filter((p) => p.statut === 'publié');
  const promos = valeursDistinctes(projets, 'annee');
  const partenaires = valeursDistinctes(projets, 'partenaire');
  const formations = valeursDistinctes(projets, 'formations');

  const filtres_ = useMemo(() => {
    const q = filtres.q.trim().toLowerCase();
    return projets.filter((p) => {
      const t = typeDuProjet(p);
      if (filtres.type && t?.cle !== filtres.type) return false;
      if (filtres.promo && String(p.annee) !== filtres.promo) return false;
      if (filtres.partenaire && p.partenaire !== filtres.partenaire) return false;
      if (filtres.formation && !(p.formations || []).includes(filtres.formation)) return false;
      if (q && ![p.titre, p.description, p.partenaire, ...(p.travaux || [])].join(' ').toLowerCase().includes(q)) return false;
      return true;
    });
  }, [projets, filtres.type, filtres.promo, filtres.partenaire, filtres.formation, filtres.q]);
  const affiches = filtres.tous ? filtres_ : filtres_.slice(0, NB_INITIAL);

  if (!userData) return null;

  return (
    <div className="max-w-7xl mx-auto px-4 md:px-8 py-6 md:py-8">
      {/* Bandeau */}
      <section className="grid lg:grid-cols-[1.1fr_0.9fr] bg-cpi-navy rounded-2xl overflow-hidden text-white">
        <div className="p-7 md:p-9">
          <p className="text-xs text-white/70 flex items-center gap-1.5"><IconHome size={13} /> Espace CPI / Projets</p>
          <h1 className="font-display font-black text-4xl md:text-[2.6rem] mt-4">Nos projets</h1>
          <p className="font-display italic text-xl md:text-2xl text-[#8fd3e3] mt-1">De l&apos;idée au prototype</p>
          <div className="w-14 h-1 rounded bg-[#4fb3c8] my-4" />
          <p className="text-white/90 leading-relaxed max-w-xl">
            Des projets concrets, menés en équipe : prototypes réalisés au lycée, optimisations conduites avec les autres
            formations et études répondant à des besoins industriels réels.
          </p>
          <div className="flex flex-wrap gap-7 mt-6">
            {[[publies.length, 'projets publiés'], [partenaires.length, 'partenaires'], [promos.length, 'promotions représentées']].map(([n, l]) => (
              <div key={l}><p className="font-display font-black text-2xl">{chargement ? '—' : n}</p><p className="text-xs text-white/75">{l}</p></div>
            ))}
          </div>
          <p className="inline-flex items-center gap-2 mt-5 text-xs bg-white/10 border border-white/20 rounded-full px-3 py-1.5">
            <IconLock size={14} /> Réservé aux étudiants et à l&apos;équipe du BTS CPI
          </p>
        </div>
        <div className="min-h-[220px] bg-cover bg-center" style={{ backgroundImage: 'url(/hero_projets.png)' }} role="img" aria-label="Classeurs des trois types de projets et poste de CAO" />
      </section>

      {/* Les 3 types */}
      <h2 className="font-display font-bold text-2xl text-cpi-navy mt-10">Trois projets au cœur de la formation</h2>
      <p className="text-sm text-cpi-ink mt-1 mb-4">Chaque type de projet correspond à une épreuve du BTS CPI (référentiel 2015).</p>
      <div className="grid md:grid-cols-3 gap-5">
        {TYPES_PROJET.map((t) => (
          <Link key={t.cle} href={`/dashboard/projet/${t.cle}`} className="group bg-white border border-cpi-border rounded-2xl overflow-hidden flex flex-col hover:shadow-md transition">
            <div className="h-40 bg-cover bg-center bg-white" style={{ backgroundImage: `url(${t.image})`, borderBottom: `4px solid ${t.couleur}` }} />
            <div className="p-5 flex flex-col flex-1">
              <span className="self-start text-[11px] font-extrabold px-2.5 py-1 rounded-md" style={{ color: t.couleur, background: t.fond }}>{t.unite} · coef. {t.coef}</span>
              <h3 className="font-display font-bold text-lg text-cpi-navy mt-3">{t.label}</h3>
              <p className="text-[13px] text-cpi-ink leading-relaxed mt-1.5 flex-1">{t.resume}</p>
              <p className="flex gap-4 text-xs font-semibold text-cpi-navy mt-3">
                <span className="inline-flex items-center gap-1"><IconCalendar size={14} />{t.reperes[0].val}</span>
                <span className="inline-flex items-center gap-1"><IconTarget size={14} />{t.competences.map((c) => c.code).join(' · ')}</span>
              </p>
              <span className="mt-4 pt-3 border-t border-cpi-border flex justify-between items-center font-bold text-[14px]" style={{ color: t.couleur }}>
                Découvrir <IconArrowRight size={17} className="group-hover:translate-x-1 transition" />
              </span>
            </div>
          </Link>
        ))}
      </div>

      {/* Formations + partenariats */}
      <h2 className="font-display font-bold text-2xl text-cpi-navy mt-10">Des formations qui travaillent ensemble</h2>
      <p className="text-sm text-cpi-ink mt-1 mb-4">Chaque formation apporte son savoir-faire au projet et s&apos;enrichit de celui des autres.</p>
      <div className="grid lg:grid-cols-[1.45fr_1fr] gap-5">
        <section className="bg-white border border-cpi-border rounded-2xl p-6">
          <h3 className="font-display font-bold text-lg text-cpi-navy">Un réseau de compétences</h3>
          <p className="text-[13px] text-cpi-ink">Pas une chaîne : des échanges dans les deux sens, autour d&apos;un même produit.</p>
          <div className="grid sm:grid-cols-[1fr_140px_1fr] gap-3 items-center mt-4">
            {[FORMATIONS[0], null, FORMATIONS[1], FORMATIONS[2], FORMATIONS[3]].map((f, i) =>
              f === null ? (
                <div key="centre" className="hidden sm:flex row-span-2 h-36 rounded-full bg-cpi-bg border-2 border-dashed border-[#9fb4c7] flex-col items-center justify-center text-center text-xs font-bold text-cpi-navy gap-1">
                  <IconSettingsCog size={28} className="text-cpi-teal" />Le projet
                  <span className="font-normal text-[11px]">un produit,<br />plusieurs regards</span>
                </div>
              ) : (
                <div key={f.nom} className="border border-cpi-border rounded-xl px-3.5 py-3 text-xs leading-relaxed text-cpi-ink" style={{ borderLeft: `4px solid ${f.couleur}`, gridColumn: i === 3 ? 1 : undefined }}>
                  <p className="flex items-center gap-1.5 font-bold text-[13.5px] text-cpi-navy mb-0.5"><f.icon size={15} />{f.nom}</p>{f.texte}
                </div>
              )
            )}
          </div>
        </section>
        <section className="bg-white border border-cpi-border rounded-2xl p-6">
          <h3 className="font-display font-bold text-lg text-cpi-navy">Partenariats industriels</h3>
          <p className="text-[13px] text-cpi-ink">Les entreprises nous confient de vrais sujets :</p>
          <ul className="mt-3">
            {APPORTS.map(({ icon: Icon, texte }) => (
              <li key={texte} className="flex gap-2.5 items-start py-1.5 border-b border-dashed border-cpi-border text-[13px] text-cpi-ink">
                <Icon size={16} className="text-cpi-teal mt-0.5 shrink-0" />{texte}
              </li>
            ))}
          </ul>
          {partenaires.length ? (
            <div className="flex flex-wrap gap-2 mt-4">{partenaires.map((n) => <span key={n} className="text-xs font-bold px-2.5 py-1 rounded-md border border-cpi-border text-cpi-navy">{n}</span>)}</div>
          ) : (
            <p className="mt-4 border-[1.5px] border-dashed border-[#b7c6d4] rounded-xl p-3 text-xs text-center text-cpi-ink/80">
              Les partenaires (nom, logo autorisé, description) seront ajoutés depuis l&apos;administration.
            </p>
          )}
        </section>
      </div>

      {/* Galerie */}
      <div className="flex flex-wrap items-end justify-between gap-3 mt-10">
        <div>
          <h2 className="font-display font-bold text-2xl text-cpi-navy">Projets réalisés</h2>
          <p className="text-sm text-cpi-ink mt-1">Les réalisations de nos étudiants, toutes promotions confondues.</p>
        </div>
        {estProf && (
          <button type="button" onClick={() => setShowModal(true)} className="inline-flex items-center gap-1.5 bg-cpi-teal text-white font-bold text-sm px-4 py-2.5 rounded-xl hover:bg-[#15697b]">
            <IconPlus size={17} /> Nouveau projet
          </button>
        )}
      </div>
      {succes && <p className="mt-3 text-sm text-[#137333] bg-[#e6f4ea] border border-[#b7dfc2] rounded-lg px-4 py-2">Projet ajouté.</p>}

      <div className="flex flex-wrap gap-2.5 items-center bg-white border border-cpi-border rounded-2xl p-3 mt-4">
        <label className="flex-1 min-w-[220px] flex items-center gap-2 border border-cpi-border rounded-xl px-3 py-2 text-[13px]">
          <IconSearch size={16} className="text-cpi-ink/60" />
          <input value={filtres.q} onChange={(e) => setFiltre('q', e.target.value)} placeholder="Rechercher un projet, une compétence…" className="flex-1 outline-none bg-transparent text-cpi-navy" aria-label="Rechercher un projet" />
        </label>
        <Selecteur icon={IconUsersGroup} label="Promotion" valeur={filtres.promo} options={promos.map(String)} onChange={(v) => setFiltre('promo', v)} />
        <Selecteur icon={IconBuilding} label="Partenaire" valeur={filtres.partenaire} options={partenaires} onChange={(v) => setFiltre('partenaire', v)} />
        <Selecteur icon={IconSchool} label="Formation" valeur={filtres.formation} options={formations} onChange={(v) => setFiltre('formation', v)} />
      </div>

      <div className="flex flex-wrap gap-2 mt-4" role="tablist" aria-label="Type de projet">
        {[{ cle: '', label: 'Tous' }, ...TYPES_PROJET.map((t) => ({ cle: t.cle, label: `${t.court} · ${t.unite}` }))].map((o) => (
          <button key={o.cle || 'tous'} type="button" role="tab" aria-selected={filtres.type === o.cle} onClick={() => setFiltre('type', o.cle)}
            className={`px-4 py-1.5 rounded-full border text-[13px] font-semibold ${filtres.type === o.cle ? 'bg-cpi-navy text-white border-cpi-navy' : 'bg-white text-cpi-navy border-cpi-border hover:border-cpi-teal'}`}>
            {o.label}
          </button>
        ))}
      </div>

      <div className="mt-5">
        {chargement ? (
          <p className="text-sm text-cpi-ink py-10 text-center">Chargement des projets…</p>
        ) : erreur ? (
          <p className="text-sm text-red-700 bg-red-50 border border-red-200 rounded-xl p-4">Impossible de charger les projets. Rechargez la page.</p>
        ) : filtres_.length === 0 ? (
          <p className="text-sm text-cpi-ink bg-white border border-cpi-border rounded-2xl p-8 text-center">
            {projets.length ? 'Aucun projet ne correspond à ces filtres.' : 'Aucun projet publié pour le moment.'}
          </p>
        ) : (
          <>
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
              {affiches.map((p) => <CarteProjet key={p.id} projet={p} onOuvrir={memoriserPosition} />)}
            </div>
            {!filtres.tous && filtres_.length > NB_INITIAL && (
              <div className="text-center mt-6">
                <button type="button" onClick={() => setFiltre('tous', '1')} className="inline-flex items-center gap-1.5 border border-cpi-border bg-white rounded-xl px-5 py-2.5 font-bold text-sm text-cpi-navy hover:border-cpi-teal">
                  Voir tous les projets ({filtres_.length}) <IconChevronDown size={16} />
                </button>
              </div>
            )}
          </>
        )}
      </div>

      {showModal && (
        <ModalAjoutProjet userData={userData} onClose={() => setShowModal(false)}
          onSuccess={() => { setSucces(true); setTimeout(() => setSucces(false), 3000); }} />
      )}
    </div>
  );
}
