import type { Metadata } from "next";
import Link from "next/link";
import { AddToCart } from "@/components/add-to-cart";
import { PLAT_TEST } from "@/data/menu";
import { prix } from "@/lib/format";

/** ⚠️ TEMPORAIRE — à supprimer avec PLAT_TEST une fois le paiement validé. */
export const metadata: Metadata = {
  title: "Plat test",
  robots: { index: false, follow: false },
};

export default function PlatTest() {
  return (
    <section className="mx-auto max-w-[480px] px-5 pt-16 pb-24 sm:px-8 sm:pt-24">
      <p className="sur-titre">Essai du paiement</p>
      <h1 className="mt-5 text-[2.2rem] leading-tight">{PLAT_TEST.nom}</h1>
      <p className="mt-4 text-encre-douce">
        Page réservée à la boutique. Le paiement est réel : {prix(PLAT_TEST.prix)}.
      </p>
      <div className="mt-8 flex flex-col gap-5">
        <AddToCart produit={PLAT_TEST} variante="plein" />
        <Link href="/panier" className="text-center underline underline-offset-4">
          Aller au panier
        </Link>
      </div>
    </section>
  );
}
