import Link from "next/link";

// Page statique : rendue côté serveur (rapide, pas de "use client")
export const metadata = {
  title: "Mentions légales — CPI Doisneau",
};

const MISE_A_JOUR = "décembre 2026";

function Section({ titre, children }) {
  return (
    <section className="bg-cpi-card rounded-2xl p-6 md:p-8">
      <h2 className="font-display font-black text-cpi-navy text-2xl md:text-[1.75rem] leading-tight mb-4">{titre}</h2>
      <div className="space-y-3 text-cpi-ink leading-relaxed">{children}</div>
    </section>
  );
}

const Puce = () => <span className="w-2 h-2 bg-cpi-teal shrink-0 mt-[0.55rem]" aria-hidden="true" />;

function Liste({ items }) {
  return (
    <ul className="space-y-2">
      {items.map((t, i) => (
        <li key={i} className="flex gap-3"><Puce /><span>{t}</span></li>
      ))}
    </ul>
  );
}

const lien = "text-cpi-teal font-semibold underline underline-offset-2 hover:text-cpi-navy";

export default function MentionsLegalesPage() {
  return (
    <div className="bg-cpi-bg text-cpi-ink min-h-screen">
      <article className="max-w-[60rem] mx-auto px-6 md:px-10 pt-10 md:pt-14 pb-14">

        {/* En-tête */}
        <p className="font-display font-bold italic text-cpi-teal mb-2">/ Informations légales</p>
        <h1 className="font-display font-black text-cpi-navy text-4xl md:text-5xl leading-[1.1]">Mentions légales</h1>
        <div className="w-16 h-1 bg-cpi-teal rounded-full mt-4" aria-hidden="true" />
        <p className="text-cpi-navy md:text-lg mt-5 leading-relaxed">
          Informations relatives à l&apos;éditeur, à l&apos;hébergement et à la protection des données
          de la plateforme pédagogique CPI Doisneau.
        </p>

        <div className="space-y-5 mt-10">

          <Section titre="Éditeur du site">
            <p>
              La plateforme <strong>CPI Doisneau</strong> est un site pédagogique dédié au BTS Conception de
              Produits Industriels du Lycée Robert Doisneau (Corbeil-Essonnes).
            </p>
            <Liste items={[
              <><strong>Éditeur et directeur de la publication :</strong> M. Kraiem, enseignant en BTS CPI</>,
              <><strong>Conception et développement :</strong> M. Kraiem</>,
              <><strong>Contact :</strong> via la <Link href="/contact" className={lien}>page Contact</Link></>,
            ]} />
          </Section>

          <Section titre="Hébergement">
            <Liste items={[
              <><strong>Site :</strong> Vercel Inc. — 440 N Barranca Ave #4133, Covina, CA 91723, États-Unis — <a href="https://vercel.com" target="_blank" rel="noopener noreferrer" className={lien}>vercel.com</a></>,
              <><strong>Comptes et données de la plateforme :</strong> Google Firebase (authentification et base de données)</>,
              <><strong>Fichiers pédagogiques :</strong> Cloudinary</>,
            ]} />
          </Section>

          <Section titre="Propriété intellectuelle">
            <p>
              Les contenus pédagogiques publiés sur la plateforme (cours, TD, TP, sujets, documents) restent la
              propriété de leurs auteurs. Ils sont réservés à un usage pédagogique par les étudiants et
              enseignants du BTS CPI ; toute reproduction ou diffusion en dehors de ce cadre nécessite
              l&apos;accord de leur auteur.
            </p>
            <p>
              Les noms et logos des logiciels cités (SolidWorks, CATIA, Meca3D, RDM6…) sont des marques
              appartenant à leurs propriétaires respectifs.
            </p>
          </Section>

          <Section titre="Crédits photos">
            <p>
              Les illustrations du site proviennent de photos prises au Lycée Robert Doisneau, de banques
              d&apos;images libres de droits (dont Unsplash) et d&apos;images générées par intelligence artificielle.
            </p>
          </Section>

          <Section titre="Données personnelles">
            <p>
              Lors de la création d&apos;un compte, la plateforme enregistre : nom, prénom, adresse email,
              rôle (étudiant ou enseignant), promotion et, facultativement, une photo de profil.
            </p>
            <Liste items={[
              <><strong>Finalité :</strong> donner accès aux ressources pédagogiques du BTS CPI et au suivi des stages.</>,
              <><strong>Destinataires :</strong> l&apos;équipe pédagogique et l&apos;administrateur de la plateforme. Les données ne sont ni vendues ni transmises à des tiers à des fins commerciales.</>,
              <><strong>Durée de conservation :</strong> les comptes sont désactivés automatiquement deux ans après l&apos;inscription.</>,
              <><strong>Formulaire de contact :</strong> il ouvre votre propre messagerie ; aucun message n&apos;est enregistré sur le site.</>,
            ]} />
            <p>
              Conformément au Règlement général sur la protection des données (RGPD), vous disposez d&apos;un droit
              d&apos;accès, de rectification, d&apos;effacement et d&apos;opposition sur vos données. Pour l&apos;exercer, écrivez-nous
              depuis la <Link href="/contact" className={lien}>page Contact</Link>. Vous pouvez également adresser une
              réclamation à la CNIL (<a href="https://www.cnil.fr" target="_blank" rel="noopener noreferrer" className={lien}>cnil.fr</a>).
            </p>
          </Section>

          <Section titre="Cookies">
            <p>
              La plateforme utilise uniquement un cookie technique de session, nécessaire à la connexion à
              l&apos;espace privé. Aucun cookie publicitaire ni de mesure d&apos;audience n&apos;est utilisé.
            </p>
            <p>
              La carte Google Maps affichée sur la page Contact est fournie par Google, qui peut déposer ses
              propres cookies.
            </p>
          </Section>

          <Section titre="Liens externes">
            <p>
              Le site contient des liens vers d&apos;autres sites (Parcoursup, site du lycée, éditeurs de logiciels…).
              Leur contenu ne relève pas de la responsabilité de l&apos;éditeur de la plateforme.
            </p>
          </Section>
        </div>

        <p className="text-sm text-cpi-navy/80 mt-8">Dernière mise à jour : {MISE_A_JOUR}.</p>
      </article>
    </div>
  );
}