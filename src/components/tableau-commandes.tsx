"use client";

import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { useCallback, useEffect, useRef, useState } from "react";
import { prix } from "@/lib/format";

type Statut = "nouvelle" | "recuperee" | "annulee";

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
    weekday: "long",
    day: "numeric",
    month: "long",
    timeZone: "UTC",
  }).format(new Date(`${jour}T12:00:00Z`));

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
  "rounded-ticket border border-encre/20 px-4 py-2 text-sm text-encre transition-colors hover:border-orange disabled:opacity-60";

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

  return (
    <section className="mx-auto max-w-[1240px] px-5 pt-12 pb-24 sm:px-8">
      {etat === "chargement" && <p className="text-encre-pale">Chargement…</p>}
      {etat === "deconnecte" && <Connexion base={client(url, cle)} />}
      {etat === "nouveau-mdp" && <NouveauMotDePasse base={client(url, cle)} />}
      {etat === "connecte" && <Liste base={client(url, cle)} />}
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

function Liste({ base }: { base: SupabaseClient }) {
  const [jour, setJour] = useState(aujourdhui);
  const [commandes, setCommandes] = useState<Commande[] | null>(null);
  const [erreur, setErreur] = useState<string | null>(null);
  const [son, setSon] = useState(false);
  const audio = useRef<AudioContext | null>(null);
  const connues = useRef<Set<string> | null>(null);

  const charger = useCallback(async () => {
    const requete = base
      .from("commandes")
      .select("*, commande_lignes(*)")
      .neq("statut", "en_attente_paiement");
    // Aujourd'hui affiche aussi les jours à venir ; un jour passé, lui seul.
    const { data, error } = await (
      jour === aujourdhui() ? requete.gte("jour_retrait", jour) : requete.eq("jour_retrait", jour)
    )
      .order("jour_retrait")
      .order("creneau")
      .order("cree_le");

    if (error) {
      setErreur("Liste non actualisée : vérifiez la connexion internet.");
      return;
    }
    const liste = data as Commande[];
    const avant = connues.current;
    if (avant && audio.current && liste.some((c) => c.statut === "nouvelle" && !avant.has(c.id))) {
      sonner(audio.current);
    }
    connues.current = new Set([...(avant ?? []), ...liste.map((c) => c.id)]);
    setErreur(null);
    setCommandes(liste);
  }, [base, jour]);

  useEffect(() => {
    const premier = window.setTimeout(charger, 0);
    // Temps réel, doublé d'une relecture régulière si la liaison se coupe.
    const minuteur = window.setInterval(charger, 30_000);
    const canal = base
      .channel("commandes")
      .on("postgres_changes", { event: "*", schema: "public", table: "commandes" }, () => {
        // Les lignes sont écrites avec la commande : un court délai suffit.
        window.setTimeout(charger, 300);
      })
      .subscribe();
    return () => {
      window.clearTimeout(premier);
      window.clearInterval(minuteur);
      void base.removeChannel(canal);
    };
  }, [base, charger]);

  async function changerStatut(commande: Commande, statut: Statut) {
    if (
      statut === "annulee" &&
      !window.confirm(
        commande.reglement === "en_ligne"
          ? `Annuler ${commande.reference} ? Le remboursement se fait à part, dans Stripe.`
          : `Annuler ${commande.reference} ?`,
      )
    ) {
      return;
    }
    const { error } = await base.rpc("changer_statut_commande", {
      p_id: commande.id,
      p_statut: statut,
    });
    if (error) setErreur("Le statut n'a pas pu être changé. Réessayez.");
    else await charger();
  }

  async function activerSon() {
    audio.current ??= new AudioContext();
    await audio.current.resume();
    sonner(audio.current);
    setSon(true);
  }

  function choisirJour(valeur: string) {
    if (!valeur) return;
    connues.current = null;
    setCommandes(null);
    setJour(valeur);
  }

  const actives = (commandes ?? []).filter((c) => c.statut !== "annulee");
  const duJour = actives.filter((c) => c.jour_retrait === jour);
  const somme = (liste: Commande[]) => liste.reduce((n, c) => n + c.total, 0);
  const jours = [...new Set((commandes ?? []).map((c) => c.jour_retrait))];

  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <h1 className="text-[2.2rem] leading-tight">Commandes</h1>
        <div className="flex flex-wrap items-center gap-2">
          <input
            type="date"
            aria-label="Jour affiché"
            value={jour}
            onChange={(e) => choisirJour(e.target.value)}
            className={SECONDAIRE}
          />
          <button type="button" onClick={activerSon} className={SECONDAIRE}>
            {son ? "Son activé" : "Activer le son"}
          </button>
          <button type="button" onClick={() => base.auth.signOut({ scope: "local" })} className={SECONDAIRE}>
            Se déconnecter
          </button>
        </div>
      </div>

      <p className="mt-4 text-encre-douce">
        {libelleJour(jour)} : {duJour.length} commande{duJour.length > 1 ? "s" : ""},{" "}
        {prix(somme(duJour))}, dont {prix(somme(duJour.filter((c) => c.reglement === "en_ligne")))}{" "}
        payés en ligne.
      </p>
      {erreur && <p role="alert" className="mt-4 text-brique">{erreur}</p>}
      {!commandes && !erreur && <p className="mt-8 text-encre-pale">Chargement…</p>}
      {commandes?.length === 0 && <p className="mt-8 text-encre-pale">Aucune commande.</p>}

      {jours.map((j) => (
        <div key={j} className="mt-8">
          {(jours.length > 1 || j !== jour) && (
            <h2 className="mb-4 font-display text-xl">{libelleJour(j)}</h2>
          )}
          <ul className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {commandes
              ?.filter((c) => c.jour_retrait === j)
              .map((c) => (
                <Carte key={c.id} commande={c} changer={changerStatut} />
              ))}
          </ul>
        </div>
      ))}
    </>
  );
}

function Carte({
  commande: c,
  changer,
}: {
  commande: Commande;
  changer: (commande: Commande, statut: Statut) => Promise<void>;
}) {
  const [envoi, setEnvoi] = useState(false);
  const payee = c.reglement === "en_ligne";

  async function passer(statut: Statut) {
    setEnvoi(true);
    await changer(c, statut);
    setEnvoi(false);
  }

  return (
    <li
      className={`flex flex-col gap-3 rounded-ticket border bg-carte p-5 ${
        c.statut === "nouvelle" ? "border-orange" : "border-encre/12 opacity-65"
      }`}
    >
      <div className="flex items-start justify-between gap-3">
        <p className="font-display text-3xl font-semibold">{c.creneau}</p>
        <span
          className={`rounded-full px-3 py-1 text-sm font-semibold text-encre ${payee ? "bg-orange" : "bg-sable"}`}
        >
          {payee ? "Payée" : "À encaisser"} · {prix(c.total)}
        </span>
      </div>
      <p>
        <strong>
          {c.client_prenom} {c.client_nom}
        </strong>
        <br />
        <a href={`tel:${c.client_telephone}`} className="text-orange-fonce underline">
          {c.client_telephone}
        </a>{" "}
        <span className="text-sm text-encre-pale">{c.reference}</span>
      </p>
      <ul className="border-y border-dashed border-encre/20 py-3">
        {[...c.commande_lignes]
          .sort((a, b) => a.position - b.position)
          .map((l) => (
            <li key={l.id}>
              <strong>
                {l.quantite} × {l.nom}
              </strong>
              {l.detail && <span className="block text-sm text-encre-douce">{l.detail}</span>}
            </li>
          ))}
      </ul>
      {c.note && (
        <p className="rounded-ticket bg-sable px-3 py-2">
          <strong>Note :</strong> {c.note}
        </p>
      )}
      <div className="mt-auto flex flex-wrap items-center gap-2">
        {c.statut === "nouvelle" ? (
          <>
            <button type="button" disabled={envoi} onClick={() => passer("recuperee")} className={`${BOUTON} flex-1`}>
              Récupérée
            </button>
            <button type="button" disabled={envoi} onClick={() => passer("annulee")} className={SECONDAIRE}>
              Annuler
            </button>
          </>
        ) : (
          <>
            <span className="flex-1 font-semibold">
              {c.statut === "recuperee" ? "Récupérée" : "Annulée"}
            </span>
            <button type="button" disabled={envoi} onClick={() => passer("nouvelle")} className={SECONDAIRE}>
              Remettre à préparer
            </button>
          </>
        )}
        {c.stripe_payment_intent && (
          <a
            href={`https://dashboard.stripe.com/payments/${c.stripe_payment_intent}`}
            target="_blank"
            rel="noreferrer"
            className="w-full text-sm text-encre-pale underline"
          >
            Voir le paiement ou rembourser
          </a>
        )}
      </div>
    </li>
  );
}
