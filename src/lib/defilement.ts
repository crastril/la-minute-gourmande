/**
 * Défilement fluide, demandé au cas par cas. Ne pas le remettre en CSS sur
 * <html> : il s'appliquerait aussi aux changements de page, qui ne s'ouvriraient
 * plus en haut, et au bouton « retour », qui perdrait sa position.
 */
export function comportementDefilement(): ScrollBehavior {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth";
}
