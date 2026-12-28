"use client";

import { useState, useEffect, Fragment } from "react";
import { useAuth } from "@/lib/AuthContext";
import {
  createUserWithEmailAndPassword,
  signInWithPopup,
  GoogleAuthProvider,
  sendEmailVerification,
} from "firebase/auth";
import { auth, db } from "@/lib/firebase";
import { doc, setDoc, getDoc, serverTimestamp } from "firebase/firestore";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { IconEye, IconEyeOff, IconMailCheck, IconCheck, IconSchool, IconChalkboard } from "@tabler/icons-react";
import AuthLayout, { champ, etiquette, boutonPrincipal, lien, Spinner, Erreur, GoogleIcon } from "@/components/AuthLayout";

const MATIERES_OPTIONS = [
  { id: "comportement",      label: "Comportement mécanique",  color: "#185FA5" },
  { id: "construction",      label: "Construction mécanique",  color: "#0F6E56" },
  { id: "conception",        label: "Conception mécanique",    color: "#534AB7" },
  { id: "industrialisation", label: "Industrialisation",       color: "#993C1D" },
  // Enseignements généraux (onglet « Enseignements généraux » de la page Équipe)
  { id: "mathematiques",     label: "Mathématiques",                  color: "#1b6377", general: true },
  { id: "physique",          label: "Physique-chimie",                color: "#6b3f8a", general: true },
  { id: "anglais",           label: "Anglais",                        color: "#9a3b2c", general: true },
  { id: "culture",           label: "Culture générale et expression", color: "#5a6420", general: true },
];

export default function InscriptionPage() {
  const router = useRouter();

  // Déjà connecté avec un compte validé : pas besoin de s'inscrire
  const { userData, loading: authLoading } = useAuth();
  useEffect(() => {
    if (!authLoading && userData) router.replace("/dashboard");
  }, [authLoading, userData, router]);

  const [etape, setEtape] = useState(1);
  const [form, setForm] = useState({
    prenom: "",
    nom: "",
    email: "",
    password: "",
    confirmPassword: "",
    role: "ETUDIANT",
    promotion: "1ere",
    matieres: [],
  });
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [loading, setLoading] = useState(false);
  const [loadingGoogle, setLoadingGoogle] = useState(false);
  const [error, setError] = useState("");
  const [userTemp, setUserTemp] = useState(null);

  const createSession = async (user) => {
    const token = await user.getIdToken();
    document.cookie = `session=${token}; path=/; max-age=86400; SameSite=Strict`;
  };

  const saveUserToFirestore = async (user, data) => {
    await setDoc(doc(db, "users", user.uid), {
      uid: user.uid,
      email: user.email,
      photo: user.photoURL || null,
      nom: data.nom.trim(),
      prenom: data.prenom.trim(),
      role: data.role,
      promotion: data.role === "ETUDIANT" ? data.promotion : null,
      // ✅ matieres[] sauvegardé pour les profs, null pour les étudiants
      matieres: data.role === "PROF" ? data.matieres : null,
      statut: "en_attente",
      emailVerifie: user.emailVerified,
      dateCreation: serverTimestamp(),
      dateExpiration: null,
    });
  };

  function toggleMatiere(id) {
    setForm(f => ({
      ...f,
      matieres: f.matieres.includes(id)
        ? f.matieres.filter(m => m !== id)
        : [...f.matieres, id],
    }));
  }

  const handleEmailInscription = async (e) => {
    e.preventDefault();
    setError("");

    if (!form.prenom.trim() || !form.nom.trim()) {
      setError("Veuillez remplir tous les champs.");
      return;
    }
    if (form.password.length < 6) {
      setError("Le mot de passe doit contenir au moins 6 caractères.");
      return;
    }
    if (form.password !== form.confirmPassword) {
      setError("Les mots de passe ne correspondent pas.");
      return;
    }

    setLoading(true);
    try {
      const result = await createUserWithEmailAndPassword(auth, form.email, form.password);
      await sendEmailVerification(result.user);
      setUserTemp(result.user);
      setEtape(2);
    } catch (err) {
      console.error(err);
      switch (err.code) {
        case "auth/email-already-in-use":
          setError("Cet email est déjà utilisé. Veuillez vous connecter.");
          break;
        case "auth/invalid-email":
          setError("Adresse email invalide.");
          break;
        case "auth/weak-password":
          setError("Mot de passe trop faible (minimum 6 caractères).");
          break;
        default:
          setError("Erreur lors de la création du compte.");
      }
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleInscription = async () => {
    setLoadingGoogle(true);
    setError("");
    try {
      const provider = new GoogleAuthProvider();
      provider.setCustomParameters({ prompt: "select_account" });
      const result = await signInWithPopup(auth, provider);

      const userSnap = await getDoc(doc(db, "users", result.user.uid));
      if (userSnap.exists()) {
        await createSession(result.user);
        window.location.href = "/dashboard";
        return;
      }

      const displayName = result.user.displayName || "";
      const parts = displayName.split(" ");
      setForm(prev => ({
        ...prev,
        prenom: parts[0] || "",
        nom: parts.slice(1).join(" ") || "",
      }));
      setUserTemp(result.user);
      setEtape(2);
    } catch (err) {
      console.error(err);
      setError("Erreur de connexion Google.");
    } finally {
      setLoadingGoogle(false);
    }
  };

  const handleFinaliser = async (e) => {
    e.preventDefault();
    setError("");

    if (!form.prenom.trim() || !form.nom.trim()) {
      setError("Veuillez remplir tous les champs.");
      return;
    }
    // ✅ Validation : un prof doit choisir au moins une matière
    if (form.role === "PROF" && form.matieres.length === 0) {
      setError("Veuillez sélectionner au moins une matière enseignée.");
      return;
    }

    setLoading(true);
    try {
      await saveUserToFirestore(userTemp, form);
      if (userTemp.emailVerified) {
        window.location.href = "/dashboard";
      } else {
        setEtape(3);
      }
    } catch (err) {
      console.error(err);
      setError("Une erreur est survenue. Veuillez réessayer.");
    } finally {
      setLoading(false);
    }
  };

  const renvoyerEmail = async () => {
    try {
      await sendEmailVerification(userTemp);
      alert("Email de vérification renvoyé !");
    } catch (err) {
      console.error(err);
    }
  };

  // Bouton de choix (rôle, promotion) : sélectionné = bleu marine
  const choix = (actif) =>
    `flex items-center justify-center gap-2 py-2.5 rounded-md font-semibold border transition-colors ${
      actif ? "bg-cpi-navy text-white border-cpi-navy" : "bg-white text-cpi-navy border-cpi-navy/25 hover:border-cpi-navy"
    }`;

  const oeil = (visible, basculer, nom) => (
    <button
      type="button"
      onClick={basculer}
      aria-label={visible ? `Masquer ${nom}` : `Afficher ${nom}`}
      className="absolute right-3 top-1/2 -translate-y-1/2 text-cpi-navy/60 hover:text-cpi-navy"
    >
      {visible ? <IconEyeOff size={20} /> : <IconEye size={20} />}
    </button>
  );

  const titres = {
    1: { titre: "Créer votre compte", intro: "Inscrivez-vous pour accéder aux ressources du BTS CPI. Votre compte sera validé par l'administration." },
    2: { titre: "Votre profil", intro: null },
    3: { titre: null, intro: null },
  };

  return (
    <AuthLayout
      surtitre={etape < 3 ? `Inscription — étape ${etape} sur 3` : null}
      titre={titres[etape].titre}
      intro={titres[etape].intro}
      avant={
        /* Indicateur d'étape */
        <div className="flex items-center gap-2 mb-5 w-full max-w-lg mx-auto" aria-hidden="true">
          {[1, 2, 3].map((n) => (
            <div key={n} className={`flex-1 h-1.5 rounded-full transition-colors ${etape >= n ? "bg-cpi-teal" : "bg-cpi-navy/15"}`} />
          ))}
        </div>
      }
    >
      <Erreur>{error}</Erreur>

      {/* ÉTAPE 1 — Créer le compte */}
      {etape === 1 && (
        <>
          <form onSubmit={handleEmailInscription} className="flex flex-col gap-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label htmlFor="prenom" className={etiquette}>Prénom *</label>
                <input id="prenom" type="text" autoComplete="given-name" required value={form.prenom}
                  onChange={e => setForm({ ...form, prenom: e.target.value })} placeholder="Jean" className={champ} />
              </div>
              <div>
                <label htmlFor="nom" className={etiquette}>Nom *</label>
                <input id="nom" type="text" autoComplete="family-name" required value={form.nom}
                  onChange={e => setForm({ ...form, nom: e.target.value })} placeholder="Dupont" className={champ} />
              </div>
            </div>

            <div>
              <label htmlFor="email" className={etiquette}>Adresse email *</label>
              <input id="email" type="email" autoComplete="email" required value={form.email}
                onChange={e => setForm({ ...form, email: e.target.value })} placeholder="jean.dupont@email.com" className={champ} />
              <p className="text-sm text-cpi-navy/70 mt-1">Un email de vérification sera envoyé à cette adresse</p>
            </div>

            <div>
              <label htmlFor="password" className={etiquette}>Mot de passe *</label>
              <div className="relative">
                <input id="password" type={showPassword ? "text" : "password"} autoComplete="new-password" required value={form.password}
                  onChange={e => setForm({ ...form, password: e.target.value })} placeholder="••••••••" className={`${champ} pr-11`} />
                {oeil(showPassword, () => setShowPassword(!showPassword), "le mot de passe")}
              </div>
              <p className="text-sm text-cpi-navy/70 mt-1">Minimum 6 caractères</p>
            </div>

            <div>
              <label htmlFor="confirm" className={etiquette}>Confirmer le mot de passe *</label>
              <div className="relative">
                <input id="confirm" type={showConfirm ? "text" : "password"} autoComplete="new-password" required value={form.confirmPassword}
                  onChange={e => setForm({ ...form, confirmPassword: e.target.value })} placeholder="••••••••" className={`${champ} pr-11`} />
                {oeil(showConfirm, () => setShowConfirm(!showConfirm), "la confirmation")}
              </div>
            </div>

            <button type="submit" disabled={loading || loadingGoogle} className={`${boutonPrincipal} mt-1`}>
              {loading ? <span className="flex items-center justify-center gap-2"><Spinner /> Création en cours...</span> : "Continuer →"}
            </button>
          </form>

          <div className="flex items-center gap-3 my-5">
            <div className="flex-1 h-px bg-cpi-navy/25" />
            <span className="text-sm text-cpi-navy/70">ou</span>
            <div className="flex-1 h-px bg-cpi-navy/25" />
          </div>

          <button
            onClick={handleGoogleInscription}
            disabled={loading || loadingGoogle}
            className="w-full flex items-center justify-center gap-3 bg-white border border-cpi-navy/25 text-cpi-navy font-semibold py-3 rounded-md hover:border-cpi-navy transition-colors disabled:opacity-50"
          >
            {loadingGoogle ? <Spinner clair={false} /> : <GoogleIcon />}
            {loadingGoogle ? "Chargement..." : "S'inscrire avec Google"}
          </button>

          <p className="text-cpi-navy text-center mt-6">
            Déjà un compte&nbsp;? <Link href="/login" className={lien}>Se connecter</Link>
          </p>
        </>
      )}

      {/* ÉTAPE 2 — Infos profil */}
      {etape === 2 && (
        <>
          <p className="text-cpi-navy -mt-2 mb-6">
            Compte : <span className="font-semibold text-cpi-teal">{userTemp?.email}</span>
          </p>

          <form onSubmit={handleFinaliser} className="flex flex-col gap-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label htmlFor="prenom2" className={etiquette}>Prénom *</label>
                <input id="prenom2" type="text" required value={form.prenom}
                  onChange={e => setForm({ ...form, prenom: e.target.value })} placeholder="Jean" className={champ} />
              </div>
              <div>
                <label htmlFor="nom2" className={etiquette}>Nom *</label>
                <input id="nom2" type="text" required value={form.nom}
                  onChange={e => setForm({ ...form, nom: e.target.value })} placeholder="Dupont" className={champ} />
              </div>
            </div>

            {/* Choix du rôle */}
            <div>
              <p className={etiquette}>Vous êtes *</p>
              <div className="grid grid-cols-2 gap-3">
                <button type="button" aria-pressed={form.role === "ETUDIANT"} onClick={() => setForm({ ...form, role: "ETUDIANT", matieres: [] })} className={choix(form.role === "ETUDIANT")}>
                  <IconSchool size={20} /> Étudiant
                </button>
                <button type="button" aria-pressed={form.role === "PROF"} onClick={() => setForm({ ...form, role: "PROF" })} className={choix(form.role === "PROF")}>
                  <IconChalkboard size={20} /> Professeur
                </button>
              </div>
            </div>

            {/* Promotion — seulement pour les étudiants */}
            {form.role === "ETUDIANT" && (
              <div>
                <p className={etiquette}>Année de promotion *</p>
                <div className="grid grid-cols-2 gap-3">
                  <button type="button" aria-pressed={form.promotion === "1ere"} onClick={() => setForm({ ...form, promotion: "1ere" })} className={choix(form.promotion === "1ere")}>
                    1ère année
                  </button>
                  <button type="button" aria-pressed={form.promotion === "2eme"} onClick={() => setForm({ ...form, promotion: "2eme" })} className={choix(form.promotion === "2eme")}>
                    2ème année
                  </button>
                </div>
              </div>
            )}

            {/* Matières — seulement pour les profs */}
            {form.role === "PROF" && (
              <div>
                <p className={etiquette}>
                  Matières enseignées *
                  <span className="ml-2 font-semibold text-cpi-teal">
                    {form.matieres.length > 0 ? `${form.matieres.length} sélectionnée${form.matieres.length > 1 ? 's' : ''}` : ''}
                  </span>
                </p>
                <div className="flex flex-col gap-2">
                  {MATIERES_OPTIONS.map((m, i) => {
                    const selected = form.matieres.includes(m.id);
                    const titre = i === 0 ? "Enseignements professionnels" : m.general && !MATIERES_OPTIONS[i - 1].general ? "Enseignements généraux" : null;
                    return (
                      <Fragment key={m.id}>
                      {titre && <p className="text-xs font-semibold uppercase tracking-wider text-cpi-navy/60 mt-2">{titre}</p>}
                      <button
                        type="button"
                        aria-pressed={selected}
                        onClick={() => toggleMatiere(m.id)}
                        className={`flex items-center gap-3 px-3.5 py-2.5 rounded-md border text-left transition-colors ${
                          selected ? "border-cpi-navy bg-white text-cpi-navy font-semibold" : "border-cpi-navy/25 bg-white/60 text-cpi-navy/80 hover:border-cpi-navy"
                        }`}
                      >
                        <span className="w-3 h-3 rounded-full shrink-0" style={{ background: selected ? m.color : '#c3cfdb' }} />
                        <span className="flex-1">{m.label}</span>
                        {selected && <IconCheck size={18} className="text-cpi-teal" />}
                      </button>
                      </Fragment>
                    );
                  })}
                </div>
                <p className="text-sm text-cpi-navy/70 mt-2">Vous pourrez modifier vos matières depuis votre profil.</p>
              </div>
            )}

            <button type="submit" disabled={loading} className={`${boutonPrincipal} mt-2`}>
              {loading ? <span className="flex items-center justify-center gap-2"><Spinner /> Envoi en cours...</span> : "Envoyer ma demande"}
            </button>
          </form>
        </>
      )}

      {/* ÉTAPE 3 — Vérification email */}
      {etape === 3 && (
        <div className="text-center">
          <IconMailCheck size={64} stroke={1.3} className="text-cpi-teal mx-auto mb-4" />
          <h1 className="font-display font-black text-cpi-navy text-3xl mb-3">Vérifiez votre email</h1>
          <p className="text-cpi-navy">Un email de vérification a été envoyé à :</p>
          <p className="font-semibold text-cpi-teal mb-6">{userTemp?.email}</p>
          <ol className="bg-cpi-card-strong rounded-lg p-4 mb-6 text-left text-cpi-navy space-y-1 list-decimal list-inside">
            <li>Ouvrez votre boîte mail</li>
            <li>Cliquez sur le lien de vérification</li>
            <li>Revenez ici et connectez-vous</li>
            <li>Votre compte sera validé par l&apos;administration</li>
          </ol>
          <button onClick={renvoyerEmail} className={`${lien} mb-5`}>
            Renvoyer l&apos;email de vérification
          </button>
          <button
            onClick={async () => {
              await auth.signOut();
              document.cookie = "session=; path=/; max-age=0";
              router.push("/login");
            }}
            className={boutonPrincipal}
          >
            Aller à la connexion
          </button>
        </div>
      )}
    </AuthLayout>
  );
}
