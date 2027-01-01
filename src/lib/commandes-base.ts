import { createClient } from "@supabase/supabase-js";
import type { ChoixMenu } from "@/data/menu";
import { SUPABASE_URL } from "@/lib/supabase";

/**
 * Enregistrement des commandes, côté serveur uniquement : la clé secrète
 * (SUPABASE_SECRET_KEY) contourne les règles d'accès et ne doit jamais
 * atteindre le navigateur.
 *
 * Aucune de ces fonctions ne lève d'erreur : si la base est indisponible, la
 * commande suit son cours et l'e-mail prend le relais.
 */
function base() {
  const cle = process.env.SUPABASE_SECRET_KEY?.trim();
  if (!cle) {
    console.error("[base] SUPABASE_SECRET_KEY absente : commande non enregistrée");
    return null;
  }
  return createClient(SUPABASE_URL, cle, {
    auth: { persistSession: false, autoRefreshToken: false },
    // Un client attend derrière : mieux vaut renoncer que le bloquer.
    global: { fetch: (url, init) => fetch(url, { ...init, signal: AbortSignal.timeout(6000) }) },
  });
}

/** Date du jour en Martinique, au format AAAA-MM-JJ. */
export function jourMartinique(date = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "America/Martinique" }).format(date);
}

/**
 * Jour de retrait d'un créneau « 12h15 » : aujourd'hui s'il est encore à venir,
 * sinon le prochain jour d'ouverture (la boutique est fermée le dimanche).
 */
export function jourRetrait(creneau: string, maintenant = new Date()): string {
  const heure = new Intl.DateTimeFormat("en-GB", {
    timeZone: "America/Martinique",
    hour: "2-digit",
    minute: "2-digit",
  }).format(maintenant);

  // Midi UTC : on ne manipule que la date, sans risque de changement de jour.
  const jour = new Date(`${jourMartinique(maintenant)}T12:00:00Z`);
  if (creneau.replace("h", ":") <= heure) jour.setUTCDate(jour.getUTCDate() + 1);
  if (jour.getUTCDay() === 0) jour.setUTCDate(jour.getUTCDate() + 1);
  return jour.toISOString().slice(0, 10);
}

export type CommandeAEnregistrer = {
  reference: string;
  /** Jour de retrait, AAAA-MM-JJ. */
  jour: string;
  creneau: string;
  reglement: "comptoir" | "en_ligne";
  total: number;
  client: { prenom: string; nom: string; telephone: string; email: string };
  note: string;
  cgv: string;
  /** Présent pour un paiement en ligne : la commande attend alors son paiement. */
  sessionStripe?: string;
  lignes: {
    produitId: string;
    nom: string;
    detail: string | null;
    choix?: ChoixMenu;
    quantite: number;
    prixUnitaire: number;
  }[];
};

export async function enregistrerCommande(c: CommandeAEnregistrer): Promise<boolean> {
  try {
    const { error } = (await base()?.rpc("creer_commande", {
      p_commande: {
        reference: c.reference,
        jour_retrait: c.jour,
        creneau: c.creneau,
        statut: c.sessionStripe ? "en_attente_paiement" : "nouvelle",
        reglement: c.reglement,
        total: c.total,
        client_prenom: c.client.prenom,
        client_nom: c.client.nom,
        client_telephone: c.client.telephone,
        client_email: c.client.email,
        note: c.note,
        cgv_version: c.cgv,
        stripe_session_id: c.sessionStripe ?? null,
      },
      p_lignes: c.lignes.map((l) => ({
        produit_id: l.produitId,
        nom: l.nom,
        detail: l.detail,
        choix: l.choix ?? null,
        quantite: l.quantite,
        prix_unitaire: l.prixUnitaire,
        montant: l.prixUnitaire * l.quantite,
      })),
    })) ?? { error: { message: "base non configurée" } };

    if (error) console.error(`[base] commande ${c.reference} non enregistrée : ${error.message}`);
    return !error;
  } catch (erreur) {
    console.error(`[base] commande ${c.reference} non enregistrée`, erreur);
    return false;
  }
}

/**
 * Passe une commande en attente à « nouvelle ». Renvoie vrai si elle vient
 * d'apparaître dans le tableau, faux si elle y était déjà ou en cas d'échec.
 */
export async function confirmerPaiement(session: string, paiement: string | null): Promise<boolean> {
  try {
    const client = base();
    if (!client) return false;
    const { data, error } = await client.rpc("confirmer_paiement", {
      p_session_id: session,
      p_payment_intent: paiement,
    });
    if (error) console.error(`[base] paiement ${session} non confirmé : ${error.message}`);
    return !error && data !== null;
  } catch (erreur) {
    console.error(`[base] paiement ${session} non confirmé`, erreur);
    return false;
  }
}
