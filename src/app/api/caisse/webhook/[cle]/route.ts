import { recevoirWebhookCaisse } from "@/lib/caisse";

/**
 * Webhook CashMag, clé dans le chemin (si CashMag réécrit les paramètres de l'URL) :
 *   https://<site>/api/caisse/webhook/<CAISSE_WEBHOOK_CLE>
 */
async function recevoir(req: Request, { params }: { params: Promise<{ cle: string }> }) {
  return recevoirWebhookCaisse(req, (await params).cle);
}

export const GET = recevoir;
export const POST = recevoir;
