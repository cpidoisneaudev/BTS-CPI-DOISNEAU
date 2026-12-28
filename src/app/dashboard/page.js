"use client";

import { useAuth } from "@/lib/AuthContext";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import Link from "next/link";
import { collection, onSnapshot, query, where, orderBy, getDocs } from "firebase/firestore";
import { db } from "@/lib/firebase";
import {
  IconSettings, IconRuler2, IconDeviceDesktop, IconBuildingFactory2, IconBooks, IconBriefcase,
  IconCalendar, IconNotebook, IconPlus, IconArrowRight, IconUsers, IconSchool, IconHourglass,
  IconShieldCheck, IconListCheck, IconNews, IconClock, IconUserCheck, IconUsersGroup,
} from "@tabler/icons-react";

const MATIERES = {
  comportement:      { label: "Comportement mécanique", desc: "Statique, cinématique, RDM", icon: IconSettings },
  construction:      { label: "Construction mécanique", desc: "Liaisons, cotation, dessin", icon: IconRuler2 },
  conception:        { label: "Conception mécanique", desc: "CAO, solutions techniques", icon: IconDeviceDesktop },
  industrialisation: { label: "Industrialisation", desc: "Procédés, gammes, coûts", icon: IconBuildingFactory2 },
};

const TYPES = {
  cours:  { label: "Cours", cls: "bg-[#dbe8f5] text-[#1d4f80]" },
  td:     { label: "TD", cls: "bg-[#dcf3e3] text-[#1a7f37]" },
  tp:     { label: "TP", cls: "bg-[#fbeed8] text-[#9a5a00]" },
  examen: { label: "Examen", cls: "bg-[#fbe0e0] text-[#a4262c]" },
  projet: { label: "Projet", cls: "bg-cpi-card text-cpi-ink" },
};

// Mêmes étapes que la page de suivi des stages (dashboard/stages)
const ETAPES_STAGE = [
  { key: "a_rechercher", label: "Stage à rechercher" },
  { key: "candidatures_en_cours", label: "Candidatures en cours" },
  { key: "entreprise_trouvee", label: "Entreprise trouvée" },
  { key: "lettre_acceptation", label: "Lettre d'acceptation reçue" },
  { key: "convention_preparation", label: "Convention en préparation" },
  { key: "convention_signee", label: "Convention signée" },
  { key: "stage_en_cours", label: "Stage en cours" },
  { key: "stage_termine", label: "Stage terminé" },
  { key: "rapport_depose", label: "Rapport déposé" },
];

const MOIS = ["janv", "févr", "mars", "avr", "mai", "juin", "juil", "août", "sept", "oct", "nov", "déc"];

function ilYa(ts) {
  const d = ts?.toDate?.();
  if (!d) return "";
  const jours = Math.floor((Date.now() - d.getTime()) / 86400000);
  if (jours <= 0) return "aujourd'hui";
  if (jours === 1) return "hier";
  if (jours < 7) return `il y a ${jours} jours`;
  if (jours < 30) return `il y a ${Math.floor(jours / 7)} semaine${jours < 14 ? "" : "s"}`;
  return `le ${d.toLocaleDateString("fr-FR")}`;
}

function aujourdhuiISO() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

/* ---------- Petits blocs d'affichage ---------- */

function Bandeau({ surtitre, prenom, badges, actions }) {
  return (
    <section className="relative overflow-hidden bg-cpi-navy text-white">
      <div className="absolute inset-0 bg-[url('/salle_cao.jpeg')] bg-cover bg-right opacity-[0.12]" aria-hidden="true" />
      <div className="relative px-6 md:px-12 py-8 md:py-10">
        <p className="font-display italic font-bold text-sm text-[#9fd3df]">/ {surtitre}</p>
        <h1 className="font-display font-black text-3xl md:text-4xl mt-1.5 mb-3 break-words">Bonjour, {prenom}</h1>
        <div className="w-16 h-1 bg-cpi-teal rounded mb-4" />
        <div className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-5">
          <div className="flex flex-wrap gap-2">
            {badges.filter(Boolean).map((b) => (
              <span key={b} className="text-xs px-2.5 py-1 rounded-full bg-white/15 border border-white/25">{b}</span>
            ))}
          </div>
          <div className="flex flex-wrap gap-3">{actions}</div>
        </div>
      </div>
    </section>
  );
}

function Bouton({ href, icon: Icon, children, plein = false }) {
  return (
    <Link
      href={href}
      className={`inline-flex items-center gap-2 font-semibold text-sm px-4 py-2.5 rounded-lg transition-colors ${
        plein ? "bg-cpi-teal text-white border border-white/30 hover:bg-[#15697b]" : "bg-white text-cpi-navy hover:bg-cpi-bg"
      }`}
    >
      <Icon size={18} /> {children}
    </Link>
  );
}

function Titre({ children, lien, lienLabel }) {
  return (
    <div className="flex items-center gap-2.5 mb-4">
      <h2 className="font-display font-bold text-lg md:text-xl text-cpi-navy">{children}</h2>
      {lien && (
        <Link href={lien} className="ml-auto inline-flex items-center gap-1 text-sm font-medium text-cpi-teal hover:underline">
          {lienLabel} <IconArrowRight size={15} />
        </Link>
      )}
    </div>
  );
}

const carte = "bg-white border border-cpi-border rounded-2xl p-5 shadow-sm";

function CarteMatiere({ id, sousTitre, liens }) {
  const m = MATIERES[id];
  if (!m) return null;
  const Icon = m.icon;
  return (
    <div className={`${carte} border-t-4 border-t-cpi-teal flex flex-col gap-2.5 hover:shadow-md transition-shadow`}>
      <div className="w-11 h-11 rounded-xl bg-cpi-card text-cpi-teal flex items-center justify-center"><Icon size={24} /></div>
      <h3 className="font-bold text-[0.95rem] text-cpi-navy">{m.label}</h3>
      <p className="text-[0.8rem] text-cpi-ink">{sousTitre ?? m.desc}</p>
      <div className="mt-auto pt-3 border-t border-cpi-border flex justify-between gap-2 text-[0.8rem] font-semibold text-cpi-teal">
        {liens.map(([label, href]) => (
          <Link key={label} href={href} className="inline-flex items-center gap-1 hover:underline">
            {label} <IconArrowRight size={14} />
          </Link>
        ))}
      </div>
    </div>
  );
}

function Stat({ icon: Icon, couleur, valeur, label }) {
  return (
    <div className={`${carte} flex items-center gap-4`}>
      <div className="w-12 h-12 rounded-xl flex items-center justify-center text-white shrink-0" style={{ background: couleur }}>
        <Icon size={22} />
      </div>
      <div>
        <p className="font-display font-bold text-2xl text-cpi-navy leading-tight">{valeur}</p>
        <p className="text-[0.8rem] text-cpi-ink">{label}</p>
      </div>
    </div>
  );
}

function LigneRessource({ c }) {
  const t = TYPES[c.type] || TYPES.cours;
  return (
    <Link
      href={`/dashboard/ressources?matiere=${c.matiere}`}
      className="flex items-center gap-3 py-3 border-b border-cpi-border last:border-0 group"
    >
      <span className={`text-[0.7rem] font-bold px-2 py-0.5 rounded-md shrink-0 ${t.cls}`}>{t.label}</span>
      <span className="flex-1 min-w-0">
        <span className="block text-sm font-semibold text-cpi-navy truncate group-hover:text-cpi-teal">{c.titre}</span>
        <span className="block text-xs text-cpi-ink">
          {MATIERES[c.matiere]?.label.split(" ")[0] || ""} · {ilYa(c.dateCreation)}
        </span>
      </span>
      <IconArrowRight size={18} className="text-cpi-teal shrink-0" />
    </Link>
  );
}

function Outil({ href, icon: Icon, titre, desc }) {
  return (
    <Link href={href} className={`${carte} flex items-start gap-4 hover:border-cpi-teal/50 hover:shadow-md transition`}>
      <div className="w-11 h-11 rounded-xl bg-cpi-card text-cpi-teal flex items-center justify-center shrink-0"><Icon size={22} /></div>
      <div>
        <h3 className="font-bold text-[0.92rem] text-cpi-navy mb-0.5">{titre}</h3>
        <p className="text-[0.8rem] text-cpi-ink">{desc}</p>
      </div>
    </Link>
  );
}

const Vide = ({ children }) => <p className="text-sm text-cpi-ink py-4">{children}</p>;

/* ---------- Vue étudiant ---------- */

function VueEtudiant({ user, userData, prenom }) {
  const [cours, setCours] = useState([]);
  const [suivi, setSuivi] = useState(null);
  const [echeances, setEcheances] = useState([]);

  useEffect(() => onSnapshot(query(collection(db, "cours")), (snap) => {
    setCours(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
  }, console.error), []);

  useEffect(() => onSnapshot(
    query(collection(db, "stagesEtudiants"), where("etudiantId", "==", user.uid)),
    (snap) => setSuivi(snap.empty ? null : snap.docs[0].data()),
    console.error,
  ), [user.uid]);

  useEffect(() => onSnapshot(query(collection(db, "stageEcheances"), orderBy("date", "asc")), (snap) => {
    const auj = aujourdhuiISO();
    setEcheances(snap.docs.map((d) => ({ id: d.id, ...d.data() }))
      .filter((e) => (e.date || "") >= auj && (!e.promotion || e.promotion === userData?.promotion))
      .slice(0, 3));
  }, console.error), [userData?.promotion]);

  const derniers = [...cours]
    .sort((a, b) => (b.dateCreation?.seconds || 0) - (a.dateCreation?.seconds || 0))
    .slice(0, 4);
  const etape = Math.max(0, ETAPES_STAGE.findIndex((e) => e.key === suivi?.etapeActuelle));
  const promo = userData?.promotion === "1ere" ? "1ʳᵉ année" : userData?.promotion === "2eme" ? "2ᵉ année" : null;

  return (
    <>
      <Bandeau
        surtitre="Espace étudiant"
        prenom={prenom}
        badges={["Étudiant", promo]}
        actions={<Bouton href="/dashboard/ressources" icon={IconBooks}>Mes enseignements</Bouton>}
      />

      <div className="px-6 md:px-12 pt-8">
        <Titre>Mes matières</Titre>
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          {Object.keys(MATIERES).map((id) => {
            const n = cours.filter((c) => c.matiere === id).length;
            return (
              <CarteMatiere key={id} id={id}
                liens={[[`${n} ressource${n > 1 ? "s" : ""}`, `/dashboard/ressources?matiere=${id}`], ["Ouvrir", `/dashboard/ressources?matiere=${id}`]]} />
            );
          })}
        </div>
      </div>

      <div className="px-6 md:px-12 pt-6 grid grid-cols-1 lg:grid-cols-[1.6fr_1fr] gap-5">
        <div className={carte}>
          <Titre lien="/dashboard/ressources" lienLabel="Tout voir">Derniers documents publiés</Titre>
          {derniers.length ? derniers.map((c) => <LigneRessource key={c.id} c={c} />) : <Vide>Aucun document publié pour le moment.</Vide>}
        </div>

        <div className="flex flex-col gap-5">
          <div className={carte}>
            <Titre><span className="inline-flex items-center gap-2"><IconBriefcase size={20} className="text-cpi-teal" />Mon stage</span></Titre>
            <p className="font-semibold text-cpi-navy text-sm">{ETAPES_STAGE[etape].label}</p>
            <div className="flex gap-1 my-3" aria-hidden="true">
              {ETAPES_STAGE.map((e, i) => (
                <span key={e.key} className={`flex-1 h-1.5 rounded ${i <= etape ? "bg-cpi-teal" : "bg-cpi-border"}`} />
              ))}
            </div>
            <p className="text-xs text-cpi-ink">
              Étape {etape + 1} sur {ETAPES_STAGE.length}
              {ETAPES_STAGE[etape + 1] ? ` · prochaine : ${ETAPES_STAGE[etape + 1].label.toLowerCase()}` : ""}
            </p>
            <Link href="/dashboard/stages" className="inline-flex mt-4 bg-cpi-teal text-white text-sm font-semibold px-4 py-2 rounded-lg hover:bg-[#15697b] transition-colors">
              Mettre à jour mon suivi
            </Link>
          </div>

          <div className={carte}>
            <Titre><span className="inline-flex items-center gap-2"><IconCalendar size={20} className="text-cpi-teal" />À venir</span></Titre>
            {echeances.length ? echeances.map((e) => {
              const [, m, j] = (e.date || "").split("-");
              return (
                <div key={e.id} className="flex items-center gap-3 py-3 border-b border-cpi-border last:border-0">
                  <div className="w-12 text-center rounded-xl bg-cpi-card py-1.5 leading-tight shrink-0">
                    <span className="block font-bold text-cpi-navy">{Number(j)}</span>
                    <span className="block text-[0.65rem] font-semibold uppercase text-cpi-teal">{MOIS[Number(m) - 1]}</span>
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-cpi-navy">{e.titre}</p>
                    <p className="text-xs text-cpi-ink">Stage{e.promotion ? ` · ${e.promotion === "1ere" ? "1ʳᵉ année" : "2ᵉ année"}` : ""}</p>
                  </div>
                </div>
              );
            }) : <Vide>Aucune échéance prochainement.</Vide>}
          </div>
        </div>
      </div>
    </>
  );
}

/* ---------- Vue professeur ---------- */

function VueProf({ user, userData, prenom }) {
  const mesMatieres = userData?.matieres?.length ? userData.matieres.filter((m) => MATIERES[m]) : Object.keys(MATIERES);
  const [cours, setCours] = useState([]);
  const [seances, setSeances] = useState({}); // { matiere: [séances] }
  const [nbStages, setNbStages] = useState(0);

  useEffect(() => onSnapshot(query(collection(db, "cours"), where("profId", "==", user.uid)), (snap) => {
    setCours(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
  }, console.error), [user.uid]);

  const clesMatieres = mesMatieres.join(",");
  useEffect(() => {
    let actif = true;
    // Prof sans matière professionnelle (ex. mathématiques) : pas de cahier de texte à lire
    Promise.all(clesMatieres.split(",").filter(Boolean).map(async (m) => {
      const snap = await getDocs(query(collection(db, "cahierTexte", m, "seances"), where("profId", "==", user.uid)));
      return [m, snap.docs.map((d) => d.data())];
    }))
      .then((res) => actif && setSeances(Object.fromEntries(res)))
      .catch(console.error);
    return () => { actif = false; };
  }, [clesMatieres, user.uid]);

  useEffect(() => onSnapshot(collection(db, "stagesEtudiants"), (snap) => setNbStages(snap.size), console.error), []);

  const toutesSeances = Object.values(seances).flat();
  const heures = toutesSeances.reduce((t, s) => t + (parseInt(s.duree, 10) || 0), 0);
  const derniers = [...cours].sort((a, b) => (b.dateCreation?.seconds || 0) - (a.dateCreation?.seconds || 0)).slice(0, 3);

  return (
    <>
      <Bandeau
        surtitre="Espace professeur"
        prenom={prenom}
        badges={["Professeur", ...mesMatieres.map((m) => MATIERES[m].label)]}
        actions={<>
          {mesMatieres[0] && <Bouton href={`/dashboard/cahier/${mesMatieres[0]}`} icon={IconNotebook}>Cahier de texte</Bouton>}
          <Bouton href="/dashboard/cours/ajouter" icon={IconPlus} plein>Ajouter une ressource</Bouton>
        </>}
      />

      <div className="px-6 md:px-12 pt-8 grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <Stat icon={IconBooks} couleur="#1b7f95" valeur={cours.length} label="ressources publiées" />
        <Stat icon={IconNotebook} couleur="#6f63d0" valeur={toutesSeances.length} label="séances saisies" />
        <Stat icon={IconClock} couleur="#1a7f37" valeur={`${heures} h`} label="heures enseignées" />
        <Stat icon={IconBriefcase} couleur="#c8621e" valeur={nbStages} label="étudiants en stage suivis" />
      </div>

      <div className="px-6 md:px-12 pt-8">
        <Titre>Mes matières</Titre>
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          {mesMatieres.map((id) => {
            const n = cours.filter((c) => c.matiere === id).length;
            const s = seances[id]?.length || 0;
            return (
              <CarteMatiere key={id} id={id}
                sousTitre={`${n} ressource${n > 1 ? "s" : ""} · ${s} séance${s > 1 ? "s" : ""}`}
                liens={[["Ressources", `/dashboard/ressources?matiere=${id}`], ["Cahier de texte", `/dashboard/cahier/${id}`]]} />
            );
          })}
          <Link href="/dashboard/cours/ajouter"
            className="rounded-2xl border-2 border-dashed border-cpi-border bg-white/60 p-5 flex flex-col items-center justify-center text-center gap-2 text-cpi-teal hover:border-cpi-teal transition-colors">
            <span className="w-11 h-11 rounded-xl bg-cpi-card flex items-center justify-center"><IconPlus size={22} /></span>
            <span className="font-semibold text-sm">Ajouter une ressource</span>
            <span className="text-xs">PDF, CAO, Word, ZIP, vidéo, YouTube</span>
          </Link>
        </div>
      </div>

      <div className="px-6 md:px-12 pt-6 grid grid-cols-1 lg:grid-cols-[1.6fr_1fr] gap-5">
        <div className={carte}>
          <Titre lien="/dashboard/cours" lienLabel="Gérer mes cours">Mes dernières publications</Titre>
          {derniers.length ? derniers.map((c) => <LigneRessource key={c.id} c={c} />) : <Vide>Vous n'avez encore rien publié.</Vide>}
        </div>
        <div className={carte}>
          <Titre>Raccourcis</Titre>
          <div className="flex flex-col gap-1">
            {[
              ["/dashboard/actualite", IconNews, "Actualités", "Publier une info pour les étudiants"],
              ["/dashboard/stages", IconBriefcase, "Suivi des stages", "Conventions, échéances, entreprises"],
              ["/logiciels", IconSchool, "Formations & logiciels", "Ateliers SolidWorks, CATIA, RDM6"],
            ].map(([href, Icon, t, d]) => (
              <Link key={href} href={href} className="flex items-center gap-3 rounded-xl p-2 -mx-2 hover:bg-cpi-bg transition-colors">
                <span className="w-10 h-10 rounded-xl bg-cpi-card text-cpi-teal flex items-center justify-center shrink-0"><Icon size={20} /></span>
                <span>
                  <span className="block text-sm font-bold text-cpi-navy">{t}</span>
                  <span className="block text-xs text-cpi-ink">{d}</span>
                </span>
              </Link>
            ))}
          </div>
        </div>
      </div>
    </>
  );
}

/* ---------- Vue admin ---------- */

function VueAdmin({ prenom }) {
  const [users, setUsers] = useState([]);

  useEffect(() => onSnapshot(collection(db, "users"), (snap) => {
    setUsers(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
  }, console.error), []);

  const enAttente = users.filter((u) => u.statut === "en_attente").length;
  const enLigne = users.filter((u) => u.isOnline);
  const nb = (role) => users.filter((u) => u.role === role).length;

  return (
    <>
      <Bandeau
        surtitre="Administration"
        prenom={prenom}
        badges={["Administrateur", `${users.length} comptes`, `${enLigne.length} en ligne`]}
        actions={<Bouton href="/admin/utilisateurs" icon={IconUsers}>Gérer les utilisateurs</Bouton>}
      />

      {enAttente > 0 && (
        <div className="px-6 md:px-12 pt-8">
          <div className="flex flex-col sm:flex-row sm:items-center gap-4 bg-[#fff6ec] border border-[#f0c9a6] border-l-[5px] border-l-[#c8621e] rounded-2xl px-5 py-4">
            <div className="w-11 h-11 rounded-xl bg-[#c8621e] text-white flex items-center justify-center shrink-0"><IconHourglass size={22} /></div>
            <div className="flex-1">
              <p className="font-bold text-cpi-navy">
                {enAttente} compte{enAttente > 1 ? "s attendent" : " attend"} votre validation
              </p>
              <p className="text-sm text-cpi-ink">Nouvelles inscriptions à vérifier.</p>
            </div>
            <Link href="/admin/validation" className="inline-flex items-center gap-2 bg-cpi-teal text-white font-semibold text-sm px-4 py-2.5 rounded-lg hover:bg-[#15697b] transition-colors self-start sm:self-auto">
              Valider les comptes <IconArrowRight size={16} />
            </Link>
          </div>
        </div>
      )}

      <div className="px-6 md:px-12 pt-8 grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <Stat icon={IconUsers} couleur="#1b7f95" valeur={users.length} label="utilisateurs" />
        <Stat icon={IconSchool} couleur="#0f2c4c" valeur={nb("ETUDIANT")} label="étudiants" />
        <Stat icon={IconNotebook} couleur="#6f63d0" valeur={nb("PROF")} label="professeurs" />
        <Stat icon={IconClock} couleur="#1a7f37" valeur={enLigne.length} label="en ligne maintenant" />
      </div>

      <div className="px-6 md:px-12 pt-6">
        <div className={carte}>
          <Titre lien="/admin/utilisateurs" lienLabel="Voir tous">
            <span className="inline-flex items-center gap-2"><span className="w-2.5 h-2.5 rounded-full bg-[#2da44e]" />En ligne maintenant</span>
          </Titre>
          {enLigne.length ? (
            <div className="flex flex-wrap gap-2.5">
              {enLigne.map((u) => (
                <span key={u.id} className="inline-flex items-center gap-2 bg-cpi-bg border border-cpi-border rounded-full py-1 pl-1 pr-3 text-[0.8rem] text-cpi-navy">
                  <span className="relative w-7 h-7 rounded-full bg-cpi-navy text-white text-[0.65rem] font-bold flex items-center justify-center">
                    {u.prenom?.charAt(0)}{u.nom?.charAt(0)}
                    <span className="absolute -right-0.5 -bottom-0.5 w-2.5 h-2.5 rounded-full bg-[#2da44e] border-2 border-white" />
                  </span>
                  {u.prenom} {u.nom} · {u.role === "ADMIN" ? "Admin" : u.role === "PROF" ? "Prof" : "Étudiant"}
                </span>
              ))}
            </div>
          ) : <Vide>Personne n'est connecté en ce moment.</Vide>}
        </div>
      </div>

      <div className="px-6 md:px-12 pt-8">
        <p className="text-xs font-bold uppercase tracking-wider text-cpi-ink/60 mb-3">Gestion du site</p>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <Outil href="/admin/validation" icon={IconUserCheck} titre="Comptes en attente" desc="Valider ou refuser les inscriptions" />
          <Outil href="/admin/utilisateurs" icon={IconUsers} titre="Utilisateurs" desc="Rôles, statuts, suppression" />
          <Outil href="/dashboard/actualite" icon={IconNews} titre="Actualités" desc="Publier, modifier, supprimer" />
          <Outil href="/admin/promotions" icon={IconUsersGroup} titre="Promotions" desc="Photo de classe et résultats par année" />
        </div>
        <p className="text-xs font-bold uppercase tracking-wider text-cpi-ink/60 mt-7 mb-3">Pédagogie</p>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <Outil href="/admin/referentiel" icon={IconListCheck} titre="Référentiel BTS CPI" desc="Séquences officielles par matière" />
          <Outil href="/admin/cahiers" icon={IconNotebook} titre="Cahiers de texte" desc="Séances de tous les professeurs" />
          <Outil href="/dashboard/stages" icon={IconBriefcase} titre="Suivi des stages" desc="Conventions, échéances, entreprises" />
          <Outil href="/dashboard/cours" icon={IconBooks} titre="Gestion des publications" desc="Ressources de tous les professeurs" />
          <Outil href="/dashboard/cours/ajouter" icon={IconPlus} titre="Ajouter une ressource" desc="PDF, CAO, Word, ZIP, vidéo, YouTube" />
          <Outil href="/dashboard/ressources" icon={IconBooks} titre="Toutes les ressources" desc="Cours, TD, TP, examens par matière" />
          <Outil href="/logiciels" icon={IconShieldCheck} titre="Formations & logiciels" desc="Ateliers SolidWorks, CATIA, RDM6" />
        </div>
      </div>
    </>
  );
}

/* ---------- Page ---------- */

export default function DashboardPage() {
  const { user, userData, loading, logout } = useAuth();
  const router = useRouter();
  const searchParams = useSearchParams();
  const profilUpdated = searchParams.get("success") === "profil";

  useEffect(() => {
    if (!loading && !user) router.push("/login");
  }, [user, loading, router]);

  if (loading) {
    return (
      <div className="min-h-screen bg-[#e8eef4] flex items-center justify-center">
        <div className="w-8 h-8 border-2 border-[#1b7f95] border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (userData?.statut === "en_attente") {
    return (
      <div className="min-h-screen bg-[#e8eef4] flex items-center justify-center px-6">
        <div className="max-w-md w-full bg-[#ffffff] border border-[#d3dce5] rounded-xl p-8 text-center">
          <div className="text-4xl mb-4">⏳</div>
          <h2 className="text-lg font-medium text-[#0f2c4c] mb-3">Compte en attente de validation</h2>
          <p className="text-[#4b5d70] text-sm leading-relaxed mb-6">
            Votre compte a bien été créé. L&apos;administration du lycée Robert Doisneau va valider votre accès prochainement.
          </p>
          <div className="bg-[#e8eef4] rounded-lg p-4 border border-[#d3dce5] mb-4">
            <p className="text-xs text-[#4b5d70]">
              Connecté en tant que <span className="text-[#1b7f95]">{user?.email}</span>
            </p>
          </div>
          <button onClick={logout} className="text-xs text-[#4b5d70] hover:text-red-400 transition-colors">
            Se déconnecter
          </button>
        </div>
      </div>
    );
  }

  if (userData?.statut === "refusé") {
    return (
      <div className="min-h-screen bg-[#e8eef4] flex items-center justify-center px-6">
        <div className="max-w-md w-full bg-[#ffffff] border border-red-500/20 rounded-xl p-8 text-center">
          <div className="text-4xl mb-4">❌</div>
          <h2 className="text-lg font-medium text-[#0f2c4c] mb-3">Accès refusé</h2>
          <p className="text-[#4b5d70] text-sm leading-relaxed mb-6">
            Votre demande d&apos;accès a été refusée par l&apos;administration du lycée Robert Doisneau.
          </p>
          <div className="bg-[#e8eef4] rounded-lg p-4 border border-[#d3dce5] mb-6">
            <p className="text-xs text-[#4b5d70] leading-relaxed">
              Pour toute question, contactez l&apos;administration du lycée directement.
            </p>
          </div>
          <div className="flex flex-col gap-3">
            <Link href="/contact" className="w-full bg-[#1b7f95] text-white font-medium text-sm py-2.5 rounded-lg hover:bg-[#15697b] transition-colors text-center">
              Contacter l&apos;administration
            </Link>
            <button
              onClick={async () => { await logout(); router.push("/"); }}
              className="w-full border border-[#d3dce5] text-[#4b5d70] text-sm py-2.5 rounded-lg hover:border-[#4b5d70] hover:text-[#0f2c4c] transition-colors"
            >
              Retour à l&apos;accueil
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (!user || !userData) return null;

  const prenom = userData.prenom || user.displayName?.split(" ")[0] || "";

  return (
    <div className="min-h-screen bg-cpi-bg pb-12">
      {profilUpdated && (
        <div className="mx-6 md:mx-12 mt-6 bg-[#dcf3e3] border border-[#1a7f37]/30 rounded-lg px-4 py-3">
          <p className="text-[#1a7f37] text-sm">✅ Profil mis à jour avec succès !</p>
        </div>
      )}
      {userData.role === "ADMIN" ? <VueAdmin prenom={prenom} />
        : userData.role === "PROF" ? <VueProf user={user} userData={userData} prenom={prenom} />
        : <VueEtudiant user={user} userData={userData} prenom={prenom} />}
    </div>
  );
}
