"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { usePanier } from "@/components/cart-provider";
import { PaiementIntegre } from "@/components/paiement-integre";
import { estPrincipal } from "@/data/menu";
import { CRENEAUX, RESTAURANT } from "@/data/restaurant";
import { comportementDefilement } from "@/lib/defilement";
import { prix } from "@/lib/format";
import { fermetureAvant, jourLisible, jourMartinique, jourRetrait } from "@/lib/retrait";

function Stepper({
  valeur,
  onChange,
  libelle,
}: {
  valeur: number;
  onChange: (n: number) => void;
  libelle: string;
}) {
  return (
    <div className="flex items-center gap-1 rounded-ticket border border-encre/15">
      <button
        type="button"
        onClick={() => onChange(valeur - 1)}
        aria-label={`Retirer un ${libelle}`}
        className="grid size-11 place-items-center text-encre-douce transition-colors hover:text-orange-fonce"
      >
        −
      </button>
      <span className="chiffres w-6 text-center text-sm text-encre" aria-live="polite">
        {valeur}
      </span>
      <button
        type="button"
        onClick={() => onChange(valeur + 1)}
        disabled={valeur >= 20}
        aria-label={`Ajouter un ${libelle}`}
        className="grid size-11 place-items-center text-encre-douce transition-colors hover:text-orange-fonce disabled:opacity-30"
      >
        +
      </button>
    </div>
  );
}

const champ =
  "w-full rounded-ticket border border-encre/15 bg-papier px-4 py-3 text-base sm:text-sm text-encre placeholder:text-encre-pale transition-colors focus:border-orange/60 focus:outline-none";

type ReponseCommande = {
  mode?: "comptoir" | "stripe";
  url?: string;
  erreur?: string;
  clientSecret?: string;
  clePublique?: string;
  email?: string;
};

type PaiementEnCours = { clientSecret: string; clePublique: string; email: string };

export function PanierClient({
  paiementEnLigneDisponible,
}: {
  paiementEnLigneDisponible: boolean;
}) {
  const { detail, total, nombreArticles, definirQuantite, retirer, hydrate } = usePanier();

  // Le jour est retenu avec l'heure : si le créneau devient trop proche pendant la saisie, il
  // se décoche au lieu de glisser au prochain jour d'ouverture.
  const [choix, setChoix] = useState<{ creneau: string; jour: string } | null>(null);
  const [maintenant, setMaintenant] = useState(() => new Date());
  useEffect(() => {
    const minuteur = window.setInterval(() => setMaintenant(new Date()), 15_000);
    return () => window.clearInterval(minuteur);
  }, []);

  const creneaux = CRENEAUX.map((c) => ({ creneau: c, jour: jourRetrait(c, maintenant) }));
  const jours = [...new Set(creneaux.map((c) => c.jour))].sort();
  const fermeture = fermetureAvant(jours[0], maintenant);
  const [paiement, setPaiement] = useState<"enligne" | "comptoir">(
    paiementEnLigneDisponible ? "enligne" : "comptoir",
  );
  const [envoi, setEnvoi] = useState(false);
  const [erreur, setErreur] = useState<string | null>(null);
  // Session de paiement créée par le serveur : le formulaire de retrait laisse
  // alors place aux champs de paiement intégrés.
  const [paiementEnCours, setPaiementEnCours] = useState<PaiementEnCours | null>(null);

  // Sur mobile, le paiement est sous le ticket : on y amène le client, et on le
  // ramène au formulaire s'il revient modifier sa commande.
  const etape = useRef<HTMLDivElement>(null);
  const etapePrecedente = useRef(paiementEnCours);
  useEffect(() => {
    if (etapePrecedente.current === paiementEnCours) return;
    etapePrecedente.current = paiementEnCours;
    etape.current?.scrollIntoView({ behavior: comportementDefilement() });
  }, [paiementEnCours]);

  // Même règle que le serveur : une commande porte sur un menu, un plat, un burger ou un panini.
  const aUnPrincipal = detail.some((ligne) => estPrincipal(ligne.produit));

  async function onSubmit(evenement: React.FormEvent<HTMLFormElement>) {
    evenement.preventDefault();
    setErreur(null);
    setEnvoi(true);

    const donnees = new FormData(evenement.currentTarget);

    try {
      const reponse = await fetch("/api/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          lignes: detail.map((l) => ({ id: l.id, quantite: l.quantite, choix: l.choix })),
          creneau: donnees.get("creneau"),
          jour: choix?.jour,
          note: donnees.get("note"),
          paiement,
          cgv: donnees.get("cgv") === "on",
          client: {
            prenom: donnees.get("prenom"),
            nom: donnees.get("nom"),
            email: donnees.get("email"),
            telephone: donnees.get("telephone"),
          },
        }),
      });

      const resultat: ReponseCommande = await reponse.json();

      if (!reponse.ok) {
        setErreur(resultat.erreur ?? "La commande n'a pas pu être envoyée.");
        setEnvoi(false);
        return;
      }

      if (resultat.mode === "stripe" && resultat.clientSecret && resultat.clePublique) {
        setPaiementEnCours({
          clientSecret: resultat.clientSecret,
          clePublique: resultat.clePublique,
          email: resultat.email ?? "",
        });
        setEnvoi(false);
        return;
      }

      if (resultat.url) {
        window.location.href = resultat.url;
        return;
      }

      setErreur("La commande n'a pas pu être envoyée.");
      setEnvoi(false);
    } catch {
      setErreur("Connexion impossible. Vérifiez votre réseau et réessayez.");
      setEnvoi(false);
    }
  }

  if (!hydrate) {
    return (
      <p className="chiffres py-20 text-sm text-encre-pale">Chargement du panier…</p>
    );
  }

  if (nombreArticles === 0) {
    return (
      <div className="perfore rounded-ticket border border-encre/12 bg-carte/50 px-8 py-20 text-center">
        <p className="font-display text-3xl text-encre">Votre panier est vide.</p>
        <p className="mx-auto mt-4 max-w-[38ch] text-sm text-encre-douce">
          La réservation en ligne concerne les menus, plats, burgers et paninis
          du midi. Le reste s&apos;achète directement au comptoir.
        </p>
        <Link
          href="/carte"
          className="mt-8 inline-block rounded-ticket bg-orange px-7 py-3.5 text-sm font-medium text-encre transition-colors hover:bg-orange-vif"
        >
          Découvrir la carte
        </Link>
      </div>
    );
  }

  return (
    <div className="grid gap-10 lg:grid-cols-[1.15fr_1fr] lg:items-start">
      {/* Le ticket */}
      <section aria-label="Articles commandés" className="perfore rounded-ticket border border-encre/12 bg-carte/50">
        <header className="flex items-baseline justify-between border-b border-dashed border-encre/20 px-6 py-5">
          <span className="chiffres text-[0.65rem] tracking-[0.2em] text-encre-pale uppercase">
            Bon de commande
          </span>
          <span className="chiffres text-[0.65rem] text-encre-pale">
            {nombreArticles} art.
          </span>
        </header>

        <ul className="divide-y divide-dashed divide-encre/12">
          {detail.map((ligne) => (
            <li key={ligne.cle} className="flex flex-wrap items-center gap-4 px-6 py-5">
              <div className="min-w-[9rem] flex-1 basis-full sm:basis-0">
                <p className="font-display text-lg text-encre">{ligne.produit.nom}</p>
                {ligne.composition && (
                  <p className="mt-0.5 text-sm text-encre-douce">{ligne.composition}</p>
                )}
                <p className="chiffres mt-1 text-[0.7rem] text-encre-pale">
                  {prix(ligne.prixUnitaire)} l&apos;unité
                </p>
              </div>

              {/* Pendant le paiement, le panier est figé : le montant envoyé à
                  Stripe ne doit pas diverger de ce que le client voit. */}
              {paiementEnCours ? (
                <span className="chiffres text-sm text-encre-douce">× {ligne.quantite}</span>
              ) : (
                <Stepper
                  valeur={ligne.quantite}
                  libelle={ligne.produit.nom}
                  onChange={(n) => definirQuantite(ligne.cle, n)}
                />
              )}

              <span className="chiffres ml-auto w-[4.5rem] text-right text-base sm:ml-0 sm:text-sm text-orange-fonce">
                {prix(ligne.sousTotal)}
              </span>

              {!paiementEnCours && (
                <button
                  type="button"
                  onClick={() => retirer(ligne.cle)}
                  aria-label={`Retirer ${ligne.produit.nom} du panier`}
                  className="-mr-3 grid size-11 place-items-center text-encre-pale transition-colors hover:text-brique"
                >
                  ✕
                </button>
              )}
            </li>
          ))}
        </ul>

        <footer className="flex items-baseline justify-between border-t border-dashed border-encre/20 px-6 py-6">
          <span className="font-display text-xl text-encre">Total</span>
          <span className="chiffres text-2xl text-orange-fonce">{prix(total)}</span>
        </footer>
      </section>

      <div ref={etape} className="min-w-0 scroll-mt-4">
        {paiementEnCours ? (
          <PaiementIntegre
            clientSecret={paiementEnCours.clientSecret}
            clePublique={paiementEnCours.clePublique}
            email={paiementEnCours.email}
            total={total}
            onRetour={() => setPaiementEnCours(null)}
          />
        ) : (
          /* Le retrait */
          <form onSubmit={onSubmit} className="rounded-ticket border border-encre/12 bg-carte/50 p-6 sm:p-8">
            <h2 className="font-display text-2xl text-encre">Votre retrait</h2>
            <p className="mt-2 text-sm text-encre-douce">
              {RESTAURANT.adresse}, {RESTAURANT.codePostal} {RESTAURANT.ville} — comptez{" "}
              {RESTAURANT.delaiRetrait} minutes de préparation.
            </p>

            {fermeture && (
              <p role="status" className="mt-5 rounded-ticket bg-orange/10 px-4 py-3 text-sm text-encre">
                La boutique est fermée pour {fermeture.motif}. Votre commande sera à
                récupérer à partir du <strong>{jourLisible(jours[0])}</strong>.
              </p>
            )}

            <fieldset className="mt-7">
              <legend className="sur-titre mb-3">Créneau souhaité</legend>
              {jours.map((jour) => (
                <div key={jour} className="mb-5 last:mb-0">
                  <p className="mb-2 font-semibold text-encre first-letter:uppercase">
                    {jour === jourMartinique(maintenant)
                      ? `Aujourd'hui, ${jourLisible(jour)}`
                      : jourLisible(jour)}
                  </p>
                  <div className="grid grid-cols-3 gap-2 sm:flex sm:flex-wrap">
                    {creneaux
                      .filter((c) => c.jour === jour)
                      .map(({ creneau: c }) => {
                        const choisi = choix?.creneau === c && choix.jour === jour;
                        return (
                          <label
                            key={c}
                            className={`chiffres relative flex min-h-11 cursor-pointer items-center justify-center rounded-ticket border px-3.5 text-base sm:text-[0.8rem] transition-colors ${
                              choisi
                                ? "border-orange bg-orange text-encre"
                                : "border-encre/15 text-encre-douce hover:border-orange/50 hover:text-encre"
                            }`}
                          >
                            <input
                              type="radio"
                              name="creneau"
                              value={c}
                              checked={choisi}
                              onChange={() => setChoix({ creneau: c, jour })}
                              required
                              className="sr-only"
                            />
                            {c}
                          </label>
                        );
                      })}
                  </div>
                </div>
              ))}
            </fieldset>

            <fieldset className="mt-8">
              <legend className="sur-titre mb-3">Règlement</legend>
              <div className="grid gap-2 sm:grid-cols-2">
                {[
                  {
                    valeur: "enligne" as const,
                    titre: "Payer maintenant",
                    detail: "Par carte ou Link, directement sur le site. Votre commande est réglée avant le retrait.",
                    disponible: paiementEnLigneDisponible,
                  },
                  {
                    valeur: "comptoir" as const,
                    titre: "Payer au retrait",
                    detail: "Vous réglez sur place en récupérant votre commande.",
                    disponible: true,
                  },
                ].map((option) => (
                  <label
                    key={option.valeur}
                    className={`cursor-pointer rounded-ticket border p-4 transition-colors ${
                      paiement === option.valeur
                        ? "border-orange bg-orange/10"
                        : "border-encre/15 hover:border-orange/45"
                    } ${option.disponible ? "" : "pointer-events-none opacity-40"}`}
                  >
                    <input
                      type="radio"
                      name="paiement"
                      value={option.valeur}
                      checked={paiement === option.valeur}
                      onChange={() => setPaiement(option.valeur)}
                      disabled={!option.disponible}
                      className="sr-only"
                    />
                    <span className="block text-sm text-encre">{option.titre}</span>
                    <span className="mt-1 block text-[0.75rem] leading-relaxed text-encre-douce">
                      {option.disponible ? option.detail : "Bientôt disponible : réglez sur place au retrait."}
                    </span>
                  </label>
                ))}
              </div>
            </fieldset>

            <div className="mt-7 grid gap-3 sm:grid-cols-2">
              <label className="sm:col-span-1">
                <span className="sr-only">Prénom</span>
                <input name="prenom" required placeholder="Prénom *" className={champ} autoComplete="given-name" />
              </label>
              <label className="sm:col-span-1">
                <span className="sr-only">Nom</span>
                <input name="nom" placeholder="Nom" className={champ} autoComplete="family-name" />
              </label>
              <label className="sm:col-span-1">
                <span className="sr-only">Téléphone</span>
                <input
                  name="telephone"
                  type="tel"
                  enterKeyHint="next"
                  required
                  placeholder="Téléphone *"
                  className={champ}
                  autoComplete="tel"
                />
              </label>
              <label className="sm:col-span-1">
                <span className="sr-only">E-mail</span>
                <input
                  name="email"
                  type="email"
                  required
                  placeholder="E-mail * (pour la confirmation)"
                  className={champ}
                  autoComplete="email"
                />
              </label>
              <label className="sm:col-span-2">
                <span className="sr-only">Note pour la cuisine</span>
                <textarea
                  name="note"
                  rows={3}
                  maxLength={480}
                  placeholder="Allergies, intolérances, précisions pour la cuisine…"
                  className={`${champ} resize-none`}
                />
              </label>
            </div>

            {/* Acceptation des CGV : obligatoire, et revérifiée par le serveur. */}
            <label className="mt-6 flex cursor-pointer items-start gap-3 text-sm leading-relaxed text-encre-douce">
              <input
                type="checkbox"
                name="cgv"
                required
                className="mt-0.5 size-5 shrink-0 cursor-pointer accent-orange"
              />
              <span>
                J&apos;ai lu et j&apos;accepte les{" "}
                <Link
                  href="/cgv"
                  target="_blank"
                  className="text-orange-fonce underline underline-offset-2 transition-colors hover:text-encre"
                >
                  conditions générales de vente
                </Link>
                , notamment l&apos;absence de droit de rétractation pour les denrées
                préparées.
              </span>
            </label>

            {erreur && (
              <p role="alert" className="mt-5 rounded-ticket border border-brique/40 bg-brique/10 px-4 py-3 text-sm text-brique">
                {erreur}
              </p>
            )}

            {!aUnPrincipal && (
              <p className="mt-7 rounded-ticket border border-orange/30 bg-orange/10 px-4 py-3 text-sm text-orange-fonce">
                Ajoutez au moins un menu, un plat, un burger ou un panini : les
                boissons seules se prennent directement au comptoir.
              </p>
            )}

            <button
              type="submit"
              disabled={envoi || !aUnPrincipal}
              className="mt-7 w-full rounded-ticket bg-orange px-6 py-4 text-sm font-medium text-encre transition-colors hover:bg-orange-vif disabled:cursor-not-allowed disabled:opacity-60"
            >
              {envoi
                ? "Envoi en cours…"
                : paiement === "enligne"
                  ? `Continuer vers le paiement · ${prix(total)}`
                  : `Réserver · ${prix(total)} à régler au retrait`}
            </button>

            <p className="chiffres mt-4 text-[0.65rem] leading-relaxed text-encre-pale">
              En validant, vous acceptez d&apos;être contacté au numéro indiqué si la
              cuisine a besoin d&apos;une précision.
            </p>
          </form>
        )}
      </div>
    </div>
  );
}
