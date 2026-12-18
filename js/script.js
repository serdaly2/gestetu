const taux = 655.957;
let total = 0;
const carre = (x) => x * x;
const msg = `Total : ${total} FCFA`;

const produit = { nom: "Article", prix: 1500 };
const { nom, prix } = produit;
const copie = { ...produit, prix: 500 };
const produits = [produit, copie];
const chers = produits
  .filter((p) => p.prix > 1000)
  .map((p) => p.nom);
const somme = produits.reduce((s, p) => s + p.prix, 0);

const client = { adresse: { ville: "Dakar" } };
const ville = client?.adresse?.ville ?? "inconnue";

console.log({ taux, carre: carre(4), msg, nom, prix, copie, chers, somme, ville });