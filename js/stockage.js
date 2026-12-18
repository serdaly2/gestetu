// stockage.js - IndexedDB : students, notes, synchronization, photos
import {
  ouvrirBase,
  req,
  fin,
  lire,
  lireTout,
  ecrire,
  effacer,
  compter,
  parIndex,
  importer,
} from "./db.js";

let db;

export async function initialiser() {
  db = await ouvrirBase("gestetu", 4, (base, ancienne, tx) => {
    if (ancienne < 1) {
      const etudiants = base.createObjectStore("etudiants", { keyPath: "matricule" });
      etudiants.createIndex("par_filiere", "filiere");
      etudiants.createIndex("par_nom", "nom");
    }
    if (ancienne < 2) {
      const notes = base.createObjectStore("notes", {
        keyPath: ["matricule", "matiere"],
      });
      notes.createIndex("par_etudiant", "matricule");
    }
    if (ancienne < 3) {
      const file = base.createObjectStore("file_attente", {
        keyPath: "num",
        autoIncrement: true,
      });
      if (ancienne >= 1) {
        tx.objectStore("etudiants").getAll().onsuccess = (event) => {
          for (const etudiant of event.target.result) {
            file.add({
              action: "enregistrer",
              matricule: etudiant.matricule,
              etudiant,
            });
          }
        };
      }
    }
    if (ancienne < 4) base.createObjectStore("photos");
  });

  if ((await compter(db, "etudiants")) === 0) {
    const anciens = JSON.parse(localStorage.getItem("gestetu-etudiants") ?? "null");
    const depart = anciens ?? (await (await fetch("donnees.json")).json());
    await importer(db, "etudiants", depart);
    localStorage.removeItem("gestetu-etudiants");
  }
}

export const tous = () => lireTout(db, "etudiants");

export async function enregistrer(etudiant) {
  const tx = db.transaction(["etudiants", "file_attente"], "readwrite");
  tx.objectStore("etudiants").put(etudiant);
  tx.objectStore("file_attente").add({
    action: "enregistrer",
    matricule: etudiant.matricule,
    etudiant,
  });
  await fin(tx);
}

export const operationsEnAttente = () => lireTout(db, "file_attente");
export const retirerOperation = (num) => effacer(db, "file_attente", num);

export async function remplacerEtudiants(liste) {
  const tx = db.transaction("etudiants", "readwrite");
  const store = tx.objectStore("etudiants");
  store.clear();
  for (const etudiant of liste) store.put(etudiant);
  await fin(tx);
}

export const notesDe = (matricule) =>
  parIndex(db, "notes", "par_etudiant", matricule);
export const toutesLesNotes = () => lireTout(db, "notes");
export const enregistrerNote = (note) => ecrire(db, "notes", note);

export async function supprimer(matricule) {
  const tx = db.transaction(
    ["etudiants", "notes", "file_attente", "photos"],
    "readwrite",
  );
  tx.objectStore("etudiants").delete(matricule);
  tx.objectStore("file_attente").add({ action: "supprimer", matricule });
  tx.objectStore("photos").delete(matricule);

  const notes = tx.objectStore("notes");
  for (const cle of await req(
    notes.index("par_etudiant").getAllKeys(matricule),
  )) {
    notes.delete(cle);
  }
  await fin(tx);
}

export async function exporter() {
  return {
    version: 1,
    etudiants: await tous(),
    notes: await toutesLesNotes(),
  };
}

export async function importerTout(sauvegarde) {
  if (
    !sauvegarde ||
    !Array.isArray(sauvegarde.etudiants) ||
    !Array.isArray(sauvegarde.notes)
  ) {
    throw new Error("Format de sauvegarde invalide");
  }
  await importer(db, "etudiants", sauvegarde.etudiants);
  await importer(db, "notes", sauvegarde.notes);
}

export const photoDe = (matricule) => lire(db, "photos", matricule);
export const enregistrerPhoto = (matricule, blob) =>
  ecrire(db, "photos", blob, matricule);
