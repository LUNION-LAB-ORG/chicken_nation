"use client";

import type {
  IClient,
  IConfigPaiement,
  ICreationCommande,
  IDisponibilitePaiement,
  ILignePanier,
  MoyenPaiement,
  PaiementMode,
  ParcoursReception,
} from "../../types/commande.types";
import type { IEcartPoints } from "../../utils/memoire-navigateur.utils";
import type { ReactNode } from "react";

import { useEffect, useRef, useState } from "react";

import {
  annulerCommandeAction,
  creerCommandeAction,
  disponibilitePaiementAction,
  obtenirCommandeAction,
} from "../../actions/commande.action";
import { usePaiementCommande } from "../../hooks/usePaiementCommande";
import { articleDeLigne } from "../../utils/analytique.utils";
import {
  decisionPaiement,
  ecartMontant,
  signatureCommande,
} from "../../utils/caisse.utils";
import { messageErreurAction } from "../../utils/erreur-action.utils";
import {
  fraisPaiement,
  type MoyenEnLigne,
  tauxDuMoyen,
} from "../../utils/frais-paiement.utils";
import {
  etatPaiement,
  lireCommandeEnAttente,
  lireMarquePaiement,
  noterCommandeEnAttente,
  noterCommandeEnvoyee,
  noterEcartMontant,
  noterEcartPoints,
  oublierCommandeEnAttente,
  oublierEcartPoints,
  oublierPanierCommande,
  sauverPanierCommande,
} from "../../utils/memoire-navigateur.utils";
import { aPayer } from "../../utils/statut.utils";

import { ChoixMoyenEnLigne } from "./ChoixMoyenEnLigne";
import { ChoixPaiement } from "./ChoixPaiement";
import { classePanneau, ErreurEtape, TitreEtape } from "./EtapePanier";
import {
  detailPaiementReception,
  libelleValidation,
  lieuPaiementCommence,
  lieuPaiementReception,
  MOYENS_EN_LIGNE,
  TEXTE_PAIEMENT_EN_LIGNE,
  textePaiementReception,
  titrePaiementReception,
} from "./textes-caisse";

import { Bouton } from "@/components/site/Bouton";
import { Lien } from "@/components/site/Lien";
import { evenementCommerce } from "@/lib/analytique";
import { fcfa, INSECABLE, TELEPHONE, telLien } from "@/lib/typo";

/** Commande créée par cette étape, pas encore payée. */
interface ICommandeOuverte {
  id: string;
  reference: string;
  /** Total enregistré par le serveur : c'est lui qui est débité. */
  montant: number;
  paiement: IConfigPaiement | null;
  signature: string;
}

type Fenetre = Window & {
  addKkiapayCloseListener?: (rappel: () => void) => void;
};

/** Une ligne du résumé : choix fait, détail, lien pour le modifier. */
export interface ILigneResume {
  titre: ReactNode;
  detail: string;
  modifier?: { libelle: string; etape: 1 | 3 | 4 };
}

/**
 * Étape 5, le paiement (plan, section 4.4 ; maquette, JS 1201-1219) :
 *
 *  1. KKiaPay se charge dès l'arrivée sur l'étape ; « Payer » reste
 *     désactivé tant qu'il n'est pas prêt (sinon fenêtre vide).
 *  2. Au clic, la commande est créée (canal web), sauf si ce navigateur en a
 *     déjà une non payée pour le MÊME contenu (cet onglet ou un autre) :
 *     c'est alors celle-ci qui est payée (aucune seconde commande). Contenu changé : l'ancienne est
 *     annulée avant d'en créer une nouvelle (règle du site).
 *  3. Le module s'ouvre avec le montant renvoyé par le serveur.
 *  4. Succès : panier vidé, suivi de la commande. Fermeture ou échec : on
 *     reste ici, « Payer » rouvre la même commande.
 *  5. Module impossible à ouvrir, ou paiement en ligne indisponible : la
 *     page de suivi prend le relais avec son bouton « Payer ».
 *  6. Points accordés plus faibles que l'estimation : le client le voit
 *     AVANT de payer.
 *
 * À la réception (au livreur pour une livraison, au restaurant pour un
 * retrait, quand le back office le permet pour ce mode) : rien ne se paie
 * ici. Au clic « Valider ma commande », une commande en ligne non payée de ce
 * navigateur est traitée comme ci-dessus (payée : suivi ; payable : annulée,
 * après l'avertissement si un paiement a été commencé, même dans cette page),
 * puis la commande est créée et le suivi l'annonce. Selon le réglage du back
 * office (26/11), elle part directement au restaurant, ou arrive dans « À
 * relancer » : le centre d'appels appelle alors pour la confirmer.
 */
export function EtapePaiement({
  client,
  creation,
  aCommander,
  totalEstime,
  pointsRetenus,
  remiseDesPoints,
  resume,
  pretAPayer,
  verifier,
  paiement,
  reception = "APRES_CONFIRMATION",
  onMoyen,
  onAller,
  onPaye,
  onRelais,
  onEnvoyee,
  onRefus,
  pied,
}: {
  client: IClient;
  /** Ce qui sera envoyé à la création (`paiement` : moyen retenu). */
  creation: ICreationCommande;
  aCommander: ILignePanier[];
  totalEstime: number;
  pointsRetenus: number;
  remiseDesPoints: number;
  resume: ILigneResume[];
  /** Rien n'est en cours de calcul (frais, relecture du panier). */
  pretAPayer: boolean;
  /** Contrôle des étapes avant de créer : faux si une étape bloque (la caisse y mène). */
  verifier: () => boolean;
  /**
   * Ce que le back office permet pour ce mode (26/11) : en ligne seulement,
   * à la réception seulement (au livreur, au restaurant), ou les deux, et le
   * choix s'affiche alors.
   */
  paiement: PaiementMode;
  /** Commande à payer à la réception : directe au restaurant, ou après l'appel (défaut). */
  reception?: ParcoursReception;
  onMoyen: (moyen: MoyenPaiement) => void;
  onAller: (etape: 1 | 3 | 4) => void;
  /** Commande payée : panier vidé, suivi. */
  onPaye: (id: string) => void;
  /** Le suivi prend le relais (module indisponible). */
  onRelais: (id: string) => void;
  /** Commande à payer à la livraison envoyée : panier vidé, suivi. */
  onEnvoyee: (id: string) => void;
  /** Création refusée : points ou cadeaux à relire. */
  onRefus: () => void;
  /** Pied de l'étape ; `pleineLargeur` : le libellé du bouton dit déjà le montant. */
  pied: (bouton: ReactNode, pleineLargeur: boolean) => ReactNode;
}) {
  const [ouverte, setOuverte] = useState<ICommandeOuverte | null>(null);
  // « ferme » : module fermé sans paiement (ou paiement refusé).
  const [etat, setEtat] = useState<"libre" | "creation" | "ferme">("libre");
  const [erreur, setErreur] = useState<string | null>(null);
  const [ecart, setEcart] = useState<IEcartPoints | null>(null);
  /**
   * Commande non payée dont le module a été ouvert ailleurs (autre onglet,
   * page rechargée au retour de Mobile Money) il y a moins de 15 min : le
   * client est prévenu avant de la payer de nouveau ou de la remplacer.
   * `confirmation` : succès déjà annoncé, on ne paie pas de nouveau.
   * `aLaLivraison` : moyen choisi quand l'avertissement a été donné ; il ne
   * vaut que pour ce moyen. `ici` : paiement commencé dans cette page (le
   * texte ne parle alors ni d'un autre onglet ni d'une visite précédente).
   */
  const [averti, setAverti] = useState<{
    id: string;
    reference: string;
    confirmation: boolean;
    aLaLivraison: boolean;
    ici: boolean;
  } | null>(null);
  const succes = useRef(false);
  // Commandes dont le module a été ouvert dans cette page : leur marque
  // « paiement commencé » vient de nous, pas d'une visite précédente.
  const ouvertesIci = useRef(new Set<string>());
  const ouverteRef = useRef(ouverte);

  ouverteRef.current = ouverte;
  const bouton = useRef<HTMLButtonElement>(null);

  const signature = signatureCommande(creation);
  const aLaLivraison = creation.paiement === "OFFLINE";
  // La commande ouverte vaut pour ce contenu seulement (et le paiement en
  // ligne : à la livraison, l'empreinte n'est jamais la même).
  const courante = ouverte && ouverte.signature === signature ? ouverte : null;

  // Paiement en ligne (25/11) : réglé au back office (coupé, KKiaPay ou
  // Paystack ; avec Paystack, restaurant dont le compte est prêt). En
  // livraison, le restaurant n'est connu qu'à la création : le serveur tranche.
  const [disponibilite, setDisponibilite] =
    useState<IDisponibilitePaiement | null>(null);
  const restaurantPaiement =
    creation.mode === "PICKUP" ? creation.restaurantId : null;

  useEffect(() => {
    let actif = true;

    void disponibilitePaiementAction(restaurantPaiement).then((d) => {
      if (actif) setDisponibilite(d);
    });

    return () => {
      actif = false;
    };
  }, [restaurantPaiement]);
  const enLigneCoupe = !aLaLivraison && disponibilite?.disponible === false;
  const fournisseurEnLigne = disponibilite?.fournisseur ?? "kkiapay";
  const [moyenEnLigne, setMoyenEnLigne] =
    useState<MoyenEnLigne>("mobile_money");

  const { pret, erreurChargement, reessayer, payer, echec, marque } =
    usePaiementCommande({
      reference: courante?.reference ?? null,
      client,
      fournisseur:
        courante?.paiement?.fournisseur ?? disponibilite?.fournisseur,
      apresSucces: () => {
        succes.current = true;
        const c = ouverteRef.current;

        if (c) onPaye(c.id);
      },
      apresEchec: () => setEtat("ferme"),
    });

  // Fermeture du module sans payer (k.js, addKkiapayCloseListener) : on le
  // dit, et le focus revient sur « Payer ».
  useEffect(() => {
    if (!pret) return;
    const w = window as Fenetre;

    w.addKkiapayCloseListener?.(() => {
      if (succes.current) return;
      setEtat("ferme");
      bouton.current?.focus();
    });

    return () => w.addKkiapayCloseListener?.(() => {});
  }, [pret]);

  // Retour sur l'onglet (application Mobile Money) : la commande a peut-être
  // été payée sans que le module le dise.
  useEffect(() => {
    if (!courante) return;
    const relire = async () => {
      if (document.visibilityState !== "visible") return;
      try {
        const res = await obtenirCommandeAction(courante.id);

        if (res.ok && res.data.commande.paied) onPaye(courante.id);
      } catch {
        /* réseau : le prochain retour relira */
      }
    };

    document.addEventListener("visibilitychange", relire);

    return () => document.removeEventListener("visibilitychange", relire);
  }, [courante?.id]);

  /**
   * Commande à payer à la livraison créée : rien à payer dans le navigateur
   * (ni commande en attente, ni marque de paiement). Les points accordés plus
   * faibles que prévu, et un total enregistré différent du total affiché au
   * clic, sont notés sans s'arrêter, la commande est partie : le suivi le
   * dit, avec « Modifier ma commande ».
   */
  const envoyee = (c: {
    id: string;
    reference: string;
    montant: number;
    remise: number;
  }) => {
    // Gardé le temps de l'onglet : « Modifier ma commande » du suivi le remet.
    sauverPanierCommande(c.id, aCommander);
    if (pointsRetenus > 0 && c.remise < remiseDesPoints)
      noterEcartPoints(c.id, { estimee: remiseDesPoints, accordee: c.remise });
    const ecartTotal = ecartMontant(c.montant, totalEstime);

    if (ecartTotal) noterEcartMontant(c.id, ecartTotal);
    noterCommandeEnvoyee(c.reference);
    onEnvoyee(c.id);
  };

  const lancer = async () => {
    if (etat === "creation") return;
    if (!verifier()) return;
    setErreur(null);
    setEtat("creation");
    // Mesure d'audience (GA4) : moyen de paiement choisi, au clic.
    evenementCommerce(
      "add_payment_info",
      aCommander.map((l) => articleDeLigne(l)),
      { payment_type: aLaLivraison ? "a_la_livraison" : "en_ligne" },
    );
    try {
      let commande: ICommandeOuverte | null = null;
      // Commande non payée de ce client, créée ici ou dans un autre onglet.
      const attente = lireCommandeEnAttente(client.id);
      const decision = decisionPaiement(attente, signature);

      // Paiement commencé hors de cette page : rouvrir ou remplacer la
      // commande sans prévenir pouvait faire payer deux fois. Premier clic :
      // l'avertissement ; second clic : on continue (sauf succès annoncé).
      // À la livraison, même si le module a été ouvert dans cette page : un
      // paiement Mobile Money encore en cours, plus une commande à la
      // livraison, donneraient deux commandes vivantes.
      if (
        attente &&
        decision !== "creer" &&
        (aLaLivraison || !ouvertesIci.current.has(attente.reference))
      ) {
        const tentative = etatPaiement(
          lireMarquePaiement(attente.reference),
          Date.now(),
        );
        const confirme =
          tentative === "commence" &&
          averti?.reference === attente.reference &&
          averti.aLaLivraison === aLaLivraison;

        if (tentative !== "libre" && !confirme) {
          const lue = await obtenirCommandeAction(attente.id);

          if (lue.ok && lue.data.commande.paied) return onPaye(attente.id);
          if (lue.ok && aPayer(lue.data.commande)) {
            setAverti({
              id: attente.id,
              reference: attente.reference,
              confirmation: tentative !== "commence",
              aLaLivraison,
              ici: ouvertesIci.current.has(attente.reference),
            });

            return setEtat("libre");
          }
        }
      }
      setAverti(null);

      if (attente && decision !== "creer") {
        const lue = await obtenirCommandeAction(attente.id);

        if (lue.ok && lue.data.commande.paied) return onPaye(attente.id);
        const payable = lue.ok && aPayer(lue.data.commande);

        if (payable && decision === "reutiliser") {
          commande = {
            id: attente.id,
            reference: attente.reference,
            montant: lue.data.commande.amount,
            paiement: lue.data.paiement,
            signature,
          };
        } else if (payable) {
          // Contenu changé : la commande non payée est annulée (bon, code et
          // cadeaux rendus par le serveur) avant d'en créer une nouvelle.
          const annulee = await annulerCommandeAction(attente.id);

          if (!annulee.ok) {
            const relue = await obtenirCommandeAction(attente.id);

            if (relue.ok && relue.data.commande.paied)
              return onPaye(attente.id);
            setErreur(annulee.message);

            return setEtat("libre");
          }
          oublierPanierCommande(attente.id);
          oublierEcartPoints(attente.id);
          oublierCommandeEnAttente();
        } else {
          // Annulée ailleurs, illisible, ou d'un autre compte : on l'oublie.
          oublierCommandeEnAttente();
        }
      }

      if (!commande) {
        const res = await creerCommandeAction(creation);

        if (!res.ok) {
          onRefus();
          setErreur(res.message);

          return setEtat("libre");
        }
        if (aLaLivraison) return envoyee(res.data);
        noterCommandeEnAttente({
          id: res.data.id,
          reference: res.data.reference,
          signature,
          client: client.id,
        });
        // Gardé le temps de l'onglet : « Modifier ma commande » du suivi le remet.
        sauverPanierCommande(res.data.id, aCommander);
        commande = {
          id: res.data.id,
          reference: res.data.reference,
          montant: res.data.montant,
          paiement: res.data.paiement,
          signature,
        };
        setOuverte(commande);
        if (pointsRetenus > 0 && res.data.remise < remiseDesPoints) {
          const e = { estimee: remiseDesPoints, accordee: res.data.remise };

          noterEcartPoints(res.data.id, e);
          setEcart(e);

          // Le client voit la remise réelle avant de payer.
          return setEtat("libre");
        }
      }
      setOuverte(commande);
      if (!commande.paiement) return onRelais(commande.id);
      succes.current = false;
      const ouvert = payer(
        {
          id: commande.id,
          reference: commande.reference,
          amount: commande.montant,
        },
        commande.paiement,
        moyenEnLigne,
      );

      if (!ouvert) return onRelais(commande.id);
      ouvertesIci.current.add(commande.reference);
      // Le module couvre la page : rien d'autre à bloquer.
      setEtat("libre");
    } catch (e) {
      setErreur(messageErreurAction(e));
      setEtat("libre");
    }
  };

  const montant = courante ? Math.ceil(courante.montant) : totalEstime;
  // Paystack : frais du moyen choisi, ajoutés au montant payé (25/11).
  const tauxFrais =
    !aLaLivraison && fournisseurEnLigne === "paystack" && !enLigneCoupe
      ? (courante?.paiement?.frais ?? disponibilite?.frais ?? null)
      : null;
  const fraisEnLigne = fraisPaiement(
    montant,
    tauxDuMoyen(tauxFrais, moyenEnLigne),
  );
  const aPayerEnLigne = montant + fraisEnLigne;
  const occupe = etat === "creation";
  // Paiement commencé lors d'une visite précédente (page rechargée, onglet
  // rouvert) : il a pu aboutir sans qu'on le sache.
  const commence =
    !!courante &&
    !ouvertesIci.current.has(courante.reference) &&
    !occupe &&
    etatPaiement(marque, Date.now()) === "commence";

  const libelle = aLaLivraison
    ? libelleValidation(occupe)
    : erreurChargement
      ? `Payer ${fcfa(aPayerEnLigne)}`
      : !pret
        ? "Préparation du paiement…"
        : etat === "creation"
          ? "Création de la commande…"
          : `Payer ${fcfa(aPayerEnLigne)}`;
  // Messages du paiement en ligne : sans objet à la livraison.
  const enLigne = !aLaLivraison;
  const avertiIci =
    averti && averti.aLaLivraison === aLaLivraison ? averti : null;

  const changerMoyen = (moyen: MoyenPaiement) => {
    setErreur(null);
    onMoyen(moyen);
  };

  return (
    <>
      <section aria-labelledby="t-etape" className={classePanneau}>
        <TitreEtape>Paiement</TitreEtape>
        <div className="grid gap-2.5">
          {resume.map((r, i) => (
            <div
              key={i}
              className="flex flex-wrap items-start justify-between gap-x-3 gap-y-1 rounded-carte bg-surface px-3.5 py-3 text-sm"
            >
              <p className="min-w-0">
                {r.titre}
                <span className="block text-[12.5px] text-encre-doux [overflow-wrap:anywhere]">
                  {r.detail}
                </span>
              </p>
              {r.modifier ? (
                <Lien
                  className="text-[13px]"
                  onClick={() => onAller(r.modifier!.etape)}
                >
                  {r.modifier.libelle}
                </Lien>
              ) : null}
            </div>
          ))}
        </div>
        {paiement === "LES_DEUX" ? (
          <>
            <ChoixPaiement
              fournisseur={fournisseurEnLigne}
              mode={creation.mode}
              moyen={aLaLivraison ? "OFFLINE" : "ONLINE"}
              reception={reception}
              onChange={changerMoyen}
            />
            {tauxFrais ? (
              <ChoixMoyenEnLigne
                frais={tauxFrais}
                montant={montant}
                moyen={moyenEnLigne}
                prefixe="caisse"
                onChange={setMoyenEnLigne}
              />
            ) : null}
          </>
        ) : paiement === "A_LA_RECEPTION" ? (
          // Seul moyen permis pour ce mode : rien à choisir, on le dit.
          <div className="grid gap-2">
            <p className="text-base font-bold">
              {titrePaiementReception(creation.mode)}
            </p>
            <p className="text-sm">{detailPaiementReception(creation.mode)}</p>
            <p className="text-[13px] leading-[1.45] text-encre-doux">
              {textePaiementReception(creation.mode, reception)}
            </p>
          </div>
        ) : (
          <>
            <div className="grid gap-2">
              <p className="text-base font-bold">
                Paiement en ligne avec{" "}
                {fournisseurEnLigne === "paystack" ? "Paystack" : "KKiaPay"}
              </p>
              {tauxFrais ? (
                <ChoixMoyenEnLigne
                  frais={tauxFrais}
                  montant={montant}
                  moyen={moyenEnLigne}
                  prefixe="caisse"
                  onChange={setMoyenEnLigne}
                />
              ) : (
                <ul className="flex list-none flex-wrap gap-1.5">
                  {MOYENS_EN_LIGNE[fournisseurEnLigne].map((m) => (
                    <li
                      key={m}
                      className="rounded-pilule border border-trait bg-surface px-3 py-1 text-[13px] font-semibold"
                    >
                      {m}
                    </li>
                  ))}
                </ul>
              )}
            </div>
            <p className="text-[13px] leading-[1.45] text-encre-doux">
              {TEXTE_PAIEMENT_EN_LIGNE}
            </p>
          </>
        )}
        {ecart && courante ? (
          <p
            className="rounded-carte bg-jaune-pale px-3.5 py-3 text-sm leading-[1.45]"
            role="status"
          >
            {ecart.accordee > 0
              ? `Vos points donnent une remise de ${fcfa(ecart.accordee)}, et non ${fcfa(ecart.estimee)} comme estimé.`
              : "Vos points n'ont pas pu être utilisés sur cette commande."}{" "}
            Le total à payer est de {fcfa(montant)}. Vous pouvez payer, ou{" "}
            <Lien className="min-h-0" onClick={() => onAller(4)}>
              changer vos points
            </Lien>
            .
          </p>
        ) : null}
        {courante && !ecart && courante.montant !== totalEstime ? (
          <p className="text-[13px] leading-[1.45] text-encre-doux">
            Montant enregistré pour cette commande{INSECABLE}: {fcfa(montant)}.
          </p>
        ) : null}
        {avertiIci?.aLaLivraison ? (
          <p
            className="rounded-carte bg-jaune-pale px-3.5 py-3 text-sm leading-[1.45]"
            role="status"
          >
            {avertiIci.confirmation ? (
              <>
                Le paiement en ligne de la commande{" "}
                <span className="whitespace-nowrap">{avertiIci.reference}</span>{" "}
                a été accepté et attend sa confirmation. Ne passez pas une
                seconde commande{INSECABLE}:{" "}
                <Lien
                  className="min-h-0"
                  href={`/fr/commander/${avertiIci.id}`}
                >
                  suivez la commande
                </Lien>
                .
              </>
            ) : (
              <>
                Un paiement en ligne a déjà été commencé pour la commande{" "}
                <span className="whitespace-nowrap">{avertiIci.reference}</span>
                {lieuPaiementCommence(avertiIci.ici)}. Si vous avez été débité,
                ne passez pas une seconde commande{INSECABLE}: appelez le{" "}
                <a
                  className="font-semibold whitespace-nowrap underline"
                  href={telLien()}
                >
                  {TELEPHONE.replace(/ /g, INSECABLE)}
                </a>
                . Sinon, appuyez de nouveau sur «{INSECABLE}Valider ma commande
                {INSECABLE}»{INSECABLE}: la commande en ligne sera annulée.
              </>
            )}
          </p>
        ) : avertiIci ? (
          <p
            className="rounded-carte bg-jaune-pale px-3.5 py-3 text-sm leading-[1.45]"
            role="status"
          >
            {avertiIci.confirmation ? (
              <>
                Le paiement de la commande{" "}
                <span className="whitespace-nowrap">{avertiIci.reference}</span>{" "}
                a été accepté et attend sa confirmation. Ne payez pas une
                seconde fois{INSECABLE}:{" "}
                <Lien
                  className="min-h-0"
                  href={`/fr/commander/${avertiIci.id}`}
                >
                  suivez la commande
                </Lien>
                .
              </>
            ) : (
              <>
                Un paiement a déjà été commencé pour la commande{" "}
                <span className="whitespace-nowrap">{avertiIci.reference}</span>
                , dans un autre onglet ou avant de quitter la page. Si vous avez
                été débité, ne payez pas une seconde fois{INSECABLE}: appelez le{" "}
                <a
                  className="font-semibold whitespace-nowrap underline"
                  href={telLien()}
                >
                  {TELEPHONE.replace(/ /g, INSECABLE)}
                </a>
                . Sinon, appuyez de nouveau sur «{INSECABLE}Payer{INSECABLE}».
              </>
            )}
          </p>
        ) : null}
        {enLigne && commence ? (
          <p className="rounded-carte bg-jaune-pale px-3.5 py-3 text-sm leading-[1.45]">
            Un paiement a déjà été commencé pour cette commande. Si vous avez
            été débité, ne payez pas une seconde fois{INSECABLE}: appelez le{" "}
            <a
              className="font-semibold whitespace-nowrap underline"
              href={telLien()}
            >
              {TELEPHONE.replace(/ /g, INSECABLE)}
            </a>
            .
          </p>
        ) : null}
        {enLigne && etat === "ferme" ? (
          <p
            className="rounded-carte bg-jaune-pale px-3.5 py-3 text-sm leading-[1.45] font-semibold"
            role="status"
          >
            {echec ? "Le paiement n'a pas abouti." : "Paiement non terminé."}{" "}
            Vous pouvez réessayer{INSECABLE}: c&apos;est la même commande qui
            sera payée.
          </p>
        ) : null}
        {enLigneCoupe ? (
          <p
            className="rounded-carte bg-jaune-pale px-3.5 py-3 text-sm leading-[1.45] font-semibold"
            role="status"
          >
            {disponibilite?.message ??
              "Le paiement en ligne est momentanément indisponible."}
            {paiement === "LES_DEUX"
              ? ` Vous pouvez payer ${lieuPaiementReception(creation.mode)}.`
              : ""}
          </p>
        ) : null}
        {enLigne && erreurChargement ? (
          <div
            className="flex flex-wrap items-center gap-x-3 gap-y-1"
            role="alert"
          >
            <p className="text-sm font-semibold text-rouge">
              Le module de paiement n&apos;a pas pu se charger.
            </p>
            <Lien onClick={reessayer}>Réessayer</Lien>
          </div>
        ) : null}
      </section>
      <ErreurEtape message={erreur} />
      {pied(
        <Bouton
          ref={bouton}
          bloc
          aria-busy={occupe || undefined}
          // aria-disabled pendant la création : un bouton désactivé sous le
          // focus le perd (retour en haut de page au clavier).
          aria-disabled={occupe || undefined}
          className="gap-1.5 px-4 min-[1000px]:w-auto"
          // À la livraison, l'état du module de paiement ne compte pas.
          disabled={
            aLaLivraison
              ? !pretAPayer
              : !pret || !pretAPayer || erreurChargement || enLigneCoupe
          }
          icone={aLaLivraison ? "coche" : "cadenas"}
          // Le total reste visible à côté : sous 420 px, « Valider » suffit.
          libelleCourt={
            aLaLivraison ? (occupe ? "Envoi…" : "Valider") : undefined
          }
          taille="grand"
          onClick={lancer}
        >
          {libelle}
        </Bouton>,
        // À la livraison, le libellé ne dit pas le montant : le total reste visible.
        !aLaLivraison,
      )}
    </>
  );
}
