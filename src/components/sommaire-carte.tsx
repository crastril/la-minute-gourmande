"use client";

import { useEffect, useRef, useState } from "react";
import { comportementDefilement } from "@/lib/defilement";

/**
 * Sommaire collant de la carte : suit la catégorie affichée à l'écran et garde
 * son onglet visible dans la rangée défilante.
 */
export function SommaireCarte({ categories }: { categories: { id: string; nom: string }[] }) {
  const [active, setActive] = useState(categories[0]?.id);
  const liste = useRef<HTMLUListElement>(null);

  useEffect(() => {
    let image = 0;
    const mesurer = () => {
      image = 0;
      // Une catégorie devient active quand son titre atteint le tiers haut de l'écran.
      const seuil = window.innerHeight / 3;
      let courante = categories[0]?.id;
      for (const { id } of categories) {
        const section = document.getElementById(id);
        if (section && section.getBoundingClientRect().top <= seuil) courante = id;
      }
      setActive(courante);
    };
    const planifier = () => {
      if (!image) image = window.requestAnimationFrame(mesurer);
    };

    planifier();
    window.addEventListener("scroll", planifier, { passive: true });
    window.addEventListener("resize", planifier);
    return () => {
      window.cancelAnimationFrame(image);
      window.removeEventListener("scroll", planifier);
      window.removeEventListener("resize", planifier);
    };
  }, [categories]);

  useEffect(() => {
    const rangee = liste.current;
    const onglet = rangee?.querySelector<HTMLElement>('[aria-current="true"]');
    if (!rangee || !onglet) return;
    const decalage =
      onglet.getBoundingClientRect().left -
      rangee.getBoundingClientRect().left -
      (rangee.clientWidth - onglet.offsetWidth) / 2;
    rangee.scrollTo({ left: rangee.scrollLeft + decalage, behavior: comportementDefilement() });
  }, [active]);

  return (
    <nav
      aria-label="Catégories de la carte"
      className="sticky top-(--hauteur-entete) z-30 border-y border-encre/10 bg-papier/95 backdrop-blur-xl"
    >
      <ul
        ref={liste}
        className="mx-auto flex max-w-[1240px] gap-1 overflow-x-auto px-3 py-2 sm:px-6 [scrollbar-width:none]"
      >
        {categories.map(({ id, nom }) => (
          <li key={id}>
            <a
              href={`#${id}`}
              aria-current={active === id ? "true" : undefined}
              onClick={(evenement) => {
                const section = document.getElementById(id);
                if (!section) return;
                // Remplace l'adresse au lieu d'empiler : « retour » quitte la carte
                // au lieu de repasser par chaque catégorie consultée.
                evenement.preventDefault();
                window.history.replaceState(null, "", `#${id}`);
                section.scrollIntoView({ behavior: comportementDefilement() });
              }}
              className={`chiffres flex min-h-11 items-center rounded-full px-4 text-[0.9rem] tracking-[0.06em] whitespace-nowrap uppercase transition-colors ${
                active === id
                  ? "bg-encre text-papier"
                  : "text-encre-douce hover:bg-encre/5 hover:text-orange-fonce"
              }`}
            >
              {nom}
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
}
