import { RESTAURANT } from "@/data/restaurant";

/**
 * Jour de retrait d'une commande. Partagé par le panier et le serveur, pour que
 * le client voie exactement la date qui sera enregistrée.
 */

/** Date du jour en Martinique, au format AAAA-MM-JJ. */
export function jourMartinique(date = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "America/Martinique" }).format(date);
}

/**
 * Jour de retrait d'un créneau « 12h15 » : aujourd'hui s'il laisse le temps de
 * préparer la commande, sinon le prochain jour d'ouverture (la boutique est
 * fermée le dimanche).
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
  if (jour.getUTCDay() === 0) jour.setUTCDate(jour.getUTCDate() + 1);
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
