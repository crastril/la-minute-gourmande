import { NextResponse } from "next/server";

/**
 * Réception des webhooks CashMag (phase de test) : écrit dans les logs ce que
 * la caisse envoie, pour connaître le format des événements avant de s'en servir.
 *
 * Le formulaire CashMag ne prévoit qu'une URL, sans secret de signature :
 * la clé portée par l'URL (`?cle=…` ou `/webhook/<clé>`) écarte les appels
 * qui ne viennent pas de la caisse. CashMag appelle l'URL en GET.
 */
export async function recevoirWebhookCaisse(req: Request, cleRecue: string | null) {
  const cle = process.env.CAISSE_WEBHOOK_CLE?.trim();
  if (!cle) {
    console.error("[caisse] CAISSE_WEBHOOK_CLE absente");
    return NextResponse.json({ erreur: "Webhook non configuré." }, { status: 503 });
  }

  const url = new URL(req.url);
  const masquer = (texte: string) => texte.split(cle).join("<CLE>");

  if (cleRecue !== cle) {
    // Diagnostic : forme de l'URL reçue, la clé attendue n'apparaissant jamais en clair.
    console.warn(
      "[caisse] clé refusée",
      JSON.stringify({
        methode: req.method,
        chemin: masquer(url.pathname),
        recherche: masquer(url.search),
        cleRecue: { longueur: cleRecue?.length ?? null },
        cleAttendue: { longueur: cle.length },
      }),
    );
    return NextResponse.json({ erreur: "Clé invalide." }, { status: 401 });
  }

  url.searchParams.delete("cle");
  const parametres = Object.fromEntries(url.searchParams);
  const corps = req.method === "GET" ? "" : await req.text();
  const entetes = Object.fromEntries(
    [...req.headers].filter(([nom]) => !/^(cookie|authorization|forwarded|x-vercel-)/i.test(nom)),
  );

  console.info(
    "[caisse] événement reçu",
    JSON.stringify({ methode: req.method, parametres, entetes, corps }),
  );
  return NextResponse.json({ recu: true });
}
