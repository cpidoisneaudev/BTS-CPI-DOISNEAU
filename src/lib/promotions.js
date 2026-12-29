// Promotions : l'admin saisit des NOMBRES d'étudiants, les pourcentages sont calculés ici
// (partagé entre la page « Nos promotions » et le formulaire admin).

export const POURSUITE = [
  { cle: 'ingenieur', label: "Écoles d'ingénieurs", couleur: '#0f7c86' },
  { cle: 'licence', label: 'Licence professionnelle', couleur: '#3b9be0' },
  { cle: 'ats', label: 'ATS', couleur: '#6fb6ea' },
  { cle: 'autres', label: 'Autres études', couleur: '#a9d3f2' },
];
export const APRES = [
  { cle: 'etudes', label: "Poursuite d'études", couleur: '#0f7c86' },
  { cle: 'emploi', label: 'Emploi', couleur: '#5aaee8' },
  { cle: 'autre', label: 'Autre / non renseigné', couleur: '#bfe0f6' },
];

const n = (v) => (Number.isFinite(Number(v)) && v !== '' && v !== null ? Number(v) : 0);
// Pourcentage arrondi à l'unité (0 si le total est nul)
export const pct = (part, total) => (total > 0 ? Math.round((part / total) * 100) : 0);

// Tous les chiffres affichés, à partir des nombres saisis
export function calculer(p) {
  const effectif = n(p?.effectif);
  const diplomes = n(p?.diplomes);
  const poursuite = Object.fromEntries(POURSUITE.map((x) => [x.cle, n(p?.poursuite?.[x.cle])]));
  const etudes = Object.values(poursuite).reduce((s, v) => s + v, 0);
  const emploi = n(p?.emploi);
  const autre = Math.max(diplomes - etudes - emploi, 0);
  return {
    effectif, diplomes, poursuite, etudes, emploi, autre,
    taux: effectif > 0 ? Math.round((diplomes / effectif) * 1000) / 10 : null, // une décimale : 92,9 %
    apres: { etudes, emploi, autre },
  };
}

// Incohérences bloquantes pour le formulaire admin (liste vide = OK)
export function erreursPromotion(p) {
  const c = calculer(p);
  const e = [];
  if (c.effectif <= 0) e.push("Indiquez l'effectif de la promotion.");
  if (c.diplomes > c.effectif) e.push(`Plus de diplômés (${c.diplomes}) que d'étudiants (${c.effectif}).`);
  if (c.etudes + c.emploi > c.diplomes) e.push(`Poursuites d'études + emplois (${c.etudes + c.emploi}) dépassent le nombre de diplômés (${c.diplomes}).`);
  return e;
}
