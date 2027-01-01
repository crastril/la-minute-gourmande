import type { Metadata } from "next";
import { MenuCard } from "@/components/menu-card";
import { PanierFlottant } from "@/components/panier-flottant";
import { Reveal } from "@/components/reveal";
import { SommaireCarte } from "@/components/sommaire-carte";
import { CATEGORIES, produitsParCategorie } from "@/data/menu";
import { RESTAURANT } from "@/data/restaurant";

export const metadata: Metadata = {
  title: "La carte",
  description:
    "Viennoiseries, sandwichs et pâtisseries au comptoir ; menus, plats, burgers et paninis du midi à réserver en ligne et à récupérer entre 11h30 et 13h30.",
};

const SOMMAIRE = CATEGORIES.filter((c) => produitsParCategorie(c.id).length > 0).map(
  ({ id, nom }) => ({ id, nom }),
);

export default function Carte() {
  return (
    <>
      <section className="mx-auto max-w-[1240px] px-5 pt-8 pb-7 sm:pb-10 sm:px-8 sm:pt-24">
        {/* Pas de date ici : la page est prérendue, une date se figerait au build. */}
        <p className="sur-titre animate-rise">Réservation du midi · retraits 11h30 – 13h30</p>
        <h1 className="animate-veil mt-4 sm:mt-6 max-w-[14ch] text-[clamp(2.6rem,8vw,6rem)] leading-[0.9]">
          La <span className="font-script text-orange">carte</span>
        </h1>
        <p
          className="animate-rise mt-4 sm:mt-7 max-w-[56ch] leading-relaxed text-encre-douce"
          style={{ animationDelay: "220ms" }}
        >
          Les <span className="text-encre">menus, plats, burgers, paninis et boissons</span> se
          réservent en ligne pour le service du midi, et se règlent au choix
          maintenant ou au retrait. Le reste — viennoiseries, sandwichs,
          pâtisseries — s&apos;achète directement au comptoir, sans commander à
          l&apos;avance.
        </p>
      </section>

      {/* Sommaire collant */}
      <SommaireCarte categories={SOMMAIRE} />

      <div className="mx-auto max-w-[1240px] px-5 pb-8 sm:px-8 sm:pb-32">
        {CATEGORIES.map((categorie) => {
          const produits = produitsParCategorie(categorie.id);
          if (produits.length === 0) return null;

          return (
            <section
              key={categorie.id}
              id={categorie.id}
              className="scroll-mt-[60px] pt-10 sm:pt-20"
              aria-labelledby={`titre-${categorie.id}`}
            >
              <Reveal className="flex flex-wrap items-end justify-between gap-x-10 gap-y-2 border-b border-encre/10 pb-4 sm:pb-6">
                <h2
                  id={`titre-${categorie.id}`}
                  className="text-[clamp(1.8rem,4vw,2.8rem)] leading-none"
                >
                  {categorie.nom}
                </h2>
                <p className="max-w-[42ch] text-sm text-encre-douce">{categorie.intro}</p>
              </Reveal>

              {categorie.affichage === "liste" ? (
                // Liste de prix compacte, comme sur le menu imprimé.
                <Reveal className="mt-2 grid gap-x-12 sm:mt-6 sm:grid-cols-2">
                  {produits.map((produit) => (
                    <MenuCard key={produit.id} produit={produit} variante="ligne" />
                  ))}
                </Reveal>
              ) : (
                <div className="mt-5 grid gap-3 sm:mt-10 sm:gap-6 sm:grid-cols-2 lg:grid-cols-3">
                  {produits.map((produit, i) => (
                    <Reveal key={produit.id} delai={i * 70}>
                      <MenuCard produit={produit} />
                    </Reveal>
                  ))}
                </div>
              )}
            </section>
          );
        })}

        <p className="chiffres mt-12 max-w-[60ch] sm:mt-20 text-[0.7rem] leading-relaxed text-encre-pale">
          Prix TTC. En cas d&apos;allergie ou d&apos;intolérance, demandez la liste
          des allergènes au comptoir ou appelez-nous au {RESTAURANT.telephone}{" "}
          avant de commander.
        </p>
      </div>

      <PanierFlottant />
    </>
  );
}
