"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { usePanier } from "@/components/cart-provider";
import { IconeAccueil, IconeAdresse, IconeCarte, IconeSac } from "@/components/icones";
import { comportementDefilement } from "@/lib/defilement";
import { prix } from "@/lib/format";

const ONGLETS = [
  { href: "/", libelle: "Accueil", Icone: IconeAccueil },
  { href: "/carte", libelle: "La carte", Icone: IconeCarte },
  { href: "/contact", libelle: "Contact", Icone: IconeAdresse },
];

/** Pages sans barre : on y termine sa commande, rien ne doit en détourner. */
const SANS_BARRE = ["/panier", "/commande", "/commandes"];

/**
 * Barre d'onglets en bas d'écran, à portée de pouce (mobile et tablette).
 * L'onglet Panier devient orange et affiche le total dès qu'il contient un article.
 * La place qu'elle occupe est réservée sous le pied de page dans globals.css.
 */
export function BarreMobile() {
  const chemin = usePathname();
  const { nombreArticles, total, hydrate } = usePanier();

  if (SANS_BARRE.some((p) => chemin === p || chemin.startsWith(`${p}/`))) return null;

  const rempli = hydrate && nombreArticles > 0;

  return (
    <nav
      data-barre-mobile
      aria-label="Navigation rapide"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-encre/10 bg-papier pb-[env(safe-area-inset-bottom)] shadow-[0_-8px_24px_-12px_rgba(23,21,19,0.2)] lg:hidden"
    >
      <ul className="mx-auto grid h-16 max-w-[560px] grid-cols-[1fr_1fr_1fr_1.35fr] items-stretch px-2">
        {ONGLETS.map(({ href, libelle, Icone }) => {
          const actif = chemin === href;
          return (
            <li key={href}>
              <Link
                href={href}
                aria-current={actif ? "page" : undefined}
                onClick={(evenement) => {
                  // Toucher l'onglet de la page en cours ramène en haut.
                  if (!actif) return;
                  evenement.preventDefault();
                  window.scrollTo({ top: 0, behavior: comportementDefilement() });
                }}
                className={`flex h-full flex-col items-center justify-center gap-1 font-display text-[0.8rem] font-semibold tracking-[0.04em] transition-colors active:bg-encre/5 ${
                  actif ? "text-orange-fonce" : "text-encre-douce"
                }`}
              >
                <Icone className="size-6" />
                {libelle}
              </Link>
            </li>
          );
        })}
        <li className="p-1.5">
          <Link
            href="/panier"
            aria-label={
              rempli
                ? `Voir le panier : ${nombreArticles} ${nombreArticles > 1 ? "articles" : "article"}, ${prix(total)}`
                : "Panier vide"
            }
            className={`flex h-full flex-col items-center justify-center gap-0.5 rounded-ticket font-display text-[0.8rem] font-semibold tracking-[0.04em] transition-colors ${
              rempli ? "bg-orange text-encre active:bg-orange-vif" : "text-encre-douce active:bg-encre/5"
            }`}
          >
            <span className="relative">
              <IconeSac className="size-6" />
              {rempli && (
                <span
                  // La clé relance l'animation à chaque changement de quantité.
                  key={nombreArticles}
                  className="chiffres animate-pop absolute -top-1.5 -right-3 grid h-5 min-w-5 place-items-center rounded-full bg-encre px-1 text-[0.75rem] leading-none text-papier"
                >
                  {nombreArticles}
                </span>
              )}
            </span>
            {rempli ? prix(total) : "Panier"}
          </Link>
        </li>
      </ul>
    </nav>
  );
}
