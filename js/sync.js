import { API } from "./config.js";
import * as stockage from "./stockage.js";

const json = (corps) => ({
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify(corps),
});

export async function synchroniser() {
  if (!API) return { envoyees: 0, statut: "aucun serveur configuré" };
  if (!navigator.onLine) return { envoyees: 0, statut: "hors ligne" };

  let envoyees = 0;
  try {
    for (const op of await stockage.operationsEnAttente()) {
      const url = `${API}/${encodeURIComponent(op.matricule)}`;
      let rep;
      if (op.action === "supprimer") {
        rep = await fetch(url, { method: "DELETE" });
      } else {
        const corps = { ...op.etudiant, id: op.matricule };
        rep = await fetch(url, { method: "PUT", ...json(corps) });
        if (rep.status === 404) {
          rep = await fetch(API, { method: "POST", ...json(corps) });
        }
      }
      if (!rep.ok && rep.status !== 404) {
        throw new Error(`HTTP ${rep.status}`);
      }
      await stockage.retirerOperation(op.num);
      envoyees++;
    }

    const liste = await fetch(API);
    if (!liste.ok) throw new Error(`HTTP ${liste.status}`);
    await stockage.remplacerEtudiants(await liste.json());
    return { envoyees, statut: "ok" };
  } catch (err) {
    return { envoyees, statut: `erreur : ${err.message}` };
  }
}
