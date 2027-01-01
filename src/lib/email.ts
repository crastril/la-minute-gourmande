import { RESTAURANT } from "@/data/restaurant";

/**
 * - `envoye` : Resend a accepté l'e-mail ;
 * - `journal` : aucune clé Resend configurée, le contenu est écrit dans les logs
 *   (développement) ;
 * - `echec` : une clé existe mais l'envoi a échoué : l'appelant doit le signaler,
 *   car la boutique ne recevra pas l'information.
 */
export type ResultatEmail = "envoye" | "journal" | "echec";

/**
 * Envoie un e-mail via Resend, au client si `destinataire` est donné, sinon à la
 * boutique (COMMANDES_EMAIL, puis CONTACT_EMAIL, puis l'e-mail de la boutique).
 *
 * ⚠️ L'expéditeur par défaut exige que minutegourmande.app soit vérifié chez
 * Resend. En production, une clé absente est un échec, pas un simple journal.
 */
export async function envoyerEmail({
  sujet,
  texte,
  html,
  repondreA,
  destinataire: client,
}: {
  sujet: string;
  texte: string;
  html?: string;
  repondreA?: string;
  destinataire?: string;
}): Promise<ResultatEmail> {
  const cle = process.env.RESEND_API_KEY?.trim();

  if (!cle) {
    console.info(`[e-mail non envoyé : RESEND_API_KEY absente] ${sujet}\n${texte}`);
    return process.env.NODE_ENV === "production" ? "echec" : "journal";
  }

  const destinataire =
    client || process.env.COMMANDES_EMAIL?.trim() || process.env.CONTACT_EMAIL?.trim() || RESTAURANT.email;

  try {
    const reponse = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${cle}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: process.env.CONTACT_FROM?.trim() || `${RESTAURANT.nom} <commandes@minutegourmande.app>`,
        to: [destinataire],
        subject: sujet,
        text: texte,
        ...(html ? { html } : {}),
        ...(repondreA ? { reply_to: repondreA } : {}),
      }),
    });

    if (!reponse.ok) {
      console.error(`[e-mail] Resend a répondu ${reponse.status} : ${await reponse.text()}`);
      return "echec";
    }
    return "envoye";
  } catch (erreur) {
    console.error("[e-mail] envoi impossible", erreur);
    return "echec";
  }
}
