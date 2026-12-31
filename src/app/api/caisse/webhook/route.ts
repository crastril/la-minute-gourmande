import { recevoirWebhookCaisse } from "@/lib/caisse";

/**
 * Webhook CashMag, clé en paramètre :
 *   https://<site>/api/caisse/webhook?cle=<CAISSE_WEBHOOK_CLE>
 */
async function recevoir(req: Request) {
  return recevoirWebhookCaisse(req, new URL(req.url).searchParams.get("cle"));
}

export const GET = recevoir;
export const POST = recevoir;
