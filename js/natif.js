export async function reduirePhoto(fichier, largeurMax = 400) {
  const image = await createImageBitmap(fichier);
  const echelle = Math.min(1, largeurMax / image.width);
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(image.width * echelle);
  canvas.height = Math.round(image.height * echelle);
  canvas.getContext("2d").drawImage(image, 0, 0, canvas.width, canvas.height);
  return new Promise((resolve, reject) =>
    canvas.toBlob(
      (blob) => (blob ? resolve(blob) : reject(new Error("Photo impossible"))),
      "image/jpeg",
      0.8,
    ),
  );
}
export async function partager(texte) {
  if ("share" in navigator) {
    await navigator.share({ title: "GestÉtu", text: texte });
    return "partagée";
  }
  if ("clipboard" in navigator) {
    await navigator.clipboard.writeText(texte);
    return "copiée dans le presse-papiers";
  }
  throw new Error("Partage indisponible");
}

export async function notifier(message) {
  if (!("Notification" in window) || Notification.permission !== "granted")
    return false;
  const reg = await navigator.serviceWorker?.getRegistration?.();
  if (reg) {
    await reg.showNotification("GestÉtu", {
      body: message,
      icon: "icons/icon-192.png.png",
    });
  } else {
    new Notification("GestÉtu", { body: message });
  }
  return true;
}

export const vibrer = (ms = 80) => navigator.vibrate?.(ms);
