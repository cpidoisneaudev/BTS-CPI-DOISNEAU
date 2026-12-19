import Link from 'next/link';

export default function Footer() {
  // L'année scolaire bascule en septembre
  const now = new Date();
  const annee = now.getFullYear();
  const debut = now.getMonth() >= 8 ? annee : annee - 1;
  const promo = `${debut}/${debut + 1}`;

  return (
    <footer className="border-t border-white/15 bg-cpi-navy px-6 md:px-10 py-10">
      
      <div className="max-w-[96rem] mx-auto grid grid-cols-2 md:grid-cols-4 gap-8 md:gap-10 mb-8">
        
        {/* Logo + description - pleine largeur sur mobile */}
        <div className="col-span-2 md:col-span-1">
          <Link href="/" className="inline-block mb-4 font-display font-black text-white text-2xl">
            CPI Doisneau
          </Link>
          <p className="text-white/70 text-sm leading-relaxed">
            Plateforme pédagogique du BTS Conception de Produits Industriels du Lycée Robert Doisneau.
          </p>
        </div>

        {/* Formation */}
        <div>
          <h4 className="text-white text-sm font-medium mb-4">Formation</h4>
          <div className="flex flex-col gap-2">
            <Link href="/formation" className="text-white/70 text-sm hover:text-white transition-colors">Programme</Link>
            <Link href="/equipe" className="text-white/70 text-sm hover:text-white transition-colors">Équipe éducative</Link>
            <Link href="/logiciels" className="text-white/70 text-sm hover:text-white transition-colors">Logiciels</Link>
            <Link href="/stages" className="text-white/70 text-sm hover:text-white transition-colors">Recherche de stage</Link>
          </div>
        </div>

        {/* Espace privé */}
        <div>
          <h4 className="text-white text-sm font-medium mb-4">Espace privé</h4>
          <div className="flex flex-col gap-2">
            <Link href="/dashboard" className="text-white/70 text-sm hover:text-white transition-colors">Dashboard étudiant</Link>
            <Link href="/dashboard" className="text-white/70 text-sm hover:text-white transition-colors">Espace professeur</Link>
            <Link href="/login" className="text-white/70 text-sm hover:text-white transition-colors">Connexion</Link>
          </div>
        </div>

        {/* Lycée */}
        <div>
          <h4 className="text-white text-sm font-medium mb-4">Lycée</h4>
          <div className="flex flex-col gap-2">
            <a href="https://lyc-doisneau-corbeil.ac-versailles.fr/" target="_blank" rel="noopener noreferrer" className="text-white/70 text-sm hover:text-white transition-colors">Site du lycée</a>
            <Link href="/contact" className="text-white/70 text-sm hover:text-white transition-colors">Contact</Link>
            <Link href="/mentions-legales" className="text-white/70 text-sm hover:text-white transition-colors">Mentions légales</Link>
          </div>
        </div>

      </div>

      {/* Bas du footer */}
      <div className="max-w-[96rem] mx-auto flex flex-col sm:flex-row justify-between items-center gap-3 pt-6 border-t border-white/15">
        <p className="text-white/70 text-xs text-center sm:text-left">
          © {annee} CPI Doisneau — Lycée Robert Doisneau, Corbeil-Essonnes
        </p>
        <span className="text-white/70 text-xs bg-white/10 border border-white/15 rounded px-3 py-1 whitespace-nowrap">
          BTS CPI — Promotion {promo}
        </span>
      </div>

    </footer>
  );
}