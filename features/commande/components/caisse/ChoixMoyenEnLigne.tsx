"use client";

import type {
  ITauxFraisPaiement,
  MoyenEnLigne,
} from "../../utils/frais-paiement.utils";

import { fraisPaiement } from "../../utils/frais-paiement.utils";

import { ChoixRadio, GroupeChoix } from "@/components/site/Choix";
import { fcfa } from "@/lib/typo";

/**
 * Choix du moyen avant d'ouvrir la page de paiement Paystack (25/11) : les
 * frais dépendent du moyen, et la page ne propose ensuite que lui.
 */
export function ChoixMoyenEnLigne({
  montant,
  frais,
  moyen,
  prefixe,
  onChange,
}: {
  montant: number;
  frais: ITauxFraisPaiement;
  moyen: MoyenEnLigne;
  /** Préfixe des identifiants (deux groupes peuvent exister dans le site). */
  prefixe: string;
  onChange: (moyen: MoyenEnLigne) => void;
}) {
  const detail = (taux: number, moyens: string) => {
    const f = fraisPaiement(montant, taux);

    return f > 0 ? `${moyens} · ${fcfa(f)} de frais` : moyens;
  };

  return (
    <GroupeChoix legende="Payer avec">
      <ChoixRadio
        checked={moyen === "mobile_money"}
        detail={detail(frais.mobile_money, "Wave, Orange Money, MTN MoMo")}
        id={`${prefixe}-mobile-money`}
        label="Mobile Money"
        name={`${prefixe}-moyen-en-ligne`}
        value="mobile_money"
        onChange={() => onChange("mobile_money")}
      />
      <ChoixRadio
        checked={moyen === "card"}
        detail={detail(frais.carte, "Visa, Mastercard")}
        id={`${prefixe}-carte`}
        label="Carte bancaire"
        name={`${prefixe}-moyen-en-ligne`}
        value="card"
        onChange={() => onChange("card")}
      />
    </GroupeChoix>
  );
}
