import {
  FILIERES,
  MATIERES,
  valider,
  rechercher,
  trier,
  moyenne,
  statistiques,
} from "./etudiants.js";
import * as stockage from "./stockage.js";
import { synchroniser } from "./sync.js";
import { reduirePhoto, partager, notifier, vibrer } from "./natif.js";
import { demarrerRouteur } from "./routeur.js";

const $ = (selecteur) => document.querySelector(selecteur);
const nombre = new Intl.NumberFormat("fr-FR", {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});
const heure = new Intl.DateTimeFormat("fr-FR", {
  hour: "2-digit",
  minute: "2-digit",
});

let etudiants = [];
let ficheCourante = null;
let urlPhoto = null;
let synchroEnCours = null;

function remplirFilieres(select) {
  for (const [code, libelle] of Object.entries(FILIERES)) {
    select.add(new Option(libelle, code));
  }
}

function creerCarte(etudiant) {
  const li = document.createElement("li");
  li.className = "carte";
  li.dataset.matricule = etudiant.matricule;

  const nom = document.createElement("strong");
  nom.textContent = `${etudiant.nom} ${etudiant.prenom}`;

  const infos = document.createElement("small");
  infos.textContent = `${etudiant.matricule} · ${FILIERES[etudiant.filiere]}`;

  const supprimer = document.createElement("button");
  supprimer.className = "supprimer";
  supprimer.type = "button";
  supprimer.textContent = "Supprimer";
  supprimer.setAttribute(
    "aria-label",
    `Supprimer ${etudiant.nom} ${etudiant.prenom}`,
  );

  li.append(nom, infos, supprimer);
  return li;
}

function afficher() {
  const visibles = trier(
    rechercher(etudiants, $("#recherche").value, $("#filtre-filiere").value),
  );
  $("#liste").replaceChildren(...visibles.map(creerCarte));
  const filtreActif =
    $("#recherche").value.trim() || $("#filtre-filiere").value;
  $("#compteur").textContent = filtreActif
    ? `${visibles.length} sur ${etudiants.length} étudiants`
    : `${etudiants.length} étudiant(s)`;
}

async function afficherStats() {
  const notes = await stockage.toutesLesNotes();
  const s = statistiques(etudiants, notes);
  $("#stats").replaceChildren(
    ...Object.entries(s).map(([code, valeur]) => {
      const li = document.createElement("li");
      li.className = "carte";
      const moyenneTexte =
        valeur.moyenne === null
          ? "moyenne non disponible"
          : `moyenne ${nombre.format(valeur.moyenne)} / 20`;
      li.textContent = `${FILIERES[code]} : ${valeur.effectif} étudiant(s) · ${moyenneTexte}`;
      return li;
    }),
  );
}

async function recharger() {
  etudiants = await stockage.tous();
  afficher();
  if (location.hash === "#/stats") await afficherStats();
}

async function afficherPhoto(matricule) {
  const blob = await stockage.photoDe(matricule);
  if (urlPhoto) URL.revokeObjectURL(urlPhoto);
  urlPhoto = blob ? URL.createObjectURL(blob) : null;
  $("#fiche-photo").hidden = !blob;
  if (blob) {
    $("#fiche-photo").src = urlPhoto;
    $("#fiche-photo").alt = `Photo de ${ficheCourante.prenom}`;
  }
}

async function ouvrirFiche(matricule) {
  const etudiant = etudiants.find((item) => item.matricule === matricule);
  if (!etudiant) return;

  ficheCourante = etudiant;
  $("#fiche-titre").textContent = `${etudiant.nom} ${etudiant.prenom}`;
  $("#fiche-infos").textContent = [
    etudiant.matricule,
    FILIERES[etudiant.filiere],
    etudiant.telephone || "sans téléphone",
  ].join(" · ");

  const notes = await stockage.notesDe(matricule);
  $("#fiche-notes").replaceChildren(
    ...notes.map((note) => {
      const ligne = document.createElement("tr");
      for (const valeur of [
        MATIERES[note.matiere].libelle,
        MATIERES[note.matiere].coef,
        note.note,
      ]) {
        ligne.insertCell().textContent = String(valeur);
      }
      return ligne;
    }),
  );

  const resultat = moyenne(notes);
  $("#fiche-moyenne").textContent =
    resultat === null ? "–" : `${nombre.format(resultat)} / 20`;
  await afficherPhoto(matricule);
  if (!$("#fiche").open) $("#fiche").showModal();
}

$("#formulaire").addEventListener("submit", async (event) => {
  event.preventDefault();
  const formulaire = event.currentTarget;
  const etudiant = Object.fromEntries(new FormData(formulaire));
  etudiant.matricule = etudiant.matricule.trim().toUpperCase();
  etudiant.nom = etudiant.nom.trim().toUpperCase();
  etudiant.prenom = etudiant.prenom.trim();
  etudiant.telephone = etudiant.telephone.trim();

  const erreurs = valider(etudiant);
  if (etudiants.some((item) => item.matricule === etudiant.matricule)) {
    erreurs.push("Ce matricule existe déjà");
  }
  $("#erreur").textContent = erreurs.join(" · ");
  if (erreurs.length) return;

  try {
    await stockage.enregistrer(etudiant);
    formulaire.reset();
    await recharger();
    $("#message").textContent =
      `${etudiant.nom} ${etudiant.prenom} a été ajouté(e).`;
    location.hash = "#/liste";
    lancerSynchro();
  } catch (error) {
    console.error("Impossible d’enregistrer l’étudiant", error);
    $("#erreur").textContent = "Impossible d’enregistrer l’étudiant.";
  }
});

$("#liste").addEventListener("click", async (event) => {
  if (!(event.target instanceof Element)) return;
  const carte = event.target.closest("li.carte");
  if (!carte) return;

  if (event.target.closest("button.supprimer")) {
    if (!confirm(`Supprimer l’étudiant ${carte.dataset.matricule} ?`)) return;
    try {
      await stockage.supprimer(carte.dataset.matricule);
      await recharger();
      lancerSynchro();
    } catch (error) {
      console.error("Impossible de supprimer l’étudiant", error);
    }
    return;
  }

  await ouvrirFiche(carte.dataset.matricule);
});

$("#recherche").addEventListener("input", afficher);
$("#filtre-filiere").addEventListener("change", afficher);
remplirFilieres($("#filtre-filiere"));
remplirFilieres($("#formulaire select[name=filiere]"));

for (const [code, matiere] of Object.entries(MATIERES)) {
  $("#form-note select").add(new Option(matiere.libelle, code));
}

$("#form-note").addEventListener("submit", async (event) => {
  event.preventDefault();
  if (!ficheCourante) return;

  const formulaire = event.currentTarget;
  const donnees = Object.fromEntries(new FormData(formulaire));
  const note = Number(donnees.note);
  if (!Number.isFinite(note) || note < 0 || note > 20) return;

  await stockage.enregistrerNote({
    matricule: ficheCourante.matricule,
    matiere: donnees.matiere,
    note,
  });
  formulaire.reset();
  await ouvrirFiche(ficheCourante.matricule);
});

$("#fermer-fiche").addEventListener("click", () => $("#fiche").close());

$("#exporter").addEventListener("click", async () => {
  try {
    const sauvegarde = JSON.stringify(await stockage.exporter(), null, 2);
    const url = URL.createObjectURL(
      new Blob([sauvegarde], { type: "application/json" }),
    );
    const lien = document.createElement("a");
    lien.href = url;
    lien.download = "gestetu-sauvegarde.json";
    lien.click();
    URL.revokeObjectURL(url);
  } catch (error) {
    console.error("Impossible d’exporter les données", error);
  }
});

$("#importer").addEventListener("change", async (event) => {
  const input = event.currentTarget;
  const fichier = input.files[0];
  if (!fichier) return;
  try {
    await stockage.importerTout(JSON.parse(await fichier.text()));
    await recharger();
  } catch (error) {
    console.error("Impossible d’importer cette sauvegarde", error);
    $("#erreur").textContent = "Fichier de sauvegarde invalide.";
  } finally {
    input.value = "";
  }
});

$("#photo").addEventListener("change", async (event) => {
  const fichier = event.target.files[0];
  if (!fichier || !ficheCourante) return;
  try {
    const blob = await reduirePhoto(fichier);
    await stockage.enregistrerPhoto(ficheCourante.matricule, blob);
    vibrer();
    await afficherPhoto(ficheCourante.matricule);
  } catch (error) {
    console.error("Impossible d’enregistrer la photo", error);
  }
});

$("#partager").addEventListener("click", async () => {
  if (!ficheCourante) return;
  const texte =
    `${ficheCourante.nom} ${ficheCourante.prenom} (${ficheCourante.matricule})` +
    ` – ${FILIERES[ficheCourante.filiere]} – moyenne ${$("#fiche-moyenne").textContent}`;
  try {
    $("#message").textContent = `Fiche ${await partager(texte)}`;
  } catch {
    $("#message").textContent = "Partage annulé.";
  }
});

async function lancerSynchro() {
  if (synchroEnCours) return synchroEnCours;
  synchroEnCours = (async () => {
    const resultat = await synchroniser();
    if (resultat.statut === "ok") {
      await recharger();
      if (resultat.envoyees > 0) {
        await notifier(
          `${resultat.envoyees} modification(s) envoyée(s) au serveur`,
        );
      }
      $("#message").textContent =
        `Synchronisé à ${heure.format(new Date())} (${resultat.envoyees} envoi(s))`;
    } else {
      $("#message").textContent = resultat.statut;
    }
    return resultat;
  })();
  try {
    return await synchroEnCours;
  } finally {
    synchroEnCours = null;
  }
}

function majReseau() {
  $("#reseau").textContent = navigator.onLine ? "En ligne" : "Hors ligne";
  $("#reseau").classList.toggle("ko", !navigator.onLine);
}

window.addEventListener("online", () => {
  majReseau();
  lancerSynchro();
});
window.addEventListener("offline", majReseau);

$("#activer-notif").hidden =
  !("Notification" in window) || Notification.permission !== "default";
$("#activer-notif").addEventListener("click", async () => {
  const permission = await Notification.requestPermission();
  $("#activer-notif").hidden = permission !== "default";
});

demarrerRouteur((vue) => {
  if (vue === "stats") afficherStats();
});

let invitation = null;
window.addEventListener("beforeinstallprompt", (event) => {
  event.preventDefault();
  invitation = event;
  $("#installer").hidden = false;
});

$("#installer").addEventListener("click", async () => {
  if (!invitation) return;
  await invitation.prompt();
  await invitation.userChoice;
  invitation = null;
  $("#installer").hidden = true;
});

window.addEventListener("appinstalled", () => {
  invitation = null;
  $("#installer").hidden = true;
});

document.body.classList.toggle(
  "installee",
  window.matchMedia("(display-mode: standalone)").matches,
);

if ("serviceWorker" in navigator) {
  navigator.serviceWorker
    .register("./sw.js")
    .then((registration) => {
      const proposer = (worker) => {
        $("#maj").hidden = false;
        $("#majbutton").onclick = () => worker.postMessage("activer");
      };
      if (registration.waiting && navigator.serviceWorker.controller) {
        proposer(registration.waiting);
      }
      registration.addEventListener("updatefound", () => {
        const nouveau = registration.installing;
        if (!nouveau) return;
        nouveau.addEventListener("statechange", () => {
          if (
            nouveau.state === "installed" &&
            navigator.serviceWorker.controller
          ) {
            proposer(nouveau);
          }
        });
      });
    })
    .catch((error) =>
      console.error("Échec de l’enregistrement du service worker", error),
    );

  let dejaRecharge = false;
  navigator.serviceWorker.addEventListener("controllerchange", () => {
    if (!dejaRecharge) {
      dejaRecharge = true;
      location.reload();
    }
  });
}

try {
  await stockage.initialiser();
  await recharger();
  majReseau();
  lancerSynchro();
} catch (error) {
  console.error("Impossible d’initialiser l’application", error);
  $("#erreur").textContent = "Impossible de charger les données.";
}
