/**
 * FRAIS DE PAIEMENT PAYSTACK (25/11). Avec Paystack, le client paie sa
 * commande plus des frais qui dépendent du moyen choisi (Mobile Money ou
 * carte). Les taux viennent du serveur (réglés au back office) ; le montant
 * exact est recalculé par le serveur au lancement du paiement.
 */
export type MoyenEnLigne = "mobile_money" | "card";

export interface ITauxFraisPaiement {
  mobile_money: number;
  carte: number;
}

/**
 * Frais ajoutés au montant, calculés en entiers (même règle que le serveur).
 * Paystack prend son pourcentage sur le total débité : le client paie
 * commande / (1 − taux), au franc supérieur, pour que le restaurant reçoive
 * au moins la commande.
 */
export function fraisPaiement(montant: number, tauxPourCent: number): number {
  const m = Math.round(montant);

  if (!Number.isFinite(m) || m <= 0) return 0;
  if (!Number.isFinite(tauxPourCent) || tauxPourCent <= 0) return 0;
  const centiemes = Math.round(tauxPourCent * 100);

  if (centiemes >= 10_000) return 0;
  const reste = 10_000 - centiemes;

  return Math.floor((m * 10_000 + reste - 1) / reste) - m;
}

export function tauxDuMoyen(
  frais: ITauxFraisPaiement | null | undefined,
  moyen: MoyenEnLigne,
): number {
  if (!frais) return 0;

  return moyen === "card" ? frais.carte : frais.mobile_money;
}

/** Taux lus dans une réponse du serveur ; null s'ils sont absents. */
export function versTauxFrais(brut: unknown): ITauxFraisPaiement | null {
  const x = brut as { mobile_money?: unknown; carte?: unknown } | null;
  const mm = Number(x?.mobile_money);
  const carte = Number(x?.carte);

  if (!x || !Number.isFinite(mm) || !Number.isFinite(carte)) return null;

  return { mobile_money: mm, carte };
}
