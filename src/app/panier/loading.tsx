/** Affiché dès le toucher : la page du panier est calculée à chaque visite. */
export default function ChargementPanier() {
  return (
    <section className="mx-auto max-w-[1240px] px-5 pt-8 pb-24 sm:px-8 sm:pt-24">
      <p className="sur-titre">Étape finale</p>
      <p className="mt-5 font-titre text-[clamp(2.4rem,6vw,4.4rem)] leading-[0.95] uppercase">
        Votre <span className="font-script text-orange">commande</span>
      </p>
      <p role="status" className="chiffres mt-12 text-sm text-encre-pale">
        Chargement du panier…
      </p>
    </section>
  );
}
