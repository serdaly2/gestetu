const VUES = ["liste", "ajout", "stats"];

export function demarrerRouteur(quandLaVueChange) {
  const appliquer = () => {
    const demandee = location.hash.replace("#/", "");
    const vue = VUES.includes(demandee) ? demandee : "liste";
    if (!location.hash) history.replaceState(null, "", "#/liste");

    for (const v of VUES) {
      document.querySelector(`#vue-${v}`).hidden = v !== vue;
    }
    for (const lien of document.querySelectorAll(".onglets a")) {
      lien.setAttribute(
        "aria-current",
        lien.hash === `#/${vue}` ? "page" : "false",
      );
    }
    document.querySelector(`#vue-${vue} h2`).focus();
    quandLaVueChange(vue);
  };

  window.addEventListener("hashchange", appliquer);
  appliquer();
}
