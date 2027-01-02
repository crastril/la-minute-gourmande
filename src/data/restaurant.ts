/**
 * Informations de l'établissement.
 *
 * Coordonnées reprises de l'enseigne extérieure et de l'affiche d'ouverture
 * fournies par le client (dossier `identité/`).
 */
export const RESTAURANT = {
  nom: "Minute Gourmande",
  /** Mention du logo (French West Indies). */
  suffixe: "FWI",
  baseline: "Fait maison avec passion.",
  activites: ["Sandwicherie", "Pâtisserie", "Restauration rapide"],
  ville: "Le François",
  region: "Martinique",
  adresse: "16 rue Frantz Fanon",
  codePostal: "97240",
  telephone: "0696 10 19 47",
  telephoneLien: "+596696101947",
  email: "minutegourmande.fwi@gmail.com",
  instagram: "https://instagram.com/minutegourmande.fwi",
  instagramPseudo: "minutegourmande.fwi",
  /** Domaine réservé sur Vercel. */
  url: "https://minutegourmande.app",
  /** Grande ouverture annoncée sur l'affiche. */
  ouverture: "2026-09-03",
  /** Temps de préparation annoncé pour une commande de restauration. */
  delaiRetrait: 15,
} as const;

/** Date d'ouverture lisible, calculée dans le fuseau de la Martinique. */
export const DATE_OUVERTURE = new Intl.DateTimeFormat("fr-FR", {
  dateStyle: "long",
  timeZone: "America/Martinique",
}).format(new Date(`${RESTAURANT.ouverture}T12:00:00-04:00`));

/**
 * Société exploitante, d'après le Kbis du 26 août 2026 (SIRET et TVA communiqués
 * par le client). La dénomination y est bien écrite « GOUMANDE », sans R : elle
 * doit rester identique au Kbis tant que celui-ci n'est pas rectifié.
 */
export const SOCIETE = {
  denomination: "MINUTE GOUMANDE FWI",
  forme: "SAS",
  capital: "1 000 €",
  rcs: "Fort-de-France",
  siren: "109 063 008",
  siret: "109 063 008 00014",
  tva: "FR82 109 063 008",
  presidence: "Catherine Hamilton",
} as const;

/** Dénomination, forme, capital et immatriculation, pour les mentions légales et les CGV. */
export const IDENTITE_SOCIETE = `${SOCIETE.denomination}, ${SOCIETE.forme} au capital de ${SOCIETE.capital}, immatriculée au RCS de ${SOCIETE.rcs} sous le numéro ${SOCIETE.siren}. SIRET : ${SOCIETE.siret}. TVA intracommunautaire : ${SOCIETE.tva}.`;

/** Horaires communiqués par la boutique le 1er janvier 2027. */
export const HORAIRES = [
  { jour: "Lundi", service: "06h00 — 17h00" },
  { jour: "Mardi", service: "06h00 — 17h00" },
  { jour: "Mercredi", service: "06h00 — 14h00" },
  { jour: "Jeudi", service: "06h00 — 17h00" },
  { jour: "Vendredi", service: "06h00 — 17h00" },
  { jour: "Samedi", service: "Fermé", ferme: true },
  { jour: "Dimanche", service: "Fermé", ferme: true },
] as const;

export const NOTE_HORAIRES = "Fermé pendant les vacances scolaires de Martinique.";

/**
 * Fermetures exceptionnelles, premier et dernier jour fermés inclus : aucune
 * commande n'est proposée ces jours-là. Vacances de l'académie de Martinique ;
 * elles commencent après la classe, donc le lendemain du jour officiel.
 * ⚠️ À compléter chaque année avec le nouveau calendrier. La rentrée de
 * septembre 2027 n'est pas encore publiée : date de fin d'été à confirmer.
 */
export const FERMETURES = [
  { motif: "les vacances de Noël", du: "2026-12-20", au: "2027-01-03" },
  { motif: "les vacances de Carnaval", du: "2027-02-07", au: "2027-02-21" },
  { motif: "les fêtes pascales", du: "2027-03-25", au: "2027-03-31" },
  { motif: "les vacances de Pâques", du: "2027-04-21", au: "2027-05-02" },
  { motif: "le pont de l'Ascension", du: "2027-05-06", au: "2027-05-09" },
  { motif: "le lundi de Pentecôte", du: "2027-05-17", au: "2027-05-17" },
  { motif: "les vacances d'été", du: "2027-07-04", au: "2027-08-31" },
] as const;

/**
 * Créneaux de retrait proposés pour les commandes de restauration.
 * Le service du midi uniquement : c'est le seul moment où la cuisine tourne.
 */
export const CRENEAUX = [
  "11h30",
  "11h45",
  "12h00",
  "12h15",
  "12h30",
  "12h45",
  "13h00",
  "13h15",
  "13h30",
] as const;
