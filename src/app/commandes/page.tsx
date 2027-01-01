import type { Metadata } from "next";
import { TableauCommandes } from "@/components/tableau-commandes";
import { SUPABASE_CLE_PUBLIABLE, SUPABASE_URL } from "@/lib/supabase";

export const metadata: Metadata = {
  title: "Commandes",
  robots: { index: false, follow: false },
};

/** Page de la boutique. Sans connexion, la base ne renvoie aucune commande. */
export default function Commandes() {
  return <TableauCommandes url={SUPABASE_URL} cle={SUPABASE_CLE_PUBLIABLE} />;
}
