const VERSION = "v6";
const CACHE = `gestetu-${VERSION}`;
const COQUILLE = [
  "./",
  "index.html",
  "css/style.css",
  "js/app.js",
  "js/etudiants.js",
  "js/stockage.js",
  "donnees.json",
  "manifest.json",
  "hors-ligne.html",
  "icons/icon-192.png.png",
  "icons/icon-512.png.png",
  "icons/icon-maskable-512.png.png",
  "js/db.js",
  "js/config.js",
  "js/sync.js",
  "js/natif.js",
  "js/routeur.js",
];

self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(CACHE).then((cache) => cache.addAll(COQUILLE)));
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((cles) =>
        Promise.all(
          cles
            .filter((cle) => cle.startsWith("gestetu-") && cle !== CACHE)
            .map((cle) => caches.delete(cle)),
        ),
      )
      .then(() => self.clients.claim()),
  );
});

self.addEventListener("fetch", (event) => {
  const requete = event.request;
  if (
    requete.method !== "GET" ||
    new URL(requete.url).origin !== self.location.origin
  ) {
    return;
  }

  if (requete.mode === "navigate") {
    event.respondWith(reseauDabord(requete));
  } else if (requete.destination === "image") {
    event.respondWith(perimeRevalide(requete));
  } else {
    event.respondWith(cacheDabord(requete));
  }
});

async function mettreEnCache(requete, reponse) {
  if (reponse.ok) {
    const cache = await caches.open(CACHE);
    await cache.put(requete, reponse.clone());
  }
  return reponse;
}

async function cacheDabord(requete) {
  const enCache = await caches.match(requete);
  if (enCache) return enCache;
  return mettreEnCache(requete, await fetch(requete));
}

async function reseauDabord(requete) {
  let reponse;
  try {
    reponse = await fetch(requete);
  } catch (erreur) {
    const secours =
      (await caches.match(requete, { ignoreSearch: true })) ??
      (await caches.match("hors-ligne.html"));
    if (secours) return secours;
    throw erreur;
  }
  return mettreEnCache(requete, reponse);
}

async function perimeRevalide(requete) {
  const enCache = await caches.match(requete);
  const miseAJour = fetch(requete)
    .then((reponse) => mettreEnCache(requete, reponse))
    .catch((erreur) => {
      if (enCache) return enCache;
      throw erreur;
    });
  return enCache ?? miseAJour;
}

self.addEventListener("message", (event) => {
  if (event.data === "activer") self.skipWaiting();
});
