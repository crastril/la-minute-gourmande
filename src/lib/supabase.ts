/**
 * Base des commandes (projet Supabase « minute-gourmande »).
 *
 * L'adresse et la clé publiable ne sont pas secrètes : elles sont visibles du
 * navigateur, et les règles de la base (RLS) réservent les commandes aux
 * comptes inscrits dans la table `personnel`.
 */
export const SUPABASE_URL =
  process.env.SUPABASE_URL?.trim() || "https://vfmocnvgvcogatelgifk.supabase.co";
export const SUPABASE_CLE_PUBLIABLE =
  process.env.SUPABASE_PUBLISHABLE_KEY?.trim() || "sb_publishable_FhInuEvbUyI9NG6dySxqww_SyhP6pJM";
