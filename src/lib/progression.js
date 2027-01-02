// Vue « Progression » de Mes enseignements : les ressources rangées semaine par semaine,
// en colonnes Cours / TD / TP / Évaluations, regroupées par séquence (champ « chapitre »).

// Vacances scolaires zone C (académie de Versailles), 2026-2027 — arrêté du 22 octobre 2025.
// debut = premier samedi de vacances, fin = lundi de reprise. À compléter chaque année.
export const VACANCES = [
  { nom: 'Vacances de la Toussaint', debut: '2026-10-17', fin: '2026-11-02' },
  { nom: 'Vacances de Noël', debut: '2026-12-19', fin: '2027-01-04' },
  { nom: "Vacances d'hiver", debut: '2027-02-06', fin: '2027-02-22' },
  { nom: 'Vacances de printemps', debut: '2027-04-03', fin: '2027-04-19' },
  { nom: "Vacances d'été", debut: '2027-07-03', fin: '2027-09-01' },
];

// Colonne du tableau selon le type de ressource
export const COLONNES = [
  { cle: 'cours', label: 'Cours', types: ['cours', 'projet'] },
  { cle: 'td', label: 'Travaux dirigés', types: ['td'] },
  { cle: 'tp', label: 'Travaux pratiques', types: ['tp'] },
  { cle: 'eval', label: 'Évaluations & devoirs', types: ['examen', 'devoir', 'corrige'] },
];
const PREFIXE = { cours: 'C', projet: 'P', td: 'TD', tp: 'TP', examen: 'DS', devoir: 'DM', corrige: 'Corr.' };

// Couleurs des séquences (dans l'ordre alphabétique des séquences de la matière)
const TEINTES = [
  ['#2e67b1', '#e8f0fa'], ['#2f9e55', '#eef7f1'], ['#6f63d0', '#eeecfb'], ['#c8621e', '#fbeee4'],
  ['#1b7f95', '#e4f1f8'], ['#a1325f', '#fde8f1'], ['#8a6d00', '#fff6d6'], ['#4b5d70', '#eef2f6'],
];
export const SANS_SEQUENCE = 'Sans séquence';

const j2 = (n) => String(n).padStart(2, '0');
const cleJour = (d) => `${d.getFullYear()}-${j2(d.getMonth() + 1)}-${j2(d.getDate())}`;
const depuisCle = (k) => { const [a, m, j] = k.split('-').map(Number); return new Date(a, m - 1, j); };

// Lundi de la semaine d'une date (clé « AAAA-MM-JJ », heure locale)
export function lundiDe(date) {
  const d = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  d.setDate(d.getDate() - ((d.getDay() + 6) % 7));
  return cleJour(d);
}

// Date de la séance : champ « semaine » saisi par le prof, sinon date de publication
export function dateDe(c) {
  if (typeof c.semaine === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(c.semaine)) return depuisCle(c.semaine);
  const t = c.dateCreation;
  if (t?.toDate) return t.toDate();
  if (t?.seconds) return new Date(t.seconds * 1000);
  return new Date(0);
}

// Numéro de semaine ISO (celui des agendas)
export function numeroSemaine(lundi) {
  const d = depuisCle(lundi);
  d.setDate(d.getDate() + 3); // jeudi de la semaine
  const premierJeudi = new Date(d.getFullYear(), 0, 4);
  return 1 + Math.round(((d - premierJeudi) / 86400000 - 3 + ((premierJeudi.getDay() + 6) % 7)) / 7);
}

const MOIS = ['janv.', 'févr.', 'mars', 'avr.', 'mai', 'juin', 'juil.', 'août', 'sept.', 'oct.', 'nov.', 'déc.'];
// « 4 – 9 janv. » ou « 30 nov. – 5 déc. » (du lundi au samedi)
export function libelleSemaine(lundi) {
  const a = depuisCle(lundi);
  const b = new Date(a); b.setDate(b.getDate() + 5);
  return a.getMonth() === b.getMonth()
    ? `${a.getDate()} – ${b.getDate()} ${MOIS[b.getMonth()]}`
    : `${a.getDate()} ${MOIS[a.getMonth()]} – ${b.getDate()} ${MOIS[b.getMonth()]}`;
}
const libelleJour = (k) => { const d = depuisCle(k); return `${d.getDate()} ${MOIS[d.getMonth()]}`; };

// Vacances comprises strictement entre deux semaines affichées (semaines décroissantes)
function vacancesEntre(lundiRecent, lundiAncien) {
  return VACANCES.filter((v) => v.debut > lundiAncien && v.debut < lundiRecent);
}

/**
 * Construit les lignes du tableau.
 * docs : ressources déjà filtrées (matière, type, recherche). Renvoie des lignes :
 *  { genre: 'semaine', lundi, numero, libelle, courante, seq, cases: { cours: [...], td, tp, eval } }
 *  { genre: 'vacances', nom, libelle }
 * Chaque case contient { doc, code, corriges: [doc…] }. La ligne porte aussi « rang » : position
 * dans son groupe de séquence (0 = première ligne du groupe) et « taille » du groupe.
 */
export function construireProgression(docs, aujourdhui = new Date()) {
  const sequences = [...new Set(docs.map((d) => d.chapitre?.trim() || SANS_SEQUENCE))]
    .sort((a, b) => a.localeCompare(b, 'fr', { numeric: true }));
  const teinte = (s) => TEINTES[sequences.indexOf(s) % TEINTES.length];

  // Codes courts : saisis par le prof, sinon numérotés par séquence et par type, dans l'ordre des dates
  const codes = new Map();
  const compteurs = {};
  [...docs].sort((a, b) => dateDe(a) - dateDe(b)).forEach((d) => {
    const s = d.chapitre?.trim() || SANS_SEQUENCE;
    const cle = `${s}|${d.type}`;
    compteurs[cle] = (compteurs[cle] || 0) + 1;
    codes.set(d.id, (d.code || '').trim() || `${PREFIXE[d.type] || 'R'}${compteurs[cle]}`);
  });

  // Corrigés accrochés à leur TD / devoir / examen quand celui-ci est affiché
  const ids = new Set(docs.map((d) => d.id));
  const corrigesDe = {};
  docs.forEach((d) => {
    if (d.type === 'corrige' && d.corrigeDe && ids.has(d.corrigeDe)) (corrigesDe[d.corrigeDe] ||= []).push(d);
  });
  const accroches = new Set(Object.values(corrigesDe).flat().map((d) => d.id));

  // Regroupement par semaine
  const semaines = {};
  docs.forEach((d) => {
    if (accroches.has(d.id)) return;
    const lundi = lundiDe(dateDe(d));
    const col = COLONNES.find((c) => c.types.includes(d.type))?.cle || 'cours';
    const s = (semaines[lundi] ||= { cases: { cours: [], td: [], tp: [], eval: [] }, seqs: {} });
    s.cases[col].push({ doc: d, code: codes.get(d.id), corriges: corrigesDe[d.id] || [] });
    const seq = d.chapitre?.trim() || SANS_SEQUENCE;
    s.seqs[seq] = (s.seqs[seq] || 0) + 1;
  });
  Object.values(semaines).forEach((s) => Object.values(s.cases).forEach((l) =>
    l.sort((a, b) => a.code.localeCompare(b.code, 'fr', { numeric: true }))));

  const lundiCourant = lundiDe(aujourdhui);
  const lundis = Object.keys(semaines).sort().reverse(); // la plus récente en haut
  const lignes = [];
  lundis.forEach((lundi, i) => {
    if (i > 0) {
      vacancesEntre(lundis[i - 1], lundi).forEach((v) => {
        const fin = depuisCle(v.fin); fin.setDate(fin.getDate() - 2); // samedi avant la reprise
        lignes.push({ genre: 'vacances', nom: v.nom, libelle: `${libelleJour(v.debut)} – ${libelleJour(cleJour(fin))}` });
      });
    }
    const s = semaines[lundi];
    // Séquence de la semaine : la plus représentée
    const seq = Object.entries(s.seqs).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))[0][0];
    lignes.push({
      genre: 'semaine', lundi, numero: numeroSemaine(lundi), libelle: libelleSemaine(lundi),
      courante: lundi === lundiCourant, seq, teinte: teinte(seq), cases: s.cases,
    });
  });

  // Groupes de semaines consécutives de même séquence (une bande de couleur par groupe)
  for (let i = 0; i < lignes.length; i++) {
    const l = lignes[i];
    if (l.genre !== 'semaine') continue;
    const debut = i > 0 && lignes[i - 1].genre === 'semaine' && lignes[i - 1].seq === l.seq;
    if (debut) { l.rang = lignes[i - 1].rang + 1; continue; }
    let n = 1;
    while (lignes[i + n]?.genre === 'semaine' && lignes[i + n].seq === l.seq) n++;
    l.rang = 0; l.taille = n;
  }
  return { lignes, sequences, teinte };
}
