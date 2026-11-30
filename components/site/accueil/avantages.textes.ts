import type { IConfigFidelite } from "@/features/fidelite/fidelite.api";

import { fcfa, INSECABLE, nombre, pluriel } from "@/lib/typo";

/**
 * Textes de « Vos avantages » (retouche 2). Chaque chiffre vient de
 * `GET /fidelity/loyalty/config` : aucun n'est écrit en dur. Les textes des
 * offres du moment sont écrits par le serveur (vitrine « À la une », 30/11).
 */

/** 50 → « 50 % », 12.5 → « 12,5 % ». */
export const pourcentage = (n: number) =>
  `${String(n).replace(".", ",")}${INSECABLE}%`;

/** Les trois chiffres-clés des points. */
export function chiffresPoints(config: IConfigFidelite) {
  return [
    {
      fort: `1${INSECABLE}point`,
      texte: `par tranche de ${fcfa(config.tranche)} de plats, hors livraison`,
    },
    {
      fort: fcfa(config.valeurPoint),
      texte: `de réduction par point, dès ${pluriel(config.minimumPoints, "point", "points")}`,
    },
    {
      fort: pourcentage(config.plafondPct),
      texte: "du prix des plats payable en points, au plus",
    },
  ];
}

/** Règles d'usage des points, sous les chiffres-clés. */
export function reglesPoints(config: IConfigFidelite) {
  return `Points valables ${pluriel(config.joursValidite, "jour", "jours")}. Points ou code promo${INSECABLE}: un seul des deux par commande. Codes promo et bons d'achat se saisissent au moment de payer, sur le site comme dans l'application. Les commandes au téléphone ou payées en espèces ne rapportent pas de points.`;
}

/** Seuils et cadeaux des niveaux (le « 1er janvier » est ajouté au rendu). */
export function texteNiveaux(config: IConfigFidelite) {
  const seuils = `VIP à ${pluriel(config.seuilVip, "point", "points")} gagnés dans l'année, VVIP à ${nombre(config.seuilVvip)}.`;
  const bonus =
    config.bonusVip > 0 || config.bonusVvip > 0
      ? ` ${pluriel(config.bonusVip, "point offert", "points offerts")} en passant VIP, ${nombre(config.bonusVvip)} en passant VVIP.`
      : "";

  return `${seuils}${bonus}`;
}
