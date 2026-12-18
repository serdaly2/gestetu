import { test } from "node:test";
import assert from "node:assert/strict";
import {
  valider,
  rechercher,
  trier,
  moyenne,
  statistiques,
} from "../js/etudiants.js";

const etudiant = (matricule, nom, prenom, filiere, telephone = "") => ({
  matricule,
  nom,
  prenom,
  filiere,
  telephone,
});

const liste = [
  etudiant("GL3-001", "MOUKOKO", "Grâce", "GL"),
  etudiant("IG3-001", "OKEMBA", "Exaucé", "IG"),
];

test("valider : étudiant correct", () => {
  assert.deepEqual(
    valider(etudiant("GL3-001", "A", "B", "GL", "06 512 3456")),
    [],
  );
});

test("valider : matricule et téléphone incorrects", () => {
  assert.equal(
    valider(etudiant("gl3001", "A", "B", "GL", "07 123 4567")).length,
    2,
  );
});

test("rechercher : sans accents et par filière", () => {
  assert.equal(rechercher(liste, "exauce")[0].nom, "OKEMBA");
  assert.equal(rechercher(liste, "", "GL").length, 1);
});

test("trier : ordre alphabétique", () => {
  assert.equal(trier([...liste].reverse())[0].nom, "MOUKOKO");
});

test("moyenne pondérée", () => {
  const notes = [
    ["PWA", 15],
    ["BDD", 12],
    ["ALG", 11],
    ["ANG", 14],
  ].map(([matiere, note]) => ({ matiere, note }));
  assert.equal(moyenne(notes), 13.08);
  assert.equal(moyenne([]), null);
});

test("statistiques par filière", () => {
  const s = statistiques(liste, [
    { matricule: "GL3-001", matiere: "PWA", note: 12 },
  ]);
  assert.deepEqual(s.GL, { effectif: 1, moyenne: 12 });
  assert.deepEqual(s.RT, { effectif: 0, moyenne: null });
});
