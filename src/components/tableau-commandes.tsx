"use client";

import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { useCallback, useEffect, useRef, useState } from "react";
import { prix } from "@/lib/format";

type Statut = "nouvelle" | "en_preparation" | "prete" | "recuperee" | "annulee";

type Commande = {
  id: string;
  reference: string;
  jour_retrait: string;
  creneau: string;
  statut: Statut;
  reglement: "comptoir" | "en_ligne";
  total: number;
  client_prenom: string;
  client_nom: string | null;
  client_telephone: string;
  note: string | null;
  stripe_payment_intent: string | null;
  cree_le: string;
  commande_lignes: {
    id: number;
    position: number;
    nom: string;
    detail: string | null;
    quantite: number;
    montant: number;
  }[];
};

let instance: SupabaseClient | undefined;
function client(url: string, cle: string) {
  instance ??= createClient(url, cle);
  return instance;
}

const aujourdhui = () =>
  new Intl.DateTimeFormat("en-CA", { timeZone: "America/Martinique" }).format(new Date());

const libelleJour = (jour: string) =>
  new Intl.DateTimeFormat("fr-FR", {
    weekday: "short",
    day: "numeric",
    month: "short",
    timeZone: "UTC",
  }).format(new Date(`${jour}T12:00:00Z`));

const heure = (date: string) =>
  new Intl.DateTimeFormat("fr-FR", {
    timeZone: "America/Martinique",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(date));

/** Minutes restantes avant le retrait (négatif si l'heure est passée). */
function minutesAvant(c: Commande, maintenant: number) {
  // La Martinique est à UTC-4 toute l'année.
  const retrait = Date.parse(`${c.jour_retrait}T${c.creneau.replace("h", ":")}:00-04:00`);
  return Math.round((retrait - maintenant) / 60_000);
}

/** Deux notes brèves. Le navigateur exige un clic préalable (bouton « son »). */
function sonner(audio: AudioContext) {
  [880, 1175].forEach((frequence, i) => {
    const debut = audio.currentTime + i * 0.22;
    const note = audio.createOscillator();
    const volume = audio.createGain();
    note.frequency.value = frequence;
    volume.gain.setValueAtTime(0.4, debut);
    volume.gain.exponentialRampToValueAtTime(0.001, debut + 0.4);
    note.connect(volume).connect(audio.destination);
    note.start(debut);
    note.stop(debut + 0.4);
  });
}

const CHAMP =
  "w-full rounded-ticket border border-encre/15 bg-carte px-4 py-3 text-base text-encre outline-none focus:border-orange";
const BOUTON =
  "rounded-ticket bg-orange px-5 py-3 font-medium text-encre transition-colors hover:bg-orange-vif disabled:opacity-60";
const SECONDAIRE =
  "min-h-11 rounded-ticket border border-encre/20 px-4 py-2 text-base text-encre transition-colors hover:border-orange disabled:opacity-60";

export function TableauCommandes({ url, cle }: { url: string; cle: string }) {
  const [etat, setEtat] = useState<"chargement" | "deconnecte" | "nouveau-mdp" | "connecte">(
    "chargement",
  );

  useEffect(() => {
    const { data } = client(url, cle).auth.onAuthStateChange((evenement, session) => {
      setEtat((precedent) => {
        if (evenement === "PASSWORD_RECOVERY") return "nouveau-mdp";
        if (!session) return "deconnecte";
        // Rester sur le choix du mot de passe jusqu'à ce qu'il soit enregistré.
        return precedent === "nouveau-mdp" && evenement !== "USER_UPDATED"
          ? precedent
          : "connecte";
      });
    });
    return () => data.subscription.unsubscribe();
  }, [url, cle]);

  if (etat === "connecte") return <Tableau base={client(url, cle)} />;

  return (
    <section className="mx-auto px-5 pt-12 pb-24 sm:px-8">
      {etat === "chargement" && <p className="text-encre-pale">Chargement…</p>}
      {etat === "deconnecte" && <Connexion base={client(url, cle)} />}
      {etat === "nouveau-mdp" && <NouveauMotDePasse base={client(url, cle)} />}
    </section>
  );
}

function Connexion({ base }: { base: SupabaseClient }) {
  const [message, setMessage] = useState<string | null>(null);
  const [envoi, setEnvoi] = useState(false);
  const email = useRef<HTMLInputElement>(null);

  async function connecter(evenement: React.FormEvent<HTMLFormElement>) {
    evenement.preventDefault();
    const champs = new FormData(evenement.currentTarget);
    setEnvoi(true);
    const { error } = await base.auth.signInWithPassword({
      email: String(champs.get("email")),
      password: String(champs.get("motdepasse")),
    });
    setEnvoi(false);
    if (error) {
      setMessage(
        error.code === "invalid_credentials"
          ? "E-mail ou mot de passe incorrect."
          : "Connexion impossible pour le moment. Réessayez.",
      );
    }
  }

  async function oublie() {
    const adresse = email.current?.value.trim();
    if (!adresse) return setMessage("Saisissez d'abord votre e-mail.");
    const { error } = await base.auth.resetPasswordForEmail(adresse, {
      redirectTo: `${window.location.origin}/commandes`,
    });
    setMessage(
      error
        ? "L'e-mail n'a pas pu être envoyé. Réessayez dans quelques minutes."
        : "Si ce compte existe, un e-mail vient de partir pour choisir un nouveau mot de passe.",
    );
  }

  return (
    <form onSubmit={connecter} className="mx-auto flex max-w-[400px] flex-col gap-4">
      <h1 className="text-[2.2rem] leading-tight">Commandes</h1>
      <p className="text-encre-douce">Espace réservé à la boutique.</p>
      <label className="text-sm">
        E-mail
        <input ref={email} name="email" type="email" required autoComplete="username" className={CHAMP} />
      </label>
      <label className="text-sm">
        Mot de passe
        <input name="motdepasse" type="password" required autoComplete="current-password" className={CHAMP} />
      </label>
      {message && <p role="status" className="text-sm text-brique">{message}</p>}
      <button type="submit" disabled={envoi} className={BOUTON}>
        {envoi ? "Connexion…" : "Se connecter"}
      </button>
      <button type="button" onClick={oublie} className="text-sm underline underline-offset-4">
        Mot de passe oublié
      </button>
    </form>
  );
}

function NouveauMotDePasse({ base }: { base: SupabaseClient }) {
  const [message, setMessage] = useState<string | null>(null);

  async function enregistrer(evenement: React.FormEvent<HTMLFormElement>) {
    evenement.preventDefault();
    const password = String(new FormData(evenement.currentTarget).get("motdepasse"));
    const { error } = await base.auth.updateUser({ password });
    if (error) setMessage("Mot de passe refusé : choisissez-en un autre, plus long.");
  }

  return (
    <form onSubmit={enregistrer} className="mx-auto flex max-w-[400px] flex-col gap-4">
      <h1 className="text-[2.2rem] leading-tight">Nouveau mot de passe</h1>
      <input
        name="motdepasse"
        type="password"
        required
        minLength={8}
        aria-label="Nouveau mot de passe"
        autoComplete="new-password"
        className={CHAMP}
      />
      {message && <p role="alert" className="text-sm text-brique">{message}</p>}
      <button type="submit" className={BOUTON}>Enregistrer</button>
    </form>
  );
}

const COLONNES = [
  { statut: "nouvelle", titre: "Nouvelles", suivant: "en_preparation", action: "Commencer" },
  {
    statut: "en_preparation",
    titre: "En préparation",
    suivant: "prete",
    action: "Prête",
    precedent: "nouvelle",
  },
  {
    statut: "prete",
    titre: "Prêtes",
    suivant: "recuperee",
    action: "Récupérée",
    precedent: "en_preparation",
  },
] as const satisfies readonly {
  statut: Statut;
  titre: string;
  suivant: Statut;
  action: string;
  precedent?: Statut;
}[];

type Changer = (commande: Commande, statut: Statut) => Promise<void>;

function Tableau({ base }: { base: SupabaseClient }) {
  const [commandes, setCommandes] = useState<Commande[] | null>(null);
  const [horsLigne, setHorsLigne] = useState(false);
  const [erreur, setErreur] = useState<string | null>(null);
  const [son, setSon] = useState(false);
  const [maintenant, setMaintenant] = useState(() => Date.now());
  // Vide : le tableau. Sinon, le jour dont on relit les commandes terminées.
  const [historique, setHistorique] = useState<string | null>(null);
  const audio = useRef<AudioContext | null>(null);
  const connues = useRef<Set<string> | null>(null);

  const charger = useCallback(async () => {
    // Tout ce qui n'est pas terminé, quel que soit le jour : la tablette reste
    // allumée la nuit et une commande oubliée ne doit pas disparaître à minuit.
    const { data, error } = await base
      .from("commandes")
      .select("*, commande_lignes(*)")
      .in("statut", ["nouvelle", "en_preparation", "prete"])
      .order("cree_le");

    setMaintenant(Date.now());
    setHorsLigne(Boolean(error));
    if (error) return;

    const liste = data as Commande[];
    const avant = connues.current;
    if (avant && audio.current && liste.some((c) => c.statut === "nouvelle" && !avant.has(c.id))) {
      sonner(audio.current);
    }
    connues.current = new Set([...(avant ?? []), ...liste.map((c) => c.id)]);
    setCommandes(liste);
  }, [base]);

  useEffect(() => {
    const premier = window.setTimeout(charger, 0);
    // Temps réel, doublé d'une relecture régulière si la liaison se coupe.
    const minuteur = window.setInterval(charger, 15_000);
    const canal = base
      .channel("commandes")
      .on("postgres_changes", { event: "*", schema: "public", table: "commandes" }, () => {
        void charger();
      })
      .subscribe();
    window.addEventListener("online", charger);
    return () => {
      window.clearTimeout(premier);
      window.clearInterval(minuteur);
      window.removeEventListener("online", charger);
      void base.removeChannel(canal);
    };
  }, [base, charger]);

  // Empêche la tablette de se mettre en veille tant que la page est affichée.
  useEffect(() => {
    let verrou: WakeLockSentinel | undefined;
    const garder = async () => {
      if (document.visibilityState !== "visible") return;
      try {
        verrou = await navigator.wakeLock?.request("screen");
      } catch {
        // Refusé (batterie faible, navigateur ancien) : réglage de la tablette.
      }
    };
    void garder();
    document.addEventListener("visibilitychange", garder);
    return () => {
      document.removeEventListener("visibilitychange", garder);
      void verrou?.release();
    };
  }, []);

  // Le navigateur n'autorise le son qu'après un toucher : le premier suffit.
  useEffect(() => {
    const activer = async () => {
      audio.current ??= new AudioContext();
      await audio.current.resume();
      setSon(audio.current.state === "running");
    };
    window.addEventListener("click", activer);
    return () => window.removeEventListener("click", activer);
  }, []);

  const changer: Changer = async (commande, statut) => {
    if (
      statut === "annulee" &&
      !window.confirm(
        commande.reglement === "en_ligne"
          ? `Annuler la commande de ${commande.client_prenom} ? Le remboursement se fait à part, dans Stripe.`
          : `Annuler la commande de ${commande.client_prenom} ?`,
      )
    ) {
      return;
    }
    const { error } = await base.rpc("changer_statut_commande", {
      p_id: commande.id,
      p_statut: statut,
    });
    setErreur(error ? "Le changement n'a pas été enregistré. Réessayez." : null);
    await charger();
  };

  return (
    <section data-tableau className="flex min-h-dvh flex-col gap-4 p-4">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-3xl leading-tight">Commandes</h1>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => audio.current && sonner(audio.current)}
            className={`${SECONDAIRE} ${son ? "" : "border-brique bg-brique/10"}`}
          >
            {son ? "Tester le son" : "Son coupé : touchez ici"}
          </button>
          <button
            type="button"
            onClick={() => setHistorique(historique ? null : aujourdhui())}
            className={SECONDAIRE}
          >
            {historique ? "Retour au tableau" : "Terminées"}
          </button>
          <button
            type="button"
            onClick={() => {
              if (window.confirm("Se déconnecter ? Les commandes ne s'afficheront plus ici.")) {
                void base.auth.signOut({ scope: "local" });
              }
            }}
            className={SECONDAIRE}
          >
            Se déconnecter
          </button>
        </div>
      </header>

      {horsLigne && (
        <p role="alert" className="rounded-ticket bg-brique px-4 py-3 text-lg font-semibold text-papier">
          Connexion perdue : les nouvelles commandes n&apos;arrivent plus. Vérifiez le Wi-Fi.
        </p>
      )}
      {erreur && <p role="alert" className="text-lg text-brique">{erreur}</p>}

      {historique ? (
        <Terminees base={base} jour={historique} choisirJour={setHistorique} changer={changer} />
      ) : (
        <div className="grid flex-1 items-start gap-4 md:grid-cols-3 md:items-stretch">
          {COLONNES.map((colonne) => {
            const liste = (commandes ?? []).filter((c) => c.statut === colonne.statut);
            return (
              <section key={colonne.statut} className="rounded-ticket bg-encre/5 p-3">
                <h2 className="mb-3 flex items-baseline justify-between font-display text-2xl font-semibold">
                  {colonne.titre} <span>{commandes ? liste.length : "…"}</span>
                </h2>
                <ul className="flex flex-col gap-3">
                  {liste.map((c) => (
                    <Carte key={c.id} commande={c} maintenant={maintenant} changer={changer} colonne={colonne} />
                  ))}
                </ul>
              </section>
            );
          })}
        </div>
      )}
    </section>
  );
}

function Detail({ commande: c }: { commande: Commande }) {
  return (
    <>
      <ul className="flex flex-col gap-1 text-lg leading-snug">
        {[...c.commande_lignes]
          .sort((a, b) => a.position - b.position)
          .map((l) => (
            <li key={l.id}>
              <strong>
                {l.quantite} × {l.nom}
              </strong>
              {l.detail && <span className="block text-base text-encre-douce">{l.detail}</span>}
            </li>
          ))}
      </ul>
      {c.note && (
        <p className="rounded-ticket bg-sable px-3 py-2 text-lg leading-snug">
          <strong>Note :</strong> {c.note}
        </p>
      )}
      <p className="text-base leading-snug text-encre-douce">
        {c.client_prenom} {c.client_nom} ·{" "}
        <a href={`tel:${c.client_telephone}`} className="text-orange-fonce underline">
          {c.client_telephone}
        </a>
        <br />
        {c.reference} · reçue à {heure(c.cree_le)}
      </p>
    </>
  );
}

function Carte({
  commande: c,
  maintenant,
  changer,
  colonne,
}: {
  commande: Commande;
  maintenant: number;
  changer: Changer;
  colonne: (typeof COLONNES)[number];
}) {
  const [envoi, setEnvoi] = useState(false);
  const payee = c.reglement === "en_ligne";
  const reste = minutesAvant(c, maintenant);
  const aFaire = c.statut !== "prete";
  const autreJour = c.jour_retrait !== aujourdhui();
  const precedent = "precedent" in colonne ? colonne.precedent : null;

  async function passer(statut: Statut) {
    setEnvoi(true);
    await changer(c, statut);
    setEnvoi(false);
  }

  let delai = "";
  if (autreJour) delai = libelleJour(c.jour_retrait);
  else if (aFaire && reste < 0) delai = "En retard";
  else if (reste >= 0 && reste <= 60) delai = `dans ${reste} min`;

  const couleur =
    aFaire && reste < 0
      ? "bg-brique text-papier"
      : aFaire && reste <= 15
        ? "bg-orange text-encre"
        : "bg-encre text-papier";

  return (
    <li className="flex flex-col overflow-hidden rounded-ticket border border-encre/15 bg-carte">
      <div className={`flex flex-wrap items-baseline justify-between gap-x-3 px-4 py-2 ${couleur}`}>
        <span className="font-display text-4xl font-semibold">{c.creneau}</span>
        <span className="text-lg font-semibold">{delai}</span>
      </div>
      <div className="flex flex-col gap-3 p-4">
        <p className={`text-lg font-semibold ${payee ? "" : "text-brique"}`}>
          {payee ? "Payée" : "À encaisser"} · {prix(c.total)}
        </p>
        <Detail commande={c} />
        <button
          type="button"
          disabled={envoi}
          onClick={() => passer(colonne.suivant)}
          className={`${BOUTON} min-h-16 w-full text-xl font-semibold`}
        >
          {colonne.statut === "prete" && !payee ? "Encaissée et récupérée" : colonne.action}
        </button>
        <div className="flex flex-wrap justify-between gap-2">
          {precedent && (
            <button type="button" disabled={envoi} onClick={() => passer(precedent)} className={SECONDAIRE}>
              Revenir
            </button>
          )}
          <button
            type="button"
            disabled={envoi}
            onClick={() => passer("annulee")}
            className={`${SECONDAIRE} ml-auto`}
          >
            Annuler
          </button>
        </div>
      </div>
    </li>
  );
}

function Terminees({
  base,
  jour,
  choisirJour,
  changer,
}: {
  base: SupabaseClient;
  jour: string;
  choisirJour: (jour: string) => void;
  changer: Changer;
}) {
  const [resultat, setResultat] = useState<{ jour: string; liste: Commande[] | null } | null>(null);

  const lire = useCallback(async () => {
    const { data, error } = await base
      .from("commandes")
      .select("*, commande_lignes(*)")
      .in("statut", ["recuperee", "annulee"])
      .eq("jour_retrait", jour)
      .order("cree_le");
    setResultat({ jour, liste: error ? null : (data as Commande[]) });
  }, [base, jour]);

  useEffect(() => {
    const premier = window.setTimeout(lire, 0);
    return () => window.clearTimeout(premier);
  }, [lire]);

  const pret = resultat?.jour === jour;
  const liste = pret ? resultat.liste : null;
  const remises = (liste ?? []).filter((c) => c.statut === "recuperee");
  const somme = (l: Commande[]) => prix(l.reduce((n, c) => n + c.total, 0));

  return (
    <div>
      <div className="flex flex-wrap items-center gap-4 text-lg">
        <input
          type="date"
          aria-label="Jour affiché"
          value={jour}
          onChange={(e) => e.target.value && choisirJour(e.target.value)}
          className={SECONDAIRE}
        />
        {liste && (
          <p>
            <strong>
              {remises.length} récupérée{remises.length > 1 ? "s" : ""} : {somme(remises)}
            </strong>
            , dont {somme(remises.filter((c) => c.reglement === "en_ligne"))} payés en ligne et{" "}
            {somme(remises.filter((c) => c.reglement === "comptoir"))} encaissés sur place.
          </p>
        )}
      </div>
      {!pret && <p className="mt-6 text-lg">Chargement…</p>}
      {pret && !liste && <p role="alert" className="mt-6 text-lg text-brique">Lecture impossible. Réessayez.</p>}
      {liste?.length === 0 && <p className="mt-6 text-lg">Aucune commande terminée ce jour-là.</p>}
      <ul className="mt-4 grid gap-3 md:grid-cols-3">
        {liste?.map((c) => (
          <li key={c.id} className="flex flex-col gap-3 rounded-ticket border border-encre/15 bg-carte p-4">
            <p className="text-lg font-semibold">
              {c.creneau} · {c.statut === "annulee" ? "Annulée" : "Récupérée"} · {prix(c.total)}
            </p>
            <Detail commande={c} />
            <div className="mt-auto flex flex-wrap items-center justify-between gap-2">
              <button
                type="button"
                onClick={async () => {
                  await changer(c, c.statut === "annulee" ? "nouvelle" : "prete");
                  await lire();
                }}
                className={SECONDAIRE}
              >
                Remettre au tableau
              </button>
              {c.stripe_payment_intent && (
                <a
                  href={`https://dashboard.stripe.com/payments/${c.stripe_payment_intent}`}
                  target="_blank"
                  rel="noreferrer"
                  className="py-2 text-base underline"
                >
                  Rembourser dans Stripe
                </a>
              )}
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
