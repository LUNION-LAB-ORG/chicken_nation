/**
 * VITRINE « À LA UNE » (30/11), telle que la rend `GET /marketing/a-la-une` :
 * les mises en avant réglées au back-office (Marketing, Nouveautés). Chacune
 * désigne une offre qui existe ; le serveur écrit sa pastille, ses conditions
 * et sa date de fin. Le site et l'application lisent la même liste.
 */
export type EmplacementVitrine =
  | "BANNER"
  | "OFFERS_BLOCK"
  | "COUNTDOWN_BAR"
  | "OPENING_POPUP"
  | "DISH_BADGE";

export interface IOffreAffichee {
  type: "PROMO_CODE" | "DELIVERY_OFFER" | "DISH_PROMOTIONS" | "GAME";
  id: string | null;
  nom: string | null;
  /** « −20 % », « Livraison offerte ». */
  pastille: string;
  /** Code à saisir au moment de payer (code promo public seulement). */
  code: string | null;
  minimum: number | null;
  /** Conditions utiles au client, prêtes à afficher. */
  conditions: string[];
  tout_le_menu: boolean;
  plats: string[];
  categories: string[];
  restaurants: string[];
}

export interface IMiseEnAvant {
  id: string;
  titre: string;
  phrase: string | null;
  image: string | null;
  illustration: string | null;
  image_fenetre: string | null;
  lien: string | null;
  bouton: string;
  couleurs: { fond: string | null; texte: string | null };
  emplacements: EmplacementVitrine[];
  debut: string | null;
  fin: string | null;
  en_cours: boolean;
  offre: IOffreAffichee | null;
}

/** Mise en avant de la rangée « Offres du moment » : elle annonce toujours une offre. */
export type IOffreDuMoment = IMiseEnAvant & { offre: IOffreAffichee };
