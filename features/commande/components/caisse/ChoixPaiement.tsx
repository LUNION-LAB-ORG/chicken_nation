"use client";

import type {
  ModeCommande,
  MoyenPaiement,
  ParcoursReception,
} from "../../types/commande.types";

import {
  DETAIL_PAIEMENT_EN_LIGNE,
  DETAIL_PAIEMENT_EN_LIGNE_PAYSTACK,
  TEXTE_PAIEMENT_EN_LIGNE,
  detailPaiementReception,
  libellePaiementReception,
  textePaiementReception,
} from "./textes-caisse";

import { ChoixRadio, GroupeChoix } from "@/components/site/Choix";

/**
 * Choix du moyen de paiement à l'étape 5, montré quand le back office permet
 * les deux pour le mode : en ligne, ou à la réception (au livreur pour une
 * livraison, au restaurant pour un retrait). La phrase dessous dit ce qui se
 * passe ensuite.
 */
export function ChoixPaiement({
  moyen,
  fournisseur,
  mode = "DELIVERY",
  reception = "APRES_CONFIRMATION",
  onChange,
}: {
  moyen: MoyenPaiement;
  /** Prestataire du paiement en ligne (Paystack ne prend pas Moov Money). */
  fournisseur?: "kkiapay" | "paystack";
  /** Livraison (défaut) ou retrait : dit où le client paie. */
  mode?: ModeCommande;
  /** Directe au restaurant, ou après l'appel du centre d'appels (défaut). */
  reception?: ParcoursReception;
  onChange: (moyen: MoyenPaiement) => void;
}) {
  return (
    <div className="grid gap-2">
      <GroupeChoix legende="Moyen de paiement">
        <ChoixRadio
          checked={moyen === "ONLINE"}
          detail={
            fournisseur === "paystack"
              ? DETAIL_PAIEMENT_EN_LIGNE_PAYSTACK
              : DETAIL_PAIEMENT_EN_LIGNE
          }
          id="paiement-en-ligne"
          label="Payer en ligne"
          name="moyen-paiement"
          value="ONLINE"
          onChange={() => onChange("ONLINE")}
        />
        <ChoixRadio
          checked={moyen === "OFFLINE"}
          detail={detailPaiementReception(mode)}
          id="paiement-livraison"
          label={libellePaiementReception(mode)}
          name="moyen-paiement"
          value="OFFLINE"
          onChange={() => onChange("OFFLINE")}
        />
      </GroupeChoix>
      <p className="text-[13px] leading-[1.45] text-encre-doux">
        {moyen === "OFFLINE"
          ? textePaiementReception(mode, reception)
          : TEXTE_PAIEMENT_EN_LIGNE}
      </p>
    </div>
  );
}
