// Projets : les 3 types (épreuves du BTS CPI) et leurs contenus officiels.
// Source : référentiel BTS CPI 2015, annexe V (U51 p. 94-97, U61 p. 100-101, U62 p. 102-104).
// « officiel » = texte du référentiel ; « lycee » = organisation propre au lycée (à compléter par l'équipe).

export const TYPES_PROJET = [
  {
    cle: 'prototypage',
    ancien: 'Prototypage', // valeur enregistrée dans Firestore (champ « type »)
    label: 'Projet de prototypage',
    court: 'Prototypage',
    unite: 'U61',
    epreuve: 'E6 « Prototypage et industrialisation des produits »',
    coef: 2,
    couleur: '#1b7f95',
    fond: '#e4f1f8',
    image: '/prototypage.jpg',
    resume: "Réaliser le prototype d'une pièce ou d'un mécanisme pour valider une idée ou une solution de conception, puis vérifier son comportement au regard du cahier des charges fonctionnel.",
    reperes: [
      { val: '1ʳᵉ année', lib: '2ᵉ semestre' },
      { val: '20 h max', lib: 'par étudiant' },
      { val: 'C13', lib: 'compétence évaluée' },
      { val: 'CCF', lib: 'revue de projet' },
    ],
    objectifs: [
      "Participer à la définition et à la concrétisation d'une boucle de conception de tout ou partie d'un produit mécanique à l'aide de dispositifs de prototypage.",
      'Valider le comportement du système conçu au regard du cahier des charges fonctionnel.',
      'Réaliser au moins une itération de conception à partir des résultats obtenus.',
    ],
    contexte: "La solution initiale à valider et le cahier des charges sont proposés par l'équipe pédagogique. Ils peuvent être issus de projets industriels réels, de projets de conception détaillée ou de travaux collaboratifs d'optimisation des années précédentes.",
    competences: [{ code: 'C13', texte: "Intégrer le prototypage dans la conception et la réalisation d'un produit" }],
    taches: "A3-T4 : participer à la réalisation d'un prototype pour optimiser et valider une conception · A3-T7 : participer aux essais et à la validation des conditions de fonctionnement.",
    organisation: "Le projet peut concerner un étudiant ou une équipe (sous-ensemble de plusieurs pièces prototypées). En équipe, la répartition des tâches est formalisée dans un contrat individuel. Le travail d'un étudiant ne peut excéder 20 heures sur le temps scolaire.",
    evaluation: [
      ['Unité', 'U61 — Épreuve E6 « Prototypage et industrialisation des produits »'],
      ['Coefficient', '2'],
      ['Année', '1ʳᵉ année ; évaluation au 2ᵉ semestre (période propre à chaque candidat)'],
      ['Durée du travail', '20 heures maximum par étudiant'],
      ["Mode d'évaluation", "CCF, 1 situation : revue de projet de prototypage animée par un professeur de SII"],
      ['Présentation orale', 'Présentation (collective possible) de 30 min maximum + questionnement individuel de 10 min'],
      ['Critères', "Indicateurs de performance de C13 ; fiche type d'évaluation de l'Inspection générale"],
    ],
    livrables: ['Dossier numérique, support de la présentation', 'Le ou les prototypes réalisés'],
    attendus: "La présentation contient : les éléments du cahier des charges à valider, la solution initiale, les démarches de prototypage justifiées, l'analyse des résultats obtenus et au moins une itération de conception.",
    pages: '100-101',
  },
  {
    cle: 'collaboratif',
    ancien: 'Collaboratif CPRP',
    label: "Projet collaboratif d'optimisation",
    court: 'Collaboratif',
    unite: 'U62',
    epreuve: 'E6 « Prototypage et industrialisation des produits »',
    coef: 3,
    couleur: '#c8621e',
    fond: '#fbeee4',
    image: '/collaboratif.jpg',
    resume: "Optimiser un produit et son processus de réalisation en équipe, avec des spécialistes de la réalisation : modifications justifiées par des critères techniques, économiques ou écologiques.",
    reperes: [
      { val: '2ᵉ année', lib: 'période selon le groupe' },
      { val: '≈ 20 h', lib: 'de travail collaboratif' },
      { val: 'C4 · C11', lib: 'compétences évaluées' },
      { val: 'CCF', lib: 'revue de projet finale' },
    ],
    objectifs: [
      'Proposer des solutions de conception compatibles avec les procédés envisageables.',
      "Intégrer les spécifications induites par l'optimisation technico-économique du processus de réalisation.",
      "Collaborer à l'évolution de la maquette numérique et argumenter les modifications proposées.",
      "Identifier son rôle au sein d'un groupe projet et respecter ses objectifs et ses règles.",
    ],
    contexte: "Le dossier-sujet est un dossier technique numérique fourni par l'équipe pédagogique, à partir de projets industriels réels, de projets menés les années précédentes ou proposés par une entreprise. Le groupe réunit des étudiants du BTS CPI et d'un BTS de spécialité complémentaire (à défaut, des professionnels ou un enseignant).",
    competences: [
      { code: 'C4', texte: "S'impliquer dans un groupe projet et argumenter des choix techniques" },
      { code: 'C11', texte: "Participer à un processus collaboratif d'optimisation de conception et de réalisation de produit" },
    ],
    taches: "A3-T2 : collaborer à l'étude de pré-industrialisation (relation produit – matériau – procédé – coût) · A4-T2 : collaborer au sein d'un groupe projet et argumenter pour valider une étude.",
    organisation: "Environ 20 heures de travail collaboratif, organisées autour de réunions, de phases de travail personnel et d'échanges à distance, avec des outils numériques de partage. Le travail peut être concentré sur une ou deux semaines. La taille des groupes dépend du support et des collaborations.",
    evaluation: [
      ['Unité', 'U62 — Épreuve E6 « Prototypage et industrialisation des produits »'],
      ['Coefficient', '3'],
      ['Année', '2ᵉ année ; période propre à chaque groupe projet'],
      ['Durée du travail', 'Environ 20 heures'],
      ["Mode d'évaluation", 'CCF, 1 situation : évaluation en cours de projet et revue de projet finale'],
      ['Présentation orale', 'Présentation collective de 30 min maximum + questionnement individuel de 10 min'],
      ['Critères', "Indicateurs de performance de C4 et C11 ; fiche type d'évaluation de l'Inspection générale"],
    ],
    livrables: ['Dossier numérique de projet collaboratif', "Maquette numérique de la proposition d'optimisation"],
    attendus: "La présentation justifie : la situation d'amélioration et son analyse, les critères d'optimisation possibles et retenus, les phases de progression du projet, les résultats de l'optimisation et la maquette numérique. Une implication équilibrée des étudiants est attendue.",
    pages: '102-104',
  },
  {
    cle: 'industriel',
    ancien: 'Projet final',
    label: 'Projet industriel',
    court: 'Industriel',
    unite: 'U51',
    epreuve: 'E5 « Projet industriel » — Conception détaillée',
    coef: 5,
    couleur: '#6f63d0',
    fond: '#eeecfb',
    image: '/projetU51.jpg',
    resume: "Conception détaillée de tout ou partie d'un système mécanique à partir d'une conception préliminaire : maquette numérique, dimensionnement, optimisation et dossier de définition.",
    reperes: [
      { val: '2ᵉ année', lib: 'en groupe de 3 à 5' },
      { val: '80 h max', lib: 'par étudiant' },
      { val: 'C7 · C12 · C14', lib: 'compétences évaluées' },
      { val: '40 min', lib: 'épreuve orale ponctuelle' },
    ],
    objectifs: [
      "Produire une solution détaillée de tout ou partie d'un mécanisme à partir d'une conception préliminaire.",
      'Réaliser tout ou partie du dossier de définition en respectant les normes de cotation.',
      "Intégrer les démarches d'optimisation (éco-conception, réalisation, productivité, coûts, design…).",
      'Travailler en équipe.',
    ],
    contexte: "Le projet part d'un dossier de conception préliminaire remis au groupe (cahier des charges fonctionnel, analyses, recherches de solutions, notes de calcul, maquette préliminaire). Le dossier et le contrat individuel de chaque étudiant sont validés en commission académique présidée par l'IPR.",
    competences: [
      { code: 'C7', texte: "Concevoir et définir, à l'aide d'un logiciel de CAO et des outils de simulation associés, tout ou partie d'un ensemble" },
      { code: 'C12', texte: "Intégrer l'éco-conception dans la conception d'un produit" },
      { code: 'C14', texte: "Élaborer le dossier de définition d'un produit mécanique (pièces cotées et tolérancées)" },
    ],
    taches: 'A2-T3, A3-T1, A3-T3, A3-T5, A3-T6, A3-T8, A3-T9 : maquette numérique 3D, dimensionnement des composants, optimisation sur le cycle de vie, dessins de définition, dossier technique et représentations dérivées.',
    organisation: "Groupe de 3 étudiants minimum, 4 à 5 au maximum. Chaque étudiant a un contrat individuel et la responsabilité d'une partie du produit. Le travail d'un étudiant ne peut excéder 80 heures sur le temps scolaire. Dossier limité à 30 pages hors plans et annexes.",
    evaluation: [
      ['Unité', 'U51 — Épreuve E5 « Projet industriel » (conception détaillée)'],
      ['Coefficient', '5'],
      ['Année', '2ᵉ année'],
      ['Durée du travail', '80 heures maximum par étudiant'],
      ["Mode d'évaluation", 'Épreuve ponctuelle orale et pratique de 40 min, en 3 phases'],
      ['Présentation orale', 'Phase 1 : note de suivi de projet (30 pts) · Phase 2 : présentation de 15 min max · Phase 3 : entretien de 20 min max (phases 2 et 3 : 70 pts)'],
      ['Critères', "Indicateurs de performance de C7, C12 et C14 ; dossier, prestation orale et proposition de note de l'équipe"],
    ],
    livrables: [
      'Maquette numérique de conception détaillée de sa partie',
      'Dossier de projet et nomenclature (tirages et fichiers)',
      "Dessins de définition cotés et tolérancés (au moins une pièce spécifiée)",
      'Justifications des choix matière – forme – procédé et éco-conception',
    ],
    attendus: "Le dossier décrit les activités réalisées en autonomie et avec le groupe, les solutions retenues et les procédures garantissant la conformité au cahier des charges de la partie dont l'étudiant a la responsabilité.",
    pages: '94-97',
  },
];

export const REFERENTIEL_URL = 'https://sti.eduscol.education.fr/sites/eduscol.education.fr.sti/files/BTS_CPI_-_Referentiel.pdf';

export const typeParCle = (cle) => TYPES_PROJET.find((t) => t.cle === cle);

// Type d'un projet Firestore : accepte l'ancienne valeur (« Prototypage », « Collaboratif CPRP », « Projet final »)
export const typeDuProjet = (p) =>
  TYPES_PROJET.find((t) => t.ancien === p?.type || t.cle === p?.type) || null;

// Projets visibles pour l'utilisateur : les étudiants ne voient que les projets publiés
export const projetsVisibles = (liste, estProf) => (estProf ? liste : liste.filter((p) => p.statut === 'publié'));

// Membres d'un projet : étudiants d'un côté, encadrants de l'autre (champ « role » libre)
export function equipeDuProjet(p) {
  const membres = p?.membres || [];
  const estEncadrant = (m) => /encadr|prof|enseign|tuteur/i.test(m.role || '');
  return {
    etudiants: membres.filter((m) => !estEncadrant(m)),
    encadrants: [...membres.filter(estEncadrant), ...(p?.profNom && !membres.some(estEncadrant) ? [{ nom: p.profNom, role: 'Encadrant' }] : [])],
  };
}
