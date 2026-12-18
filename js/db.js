export const req = (request) =>
  new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () =>
      reject(request.error ?? new Error("IndexedDB request failed"));
  });

export const fin = (transaction) =>
  new Promise((resolve, reject) => {
    transaction.oncomplete = () => resolve();
    transaction.onerror = () =>
      reject(transaction.error ?? new Error("IndexedDB transaction failed"));
    transaction.onabort = () =>
      reject(transaction.error ?? new Error("IndexedDB transaction aborted"));
  });

export const ouvrirBase = (nom, version, migration) =>
  new Promise((resolve, reject) => {
    const request = indexedDB.open(nom, version);
    let migrationError;

    request.onupgradeneeded = (event) => {
      try {
        migration(request.result, event.oldVersion, request.transaction);
      } catch (error) {
        migrationError = error;
        request.transaction.abort();
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () =>
      reject(migrationError ?? request.error ?? new Error("Could not open IndexedDB"));
  });

const magasin = (db, nom, mode = "readonly") =>
  db.transaction(nom, mode).objectStore(nom);

export const lire = (db, nom, cle) => req(magasin(db, nom).get(cle));
export const lireTout = (db, nom) => req(magasin(db, nom).getAll());
export async function ecrire(db, nom, objet, cle) {
  const transaction = db.transaction(nom, "readwrite");
  const demande = transaction.objectStore(nom).put(objet, cle);
  const [resultat] = await Promise.all([req(demande), fin(transaction)]);
  return resultat;
}

export async function effacer(db, nom, cle) {
  const transaction = db.transaction(nom, "readwrite");
  const demande = transaction.objectStore(nom).delete(cle);
  const [resultat] = await Promise.all([req(demande), fin(transaction)]);
  return resultat;
}
export const compter = (db, nom) => req(magasin(db, nom).count());
export const parIndex = (db, nom, index, valeur) =>
  req(magasin(db, nom).index(index).getAll(valeur));

export async function importer(db, nom, objets) {
  const transaction = db.transaction(nom, "readwrite");
  const magasinObjets = transaction.objectStore(nom);
  for (const objet of objets) magasinObjets.put(objet);
  await fin(transaction);
}
