export const FILIERES = {
  GL: "Génie logiciel",
  RT: "Réseaux et télécoms",
  IG: "Informatique de gestion",
};

export const MATIERES = {
  PWA: { libelle: "Développement PWA", coef: 4 },
  BDD: { libelle: "Bases de données", coef: 3 },
  ALG: { libelle: "Algorithmique", coef: 3 },
  ANG: { libelle: "Anglais technique", coef: 2 },
};

export function valider(etudiant) {
  const erreurs = [];
  if (!/^[A-Z]{2}\d-\d{3}$/.test(etudiant.matricule)) {
    erreurs.push("Matricule attendu au format GL3-001");
  }
  if (!etudiant.nom.trim() || !etudiant.prenom.trim()) {
    erreurs.push("Nom et prénom obligatoires");
  }
  if (!Object.hasOwn(FILIERES, etudiant.filiere)) {
    erreurs.push("Filière inconnue");
  }
  if (
    etudiant.telephone &&
    !/^(\+242)?0[4-6]\d{7}$/.test(etudiant.telephone.replace(/\s/g, ""))
  ) {
    erreurs.push("Téléphone attendu au format 06 123 4567");
  }
  return erreurs;
}

const simplifier = (texte) =>
  texte.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

export function rechercher(etudiants, texte, filiere = "") {
  const recherche = simplifier(texte.trim());
  return etudiants.filter(
    (etudiant) =>
      (!filiere || etudiant.filiere === filiere) &&
      simplifier(
        `${etudiant.matricule} ${etudiant.nom} ${etudiant.prenom}`,
      ).includes(recherche),
  );
}

export const trier = (etudiants) =>
  [...etudiants].sort(
    (a, b) =>
      a.nom.localeCompare(b.nom, "fr") ||
      a.prenom.localeCompare(b.prenom, "fr"),
  );

export function moyenne(notes) {
  const totalCoefficients = notes.reduce(
    (total, note) => total + MATIERES[note.matiere].coef,
    0,
  );
  if (totalCoefficients === 0) return null;

  const totalPondere = notes.reduce(
    (total, note) => total + note.note * MATIERES[note.matiere].coef,
    0,
  );
  return Math.round((totalPondere / totalCoefficients) * 100) / 100;
}

export function statistiques(etudiants, notes) {
  const resultat = {};
  for (const code of Object.keys(FILIERES)) {
    const membres = etudiants.filter((etudiant) => etudiant.filiere === code);
    const moyennes = membres
      .map((etudiant) =>
        moyenne(notes.filter((note) => note.matricule === etudiant.matricule)),
      )
      .filter((valeur) => valeur !== null);
    resultat[code] = {
      effectif: membres.length,
      moyenne: moyennes.length
        ? Math.round(
            (moyennes.reduce((total, valeur) => total + valeur, 0) /
              moyennes.length) *
              100,
          ) / 100
        : null,
    };
  }
  return resultat;
}
