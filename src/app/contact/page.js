'use client';

import { useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import {
  IconMapPin, IconPhone, IconMail, IconClock, IconSend, IconTrain, IconBus, IconCar,
  IconExternalLink, IconInfoCircle, IconPlus, IconMinus, IconArrowRight, IconUsers, IconList,
  IconCircleCheck,
} from '@tabler/icons-react';

// 📁 Photos à déposer dans /public/images/contact/
const IMG = '/images/contact';
const conteneur = 'max-w-[96rem] mx-auto px-6 md:px-10';

// ⚠️ Adresse à vérifier : le code UAI du lycée est 0910620E (voir ONISEP)
const EMAIL = 'ce.0951780b@ac-versailles.fr';
const TEL = '01 60 88 81 81';
const ADRESSE = '89 Av. Serge Dassault, 91813 Corbeil-Essonnes';
const MAPS = 'https://www.google.com/maps/place/Lyc%C3%A9e+Robert+Doisneau/@48.6234,2.4521,17z';
const PARCOURSUP = 'https://www.parcoursup.gouv.fr';
const MAX_MESSAGE = 1000;

const infos = [
  { icon: IconMapPin, titre: 'Adresse', lignes: ['89 Av. Serge Dassault,', '91813 Corbeil-Essonnes'], href: MAPS },
  { icon: IconPhone, titre: 'Téléphone', lignes: [TEL], href: 'tel:+33160888181' },
  { icon: IconMail, titre: 'Email', lignes: [EMAIL], href: `mailto:${EMAIL}` },
  { icon: IconClock, titre: 'Horaires', lignes: ['Lun — Ven, 08h00 — 17h00'] },
];

const acces = [
  { icon: IconTrain, label: 'RER D', detail: 'Gare Corbeil-Essonnes, 10 min à pied' },
  { icon: IconBus, label: 'Bus', detail: 'Ligne 402, Arrêt Lycée Doisneau' },
  { icon: IconCar, label: 'Voiture', detail: 'A6, sortie Corbeil-Essonnes' },
];

const liens = [
  { label: 'Candidater sur Parcoursup', href: PARCOURSUP, externe: true },
  { label: 'Découvrir la formation', href: '/formation' },
  { label: 'Stages et entreprises', href: '/stages' },
  { label: 'Les épreuves du BTS', href: '/epreuves' },
];

const sujets = [
  "Demande d'information sur le BTS CPI",
  'Candidature / Inscription Parcoursup',
  'Recherche de stage',
  'Offre de stage pour entreprise',
  'Question pédagogique',
  'Problème technique sur la plateforme',
  'Autre',
];

const faq = [
  { q: 'Comment candidater au BTS CPI\u00a0?', r: 'Les candidatures se font exclusivement via Parcoursup entre janvier et mars. Recherchez BTS CPI Doisneau Corbeil-Essonnes sur parcoursup.gouv.fr' },
  { q: 'Quels baccalauréats sont acceptés\u00a0?', r: 'Tous les bacs sont acceptés : Bac général (spécialités scientifiques recommandées), Bac STI2D, Bac Pro EDPI, MP3D, TRPM.' },
  { q: 'Y a-t-il une formation en alternance\u00a0?', r: "Le BTS CPI est proposé en formation initiale. Contactez directement l'établissement pour connaître les disponibilités en alternance." },
  { q: 'Quand se déroule le stage obligatoire\u00a0?', r: "Pour la promotion 2025/2026, le stage se déroule du 11 Mai au 03 Juillet 2026. Durée de 8 semaines en bureau d'études industriel." },
  { q: 'Comment accéder aux ressources de la plateforme\u00a0?', r: "Créez votre compte avec votre email lycée, puis attendez la validation par l'administration. Les ressources sont réservées aux inscrits." },
];

function Titre({ children, className = '' }) {
  return <h2 className={`font-display font-black text-cpi-navy text-3xl md:text-[2.25rem] leading-tight ${className}`}>{children}</h2>;
}

const champ = 'w-full bg-white border border-cpi-navy/25 rounded-md px-3.5 py-2.5 text-cpi-navy placeholder:text-cpi-navy/45 focus:outline-none focus:border-cpi-teal focus:ring-2 focus:ring-cpi-teal/25 transition';
const label = 'block font-bold text-cpi-navy mb-1.5';

export default function ContactPage() {
  const [form, setForm] = useState({ nom: '', email: '', sujet: '', message: '' });
  const [envoye, setEnvoye] = useState(false);
  const [faqOuverte, setFaqOuverte] = useState(null);

  // Pas encore de serveur d'envoi : on ouvre la messagerie du visiteur avec le message pré-rempli.
  // shortcut: dépend du logiciel de messagerie du visiteur, à remplacer par un envoi serveur (Firestore + notification) à l'étape sécurité.
  const handleSubmit = (e) => {
    e.preventDefault();
    const sujet = `[BTS CPI] ${form.sujet}`;
    const corps = `${form.message}\n\n— ${form.nom}\n${form.email}`;
    window.location.href = `mailto:${EMAIL}?subject=${encodeURIComponent(sujet)}&body=${encodeURIComponent(corps)}`;
    setEnvoye(true);
  };

  return (
    <div className="bg-cpi-bg text-cpi-ink">

      {/* ===== HERO ===== */}
      <div className={`${conteneur} pt-6 md:pt-8`}>
        <section className="relative min-h-[24rem] md:min-h-[28rem] flex items-center overflow-hidden rounded-2xl shadow-xl">
          <Image src={`${IMG}/hero-contact.webp`} alt="Enseignant échangeant avec des étudiants du BTS CPI" fill priority sizes="100vw" className="object-cover object-right" />
          <div className="absolute inset-0 bg-cpi-bg/80 md:bg-transparent md:bg-gradient-to-r md:from-cpi-bg/95 md:from-25% md:via-cpi-bg/50 md:via-45% md:to-transparent md:to-65%" />
          <div className="relative px-6 md:px-10 py-12 max-w-2xl">
            <p className="font-display font-bold italic text-cpi-teal mb-2">/ Contact — BTS CPI</p>
            <h1 className="font-display font-black text-cpi-navy text-4xl md:text-5xl xl:text-[3.4rem] leading-[1.1]">
              Contactez<br />l&apos;équipe BTS CPI
            </h1>
            <p className="text-cpi-navy md:text-lg mt-4">Lycée Robert Doisneau — Corbeil-Essonnes</p>
            <p className="text-cpi-navy mt-3 leading-relaxed">
              Formation, stage, plateforme — notre équipe pédagogique vous répond sous 48h en jours ouvrés.
            </p>
            <div className="flex flex-col sm:flex-row gap-3 mt-7">
              <a href="#formulaire" className="whitespace-nowrap inline-flex items-center justify-center gap-2 bg-cpi-navy text-white font-semibold px-6 py-3 rounded-md hover:bg-cpi-teal transition-colors">
                Nous écrire dès maintenant <IconArrowRight size={18} />
              </a>
              <Link href="/equipe" className="whitespace-nowrap inline-flex items-center justify-center gap-2 border-2 border-cpi-navy text-cpi-navy bg-cpi-bg/60 font-semibold px-6 py-2.5 rounded-md hover:bg-cpi-navy hover:text-white transition-colors">
                <IconUsers size={18} /> L&apos;équipe pédagogique
              </Link>
            </div>
          </div>
        </section>
      </div>

      {/* ===== COORDONNÉES ===== */}
      <section className="bg-cpi-navy text-white mt-8">
        <ul className={`${conteneur} grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 lg:divide-x divide-white/40 gap-y-4 py-5`}>
          {infos.map(({ icon: Icon, titre, lignes, href }) => {
            const contenu = (
              <>
                <Icon size={34} stroke={1.4} className="shrink-0" />
                <div className="min-w-0">
                  <p className="font-display font-bold text-lg">{titre} —</p>
                  {lignes.map((l) => <p key={l} className="text-white/90 text-sm md:text-base break-words">{l}</p>)}
                </div>
              </>
            );
            return (
              <li key={titre} className="lg:px-6 first:lg:pl-0">
                {href
                  ? <a href={href} target={href.startsWith('http') ? '_blank' : undefined} rel="noopener noreferrer" className="flex items-center gap-4 hover:text-cpi-bg transition-colors">{contenu}</a>
                  : <div className="flex items-center gap-4">{contenu}</div>}
              </li>
            );
          })}
        </ul>
      </section>

      {/* ===== FORMULAIRE + COMMENT VENIR ===== */}
      <section id="formulaire" className={`${conteneur} py-10 grid grid-cols-1 lg:grid-cols-[58%_1fr] gap-6 scroll-mt-24`}>
        <div className="bg-cpi-card rounded-xl shadow-md p-6 md:p-8">
          <Titre>Envoyer un message</Titre>
          <p className="text-cpi-navy mt-1 mb-6">Réponse sous 48h en jours ouvrés</p>

          {envoye ? (
            <div className="text-center py-10">
              <IconCircleCheck size={56} stroke={1.4} className="text-cpi-teal mx-auto" />
              <h3 className="font-display font-bold text-cpi-navy text-xl mt-3">Votre messagerie s&apos;est ouverte</h3>
              <p className="text-cpi-navy mt-2 max-w-md mx-auto">
                Votre message est pré-rempli : il ne reste qu&apos;à cliquer sur « Envoyer » dans votre logiciel de messagerie.
                Si rien ne s&apos;est ouvert, écrivez-nous directement à <a href={`mailto:${EMAIL}`} className="underline font-semibold">{EMAIL}</a>.
              </p>
              <button onClick={() => { setEnvoye(false); setForm({ nom: '', email: '', sujet: '', message: '' }); }} className="mt-6 text-cpi-navy font-semibold underline">
                Écrire un autre message
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="flex flex-col gap-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="nom" className={label}>Nom complet *</label>
                  <input id="nom" required value={form.nom} onChange={(e) => setForm({ ...form, nom: e.target.value })} placeholder="Jean Dupont" className={champ} />
                </div>
                <div>
                  <label htmlFor="email" className={label}>Adresse email *</label>
                  <input id="email" type="email" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} placeholder="jean.dupont@email.com" className={champ} />
                </div>
              </div>
              <div>
                <label htmlFor="sujet" className={label}>Sujet *</label>
                <select id="sujet" required value={form.sujet} onChange={(e) => setForm({ ...form, sujet: e.target.value })} className={champ}>
                  <option value="">Sélectionner un sujet</option>
                  {sujets.map((s) => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
              {form.sujet === 'Offre de stage pour entreprise' && (
                <p className="bg-cpi-card-strong border-l-4 border-cpi-teal rounded-md px-4 py-3 text-sm text-cpi-navy">
                  Précisez le nom de votre entreprise, le secteur, le poste et les dates de stage envisagées.
                </p>
              )}
              <div>
                <label htmlFor="message" className={label}>Message *</label>
                <textarea id="message" required rows={5} maxLength={MAX_MESSAGE} value={form.message} onChange={(e) => setForm({ ...form, message: e.target.value })} placeholder="Décrivez votre demande en détail..." className={`${champ} resize-none`} />
                <p className="text-right text-sm text-cpi-navy/70 mt-1">{form.message.length}/{MAX_MESSAGE}</p>
              </div>
              <button type="submit" className="self-start inline-flex items-center gap-3 bg-cpi-navy text-white font-semibold text-lg px-6 py-3 rounded-md hover:bg-cpi-teal transition-colors">
                <IconSend size={22} /> Envoyer le message
              </button>
            </form>
          )}
        </div>

        <div className="bg-cpi-card rounded-xl shadow-md p-6 md:p-8">
          <Titre>Comment venir</Titre>
          <ul className="mt-4 space-y-3">
            {acces.map(({ icon: Icon, label: l, detail }) => (
              <li key={l} className="flex items-center gap-4 text-cpi-navy">
                <Icon size={28} stroke={1.5} className="shrink-0" />
                <span><strong>{l}</strong> — {detail}</span>
              </li>
            ))}
          </ul>
          <a href={MAPS} target="_blank" rel="noopener noreferrer" className="mt-5 inline-flex items-center gap-2 bg-cpi-navy text-white font-semibold px-5 py-2.5 rounded-md hover:bg-cpi-teal transition-colors">
            <IconMapPin size={20} /> Ouvrir dans Google Maps <IconArrowRight size={18} />
          </a>

          <hr className="my-6 border-cpi-navy/30" />

          <Titre>Liens utiles</Titre>
          <ul className="mt-3 space-y-1.5">
            {liens.map((li) => {
              const cls = 'inline-flex items-center gap-3 text-cpi-teal font-semibold underline underline-offset-4 hover:text-cpi-navy';
              // Icône « lien externe » seulement pour les sites extérieurs ; flèche pour les pages du site
              const Icone = li.externe ? IconExternalLink : IconArrowRight;
              const contenu = <><Icone size={20} className="text-cpi-navy" />{li.label}</>;
              return (
                <li key={li.label}>
                  {li.externe
                    ? <a href={li.href} target="_blank" rel="noopener noreferrer" className={cls}>{contenu}</a>
                    : <Link href={li.href} className={cls}>{contenu}</Link>}
                </li>
              );
            })}
          </ul>

          <hr className="my-6 border-cpi-navy/30" />

          <p className="bg-cpi-card-strong rounded-lg p-4 flex gap-3 text-cpi-navy">
            <IconInfoCircle size={28} stroke={1.5} className="shrink-0" />
            <span><strong>Urgence administrative</strong> — Pour les urgences, appelez directement le lycée au {TEL}.</span>
          </p>
        </div>
      </section>

      {/* ===== LE LYCÉE + CARTE ===== */}
      <section className={`${conteneur} pb-10 grid grid-cols-1 lg:grid-cols-[38%_1fr] gap-6 items-center`}>
        <div>
          <Titre>Lycée Robert Doisneau</Titre>
          <p className="text-cpi-navy text-lg mt-3">{ADRESSE}</p>
          <a href={MAPS} target="_blank" rel="noopener noreferrer" className="mt-5 inline-flex items-center gap-2 bg-cpi-navy text-white font-semibold px-5 py-2.5 rounded-md hover:bg-cpi-teal transition-colors">
            <IconMapPin size={20} /> Ouvrir dans Maps <IconArrowRight size={18} />
          </a>
        </div>
        <div className="rounded-2xl overflow-hidden shadow-xl h-64 md:h-80">
          <iframe
            src="https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d2632.5!2d2.4499!3d48.6234!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x47e5e7352e6ed477%3A0xdcd9338f122a9648!2sLyc%C3%A9e+Robert+Doisneau!5e0!3m2!1sfr!2sfr!4v1"
            className="w-full h-full border-0"
            allowFullScreen
            loading="lazy"
            referrerPolicy="no-referrer-when-downgrade"
            title="Lycée Robert Doisneau — Corbeil-Essonnes"
          />
        </div>
      </section>

      {/* ===== FAQ ===== */}
      <section className={`${conteneur} pb-10`}>
        <Titre className="mb-5">Questions fréquentes</Titre>
        <ul className="bg-cpi-card rounded-xl shadow-md divide-y divide-cpi-navy/20">
          {faq.map((item, i) => {
            const ouvert = faqOuverte === i;
            return (
              <li key={item.q}>
                <button
                  onClick={() => setFaqOuverte(ouvert ? null : i)}
                  aria-expanded={ouvert}
                  className="w-full flex items-center justify-between gap-4 px-5 py-3.5 text-left font-bold text-cpi-navy md:text-lg hover:bg-cpi-card-strong/60 transition-colors"
                >
                  {item.q}
                  {ouvert ? <IconMinus size={22} className="shrink-0" /> : <IconPlus size={22} className="shrink-0" />}
                </button>
                {ouvert && <p className="px-5 pb-4 text-cpi-navy leading-relaxed">{item.r}</p>}
              </li>
            );
          })}
        </ul>
      </section>

      {/* ===== CTA ===== */}
      <section className="max-w-[96rem] mx-auto grid grid-cols-1 lg:grid-cols-2 items-center pb-10">
        <div className="relative h-56 sm:h-72 mx-6 md:mx-10 lg:mr-0 rounded-2xl overflow-hidden shadow-xl">
          <Image src={`${IMG}/cta-contact.webp`} alt="Étudiants du BTS CPI en atelier" fill sizes="(min-width: 1024px) 50vw, 100vw" className="object-cover" />
        </div>
        <div className="px-6 md:px-10 pt-8 lg:pt-0">
          <h2 className="font-display font-black text-cpi-navy text-3xl md:text-[2.25rem] leading-tight">
            <span className="text-cpi-teal">/</span> Prêt à rejoindre le BTS CPI Doisneau ?
          </h2>
          <p className="text-cpi-navy mt-3 leading-relaxed">
            Candidatez sur Parcoursup et rejoignez une formation d&apos;excellence en conception industrielle.
          </p>
          <div className="flex flex-col sm:flex-row gap-3 mt-6">
            <a href={PARCOURSUP} target="_blank" rel="noopener noreferrer" className="inline-flex items-center justify-center gap-2 bg-cpi-navy text-white font-semibold px-6 py-3 rounded-md hover:bg-cpi-teal transition-colors">
              Candidater sur Parcoursup <IconArrowRight size={18} />
            </a>
            <Link href="/formation" className="inline-flex items-center justify-center gap-2 border-2 border-cpi-navy text-cpi-navy font-semibold px-6 py-2.5 rounded-md hover:bg-cpi-navy hover:text-white transition-colors">
              <IconList size={18} /> Voir la formation
            </Link>
          </div>
        </div>
      </section>

    </div>
  );
}