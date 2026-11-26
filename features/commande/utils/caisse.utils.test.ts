// @ts-nocheck -- lancé par `bun test` (intégré à Bun) : ses types ne sont pas installés dans le site.
import { describe, expect, it } from "bun:test";

import {
  decisionPaiement,
  ecartMontant,
  ETAPES_CAISSE,
  etapeAccessible,
  etapeMaximale,
  livraisonPrete,
  modeOuvert,
  moyenPaiementRetenu,
  obstacleLivraison,
  panierDeLaCommande,
  signatureCommande,
} from "./caisse.utils";
import { signatureLigne } from "./panier.utils";

import { INSECABLE as _ } from "@/lib/typo";

const PRET = {
  panierPret: true,
  connecte: true,
  livraisonPrete: true,
  avantagesPrets: true,
};

describe("étape la plus avancée", () => {
  it("cinq étapes dans l'ordre de la maquette", () => {
    expect(ETAPES_CAISSE.map((e) => e.libelle)).toEqual([
      "Panier",
      "Connexion",
      "Livraison ou retrait",
      "Avantages",
      "Paiement",
    ]);
  });

  it("s'arrête à la première étape qui n'est pas prête", () => {
    expect(etapeMaximale(PRET)).toBe(5);
    expect(etapeMaximale({ ...PRET, avantagesPrets: false })).toBe(4);
    expect(
      etapeMaximale({ ...PRET, livraisonPrete: false, avantagesPrets: false }),
    ).toBe(3);
    expect(etapeMaximale({ ...PRET, connecte: false })).toBe(2);
    expect(etapeMaximale({ ...PRET, panierPret: false })).toBe(1);
  });

  it("une étape demandée trop loin est ramenée au possible", () => {
    const sansAdresse = { ...PRET, livraisonPrete: false };

    expect(etapeAccessible(5, sansAdresse)).toBe(3);
    expect(etapeAccessible(2, sansAdresse)).toBe(2);
    expect(etapeAccessible(0, PRET)).toBe(1);
    expect(etapeAccessible(Number.NaN, PRET)).toBe(1);
  });
});

describe("livraison ou retrait", () => {
  const adresse = {
    libelle: "Cocody Angré",
    latitude: 5.39,
    longitude: -3.98,
    repere: "",
  };
  const LIVRAISON = {
    mode: "DELIVERY",
    livraisonOuverte: true,
    adresse,
    fraisConnus: true,
    horsMode: [],
    retrait: null,
    heure: null,
  };
  const creneau = new Date(Date.UTC(2026, 9, 5, 18, 15));
  const ouvert = { ouvert: true, absents: [], creneaux: [creneau] };
  const RETRAIT = {
    ...LIVRAISON,
    mode: "PICKUP",
    adresse: null,
    retrait: ouvert,
  };

  it("livraison prête : adresse et frais connus, aucun article à emporter", () => {
    expect(livraisonPrete(LIVRAISON)).toBe(true);
    expect(obstacleLivraison({ ...LIVRAISON, adresse: null })).toBe(
      "Choisissez une adresse de livraison pour continuer.",
    );
    expect(obstacleLivraison({ ...LIVRAISON, fraisConnus: false })).toMatch(
      /frais de livraison/,
    );
    expect(obstacleLivraison({ ...LIVRAISON, horsMode: ["BABATCHÊ"] })).toBe(
      "Passez en retrait ou retirez les articles à emporter pour continuer.",
    );
    expect(obstacleLivraison({ ...LIVRAISON, livraisonOuverte: false })).toBe(
      `La livraison est momentanément indisponible${_}: passez en retrait.`,
    );
  });

  it("retrait prêt : restaurant ouvert qui propose tout, heure parmi les créneaux", () => {
    expect(livraisonPrete(RETRAIT)).toBe(true);
    expect(livraisonPrete({ ...RETRAIT, heure: creneau.toISOString() })).toBe(
      true,
    );
    expect(
      obstacleLivraison({ ...RETRAIT, heure: "2026-10-05T03:00:00.000Z" }),
    ).toBe("Choisissez une heure de retrait pour continuer.");
    expect(obstacleLivraison({ ...RETRAIT, retrait: null })).toBe(
      "Choisissez un restaurant ouvert pour continuer.",
    );
    expect(
      obstacleLivraison({ ...RETRAIT, retrait: { ...ouvert, ouvert: false } }),
    ).toBe(
      `Ce restaurant est fermé en ce moment${_}: choisissez un restaurant ouvert.`,
    );
    expect(
      obstacleLivraison({
        ...RETRAIT,
        retrait: { ...ouvert, absents: ["WINGS"] },
      }),
    ).toBe(`Ce restaurant ne propose pas${_}: WINGS. Choisissez-en un autre.`);
  });
});

describe("commande créée, pas encore payée", () => {
  const ligne = (quantite = 1) => ({
    cle: signatureLigne("box", false, [], []),
    dish_id: "box",
    nom: "BOX",
    image: "",
    prixUnitaire: 5000,
    epice: false,
    options: [],
    supplements: [],
    quantite,
    available_order_types: [],
  });
  const BASE = {
    mode: "DELIVERY",
    lignes: [ligne()],
    adresse: {
      libelle: "Cocody Angré",
      latitude: 5.39,
      longitude: -3.98,
      repere: "Portail bleu",
    },
    restaurantId: null,
    heureRetrait: null,
    code: null,
    points: 0,
    cadeaux: [],
  };

  it("même panier, mêmes choix : même signature (ordre des cadeaux indifférent)", () => {
    const a = { ...BASE, cadeaux: [{ id: "r1" }, { id: "r2", epice: true }] };
    const b = { ...BASE, cadeaux: [{ id: "r2", epice: true }, { id: "r1" }] };

    expect(signatureCommande(a)).toBe(signatureCommande(b));
  });

  it("tout ce qui change le contenu ou le prix change la signature", () => {
    const s = signatureCommande(BASE);

    expect(signatureCommande({ ...BASE, lignes: [ligne(2)] })).not.toBe(s);
    expect(
      signatureCommande({
        ...BASE,
        adresse: { ...BASE.adresse, repere: "Portail vert" },
      }),
    ).not.toBe(s);
    expect(
      signatureCommande({
        ...BASE,
        adresse: { ...BASE.adresse, latitude: 5.4 },
      }),
    ).not.toBe(s);
    expect(signatureCommande({ ...BASE, code: "BIENVENUE" })).not.toBe(s);
    expect(signatureCommande({ ...BASE, points: 120 })).not.toBe(s);
    expect(
      signatureCommande({ ...BASE, cadeaux: [{ id: "r1", epice: true }] }),
    ).not.toBe(
      signatureCommande({ ...BASE, cadeaux: [{ id: "r1", epice: false }] }),
    );
    expect(
      signatureCommande({ ...BASE, mode: "PICKUP", restaurantId: "r" }),
    ).not.toBe(s);
  });

  it("paiement en ligne : signature inchangée (celles déjà gardées restent valables)", () => {
    const s = signatureCommande(BASE);

    // Forme gardée dans le navigateur avant le paiement à la livraison.
    expect(Object.keys(JSON.parse(s))).toEqual([
      "mode",
      "panier",
      "adresse",
      "restaurant",
      "heure",
      "code",
      "points",
      "cadeaux",
    ]);
    expect(signatureCommande({ ...BASE, paiement: "ONLINE" })).toBe(s);
    expect(signatureCommande({ ...BASE, paiement: undefined })).toBe(s);
  });

  it("à la livraison : autre signature, donc la commande en ligne non payée est remplacée", () => {
    const enLigne = signatureCommande(BASE);
    const aLaLivraison = signatureCommande({ ...BASE, paiement: "OFFLINE" });

    expect(aLaLivraison).not.toBe(enLigne);
    expect(JSON.parse(aLaLivraison).paiement).toBe("OFFLINE");
    expect(decisionPaiement({ signature: enLigne }, aLaLivraison)).toBe(
      "remplacer",
    );
    // Même panier : la commande est bien celle du panier (suivi, recette 1).
    expect(panierDeLaCommande(aLaLivraison, BASE.lignes)).toBe(true);
    // Retrait payé au restaurant (26/11, si le back office le permet) :
    // autre signature aussi, la commande en ligne non payée est remplacée.
    const retrait = { ...BASE, mode: "PICKUP", restaurantId: "r" };

    expect(signatureCommande({ ...retrait, paiement: "OFFLINE" })).not.toBe(
      signatureCommande(retrait),
    );
    // En ligne, l'empreinte d'avant : rien n'y est ajouté.
    expect(JSON.parse(signatureCommande(retrait)).paiement).toBeUndefined();
    expect(
      JSON.parse(signatureCommande({ ...retrait, paiement: "ONLINE" }))
        .paiement,
    ).toBeUndefined();
  });

  it("panier de la commande payée sur le suivi : vidé seulement s'il n'a pas changé (recette 1)", () => {
    const s = signatureCommande(BASE);

    expect(panierDeLaCommande(s, [ligne()])).toBe(true);
    // Plat ajouté depuis : ce panier-là reste.
    expect(panierDeLaCommande(s, [ligne(2)])).toBe(false);
    expect(panierDeLaCommande(s, [])).toBe(false);
    expect(panierDeLaCommande("pas du json", [ligne()])).toBe(false);
  });

  it("au clic « Payer » : réutiliser, remplacer ou créer", () => {
    const s = signatureCommande(BASE);

    expect(decisionPaiement(null, s)).toBe("creer");
    expect(
      decisionPaiement({ id: "c1", reference: "ORD-1", signature: s }, s),
    ).toBe("reutiliser");
    expect(
      decisionPaiement(
        { id: "c1", reference: "ORD-1", signature: s },
        signatureCommande({ ...BASE, points: 120 }),
      ),
    ).toBe("remplacer");
  });
});

describe("moyen de paiement", () => {
  it("selon ce que le back office permet pour le mode : les deux, en ligne seulement, à la réception seulement", () => {
    // Les deux : le choix du client, en ligne par défaut.
    expect(moyenPaiementRetenu("OFFLINE", "LES_DEUX")).toBe("OFFLINE");
    expect(moyenPaiementRetenu("ONLINE", "LES_DEUX")).toBe("ONLINE");
    // En ligne seulement (serveur ancien, réglage coupé) : jamais à la réception.
    expect(moyenPaiementRetenu("OFFLINE", "EN_LIGNE")).toBe("ONLINE");
    expect(moyenPaiementRetenu("ONLINE", "EN_LIGNE")).toBe("ONLINE");
    // À la réception seulement : quel que soit le choix gardé.
    expect(moyenPaiementRetenu("ONLINE", "A_LA_RECEPTION")).toBe("OFFLINE");
    expect(moyenPaiementRetenu(undefined, "A_LA_RECEPTION")).toBe("OFFLINE");
    // Valeur inconnue : en ligne.
    expect(moyenPaiementRetenu(undefined, "LES_DEUX")).toBe("ONLINE");
    expect(moyenPaiementRetenu("CASH", "LES_DEUX")).toBe("ONLINE");
  });

  it("mode ouvert : le réglage du type, et pour la livraison la coupure temporaire", () => {
    const modes = (livraison = true, retrait = true) => ({
      DELIVERY: { actif: livraison, paiement: "LES_DEUX", message: null },
      PICKUP: { actif: retrait, paiement: "EN_LIGNE", message: null },
    });

    expect(modeOuvert("DELIVERY", modes(), true)).toBe(true);
    expect(modeOuvert("PICKUP", modes(), true)).toBe(true);
    // Coupure temporaire : la livraison seule.
    expect(modeOuvert("DELIVERY", modes(), false)).toBe(false);
    expect(modeOuvert("PICKUP", modes(), false)).toBe(true);
    // Type retiré au back office.
    expect(modeOuvert("DELIVERY", modes(false), true)).toBe(false);
    expect(modeOuvert("PICKUP", modes(true, false), true)).toBe(false);
  });

  it("retrait retiré au back office : l'étape le dit ; ni livraison ni retrait : rien à choisir", () => {
    const etat = {
      mode: "PICKUP",
      livraisonOuverte: true,
      retraitOuvert: false,
      adresse: null,
      fraisConnus: false,
      horsMode: [],
      retrait: null,
      heure: null,
    };

    expect(obstacleLivraison(etat)).toBe(
      `Le retrait est momentanément indisponible${_}: passez en livraison.`,
    );
    expect(obstacleLivraison({ ...etat, livraisonOuverte: false })).toBe(
      "La commande en ligne est momentanément indisponible.",
    );
    // Retrait ouvert (ou réglage absent) : le contrôle d'avant.
    expect(obstacleLivraison({ ...etat, retraitOuvert: true })).toBe(
      "Choisissez un restaurant ouvert pour continuer.",
    );
    expect(obstacleLivraison({ ...etat, retraitOuvert: undefined })).toBe(
      "Choisissez un restaurant ouvert pour continuer.",
    );
  });
});

/**
 * Revue du 19/10 : à la livraison, la commande part au clic sur « Valider ma
 * commande » ; le montant du serveur n'était jamais comparé au total affiché.
 */
describe("ecartMontant : total enregistré contre total affiché au clic", () => {
  it("écart : les deux montants, celui du serveur arrondi comme l'affichage", () => {
    expect(ecartMontant(9100, 7600)).toEqual({
      affiche: 7600,
      enregistre: 9100,
    });
    expect(ecartMontant(7600.2, 7600)).toEqual({
      affiche: 7600,
      enregistre: 7601,
    });
  });

  it("même total, ou montant illisible : rien", () => {
    expect(ecartMontant(7600, 7600)).toBeNull();
    expect(ecartMontant(7599.5, 7600)).toBeNull();
    expect(ecartMontant(Number.NaN, 7600)).toBeNull();
    expect(ecartMontant(undefined, 7600)).toBeNull();
  });
});
