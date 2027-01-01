import { FERMETURES, HORAIRES, RESTAURANT } from "@/data/restaurant";

/**
 * Jour de retrait d'une commande. Partagé par le panier et le serveur, pour que
 * le client voie exactement la date qui sera enregistrée.
 */

/** Date du jour en Martinique, au format AAAA-MM-JJ. */
export function jourMartinique(date = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "America/Martinique" }).format(date);
}

/** Jour de fermeture, hebdomadaire ou exceptionnelle. `jour` est calé à midi UTC. */
function estFerme(jour: Date): boolean {
  // HORAIRES commence le lundi, getUTCDay() le dimanche.
  const horaire = HORAIRES[(jour.getUTCDay() + 6) % 7];
  if ("ferme" in horaire && horaire.ferme) return true;
  const date = jour.toISOString().slice(0, 10);
  return FERMETURES.some((f) => f.du <= date && date <= f.au);
}

/** Fermeture exceptionnelle qui explique l'attente entre aujourd'hui et `jour`. */
export function fermetureAvant(jour: string, maintenant = new Date()) {
  const aujourdhui = jourMartinique(maintenant);
  return FERMETURES.find((f) => f.au >= aujourdhui && f.du < jour);
}

/**
 * Jour de retrait d'un créneau « 12h15 » : aujourd'hui s'il laisse le temps de
 * préparer la commande, sinon le prochain jour d'ouverture.
 */
export function jourRetrait(creneau: string, maintenant = new Date()): string {
  const pret = new Date(maintenant.getTime() + RESTAURANT.delaiRetrait * 60_000);
  const heure = new Intl.DateTimeFormat("en-GB", {
    timeZone: "America/Martinique",
    hour: "2-digit",
    minute: "2-digit",
  }).format(pret);

  // Midi UTC : on ne manipule que la date, sans risque de changement de jour.
  const jour = new Date(`${jourMartinique(pret)}T12:00:00Z`);
  if (creneau.replace("h", ":") < heure) jour.setUTCDate(jour.getUTCDate() + 1);
  while (estFerme(jour)) jour.setUTCDate(jour.getUTCDate() + 1);
  return jour.toISOString().slice(0, 10);
}

/** « vendredi 1 janvier », ou une chaîne vide si la date est absente ou invalide. */
export function jourLisible(jour?: string | null): string {
  if (!jour || !/^\d{4}-\d{2}-\d{2}$/.test(jour)) return "";
  const date = new Date(`${jour}T12:00:00Z`);
  if (Number.isNaN(date.getTime())) return "";
  return new Intl.DateTimeFormat("fr-FR", {
    weekday: "long",
    day: "numeric",
    month: "long",
    timeZone: "UTC",
  }).format(date);
}
