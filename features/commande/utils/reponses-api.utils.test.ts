// @ts-nocheck -- lancé par `bun test` (intégré à Bun) : ses types ne sont pas installés dans le site.
import { describe, expect, it } from "bun:test";

import {
  CODE_INCONNU,
  fraisServiceEstimes,
  messageCodeRefuse,
  messageServeur,
  versAdresseEnregistree,
  versConditionsCommande,
  versFrais,
  versItineraire,
  versPlatDetail,
  versReglagesFidelite,
} from "./reponses-api.utils";

describe("versPlatDetail", () => {
  // Forme de GET /dishes/:id sur l'API de test (05/10), réduite.
  const API = {
    id: "939cf341-0067-4860-9944-eb1b92e70e84",
    name: " BOX 2K26 PRO ",
    description: "Burger patron,   1 morceau",
    image: "https://cdn.exemple.test/box.jpg",
    price: 10000,
    promotion_price: 4500,
    is_promotion: true,
    spice_level: "OPTIONAL",
    available_order_types: [],
    excluded_restaurant_ids: ["r9", 3],
    option_groups: [
      {
        id: "g1",
        name: "Sauce",
        description: "Une sauce offerte",
        min_select: 1,
        max_select: 1,
        position: 0,
        items: [
          {
            id: "i1",
            label: "Barbecue",
            price_delta: 0,
            is_default: true,
            available: true,
            position: 0,
          },
        ],
      },
    ],
    dish_supplements: [
      {
        supplement: {
          id: "s1",
          name: "BARBECUE",
          price: 1000,
          image: null,
          available: true,
          category: "FOOD",
          position: 2,
          available_order_types: ["DELIVERY", "PICKUP", "TABLE"],
        },
      },
      {
        supplement: {
          id: "s2",
          name: "COCA",
          price: 1000,
          image: "https://cdn.exemple.test/coca.png",
          available: true,
          category: "DRINK",
          position: 1,
          available_order_types: ["PICKUP"],
        },
      },
      {
        supplement: {
          id: "s2",
          name: "COCA",
          price: 1000,
          available: true,
          category: "DRINK",
        },
      },
      {
        supplement: {
          id: "s3",
          name: "GLACE",
          price: 1500,
          available: false,
          category: "DRINK",
        },
      },
    ],
  };

  it("garde la description des groupes, l'image et la position des suppléments", () => {
    const p = versPlatDetail(API);

    expect(p.groupes[0].description).toBe("Une sauce offerte");
    expect(p.supplements.map((s) => [s.id, s.image, s.position])).toEqual([
      ["s1", null, 2],
      ["s2", "https://cdn.exemple.test/coca.png", 1],
    ]);
  });

  it("garde les règles d'avant : promotion, modes, restaurants exclus, dédoublonnage", () => {
    const p = versPlatDetail(API);

    expect(p.name).toBe("BOX 2K26 PRO");
    expect(p.description).toBe("Burger patron, 1 morceau");
    expect(p.prix).toBe(4500);
    expect(p.prixAvantPromo).toBe(10000);
    expect(p.available_order_types).toEqual(["DELIVERY", "PICKUP", "TABLE"]);
    expect(p.restaurantsExclus).toEqual(["r9"]);
    expect(p.supplements).toHaveLength(2);
  });
});

describe("frais et itinéraire de livraison", () => {
  // Réponse réelle de GET /orders/itineraire-livraison sur l'API de test (05/10).
  const ITINERAIRE = {
    restaurant: {
      id: "cdf609d7-d064-405a-bee4-4abe769f3647",
      name: "CHICKEN NATION ZONE 4",
      latitude: 5.2860442,
      longitude: -3.9737121,
    },
    frais: {
      montant: 3500,
      zone: "10-12.5km de CHICKEN NATION ZONE 4",
      distance: 11,
      distance_exacte: 10.864279046871257,
      distance_source: "VOL_OISEAU_CORRIGE",
      service: "TURBO",
      zone_id: null,
    },
    itineraire: null,
  };

  it("restaurant retenu, frais, distance à une décimale", () => {
    expect(versItineraire(ITINERAIRE)).toEqual({
      ok: true,
      data: {
        restaurant: {
          id: "cdf609d7-d064-405a-bee4-4abe769f3647",
          nom: "CHICKEN NATION ZONE 4",
        },
        frais: {
          montant: 3500,
          montantAvantOffre: null,
          offre: null,
          distanceKm: 11,
        },
        distanceKm: 10.9,
      },
    });
  });

  it("distance du trajet Google quand elle est là", () => {
    const r = versItineraire({
      ...ITINERAIRE,
      itineraire: {
        coordinates: [],
        distanceMeters: 12345,
        durationSeconds: 900,
      },
    });

    expect(r.data.distanceKm).toBe(12.3);
  });

  it("adresse non desservie : message, jamais un montant à 0", () => {
    expect(versItineraire({ ...ITINERAIRE, frais: { montant: null } }).ok).toBe(
      false,
    );
    expect(versFrais({}).message).toBe(
      "Cette adresse n'est pas desservie pour le moment.",
    );
    expect(versItineraire(null).ok).toBe(false);
  });

  it("offre de livraison : prix barré seulement s'il est plus haut", () => {
    expect(
      versFrais({
        montant: 0,
        original_montant: 1500,
        offer_name: "Livraison offerte",
        distance: 3,
      }).data,
    ).toEqual({
      montant: 0,
      montantAvantOffre: 1500,
      offre: "Livraison offerte",
      distanceKm: 3,
    });
  });
});

describe("adresses enregistrées", () => {
  it("reprend titre, adresse et point ; jamais la fiche du client", () => {
    const a = versAdresseEnregistree({
      id: "a1",
      title: " Maison ",
      address: "Cocody,  Angré 8e tranche",
      latitude: 5.39,
      longitude: -3.98,
      customer: { phone: "+2250511223344" },
    });

    expect(a).toEqual({
      id: "a1",
      titre: "Maison",
      libelle: "Cocody, Angré 8e tranche",
      latitude: 5.39,
      longitude: -3.98,
    });
  });

  it("écarte une adresse sans point ou sans texte", () => {
    expect(
      versAdresseEnregistree({
        id: "a",
        address: "Rue",
        latitude: 0,
        longitude: 0,
      }),
    ).toBeNull();
    expect(
      versAdresseEnregistree({
        id: "a",
        address: "",
        latitude: 5,
        longitude: -4,
      }),
    ).toBeNull();
    expect(
      versAdresseEnregistree({ address: "Rue", latitude: 5, longitude: -4 }),
    ).toBeNull();
    expect(
      versAdresseEnregistree({
        id: "a",
        title: "",
        address: "Rue",
        latitude: "5.3",
        longitude: "-4",
      }).titre,
    ).toBe("Adresse");
  });
});

describe("réglages de fidélité", () => {
  it("valeurs de l'API, validité en jours", () => {
    // Réponse réelle de l'API de test (05/10).
    const r = versReglagesFidelite({
      points_per_xof: 0.01,
      points_expiration_days: 365,
      minimum_redemption_points: 100,
      point_value_in_xof: 20,
      max_redemption_pct: 50,
    });

    expect(r).toEqual({
      valeurPoint: 20,
      minimum: 100,
      plafondPct: 50,
      pointsParFranc: 0.01,
      joursValidite: 365,
    });
  });

  it("plafond absent : 50 comme le serveur ; validité illisible : null", () => {
    const r = versReglagesFidelite({ points_per_xof: 0.001 });

    expect(r.plafondPct).toBe(50);
    expect(r.joursValidite).toBeNull();
    expect(versReglagesFidelite(null).pointsParFranc).toBe(0);
  });
});

describe("conditions de la commande", () => {
  // Réponse réelle de l'API de test (05/10) : zones du livreur actives, grille de secours.
  const API = {
    taux_frais_service: 0.01,
    grille_frais: [
      { distance_max_km: 2, montant: 1000 },
      { distance_max_km: 12.5, montant: 3500 },
      { distance_max_km: null, montant: 5000 },
    ],
    grille_frais_appliquee: false,
  };

  // Serveur d'avant le 26/11 : les deux modes proposés, payés en ligne.
  const ANCIENS_MODES = {
    modes: {
      DELIVERY: { actif: true, paiement: "EN_LIGNE", message: null },
      PICKUP: { actif: true, paiement: "EN_LIGNE", message: null },
    },
    reception: "APRES_CONFIRMATION",
  };

  it("grille montrée seulement si elle s'applique", () => {
    expect(versConditionsCommande(API)).toEqual({
      tauxFraisService: 0.01,
      grille: null,
      paiementLivraison: false,
      ...ANCIENS_MODES,
    });
    expect(
      versConditionsCommande({ ...API, grille_frais_appliquee: true }).grille,
    ).toEqual([
      { distanceMaxKm: 2, montant: 1000 },
      { distanceMaxKm: 12.5, montant: 3500 },
      { distanceMaxKm: null, montant: 5000 },
    ]);
  });

  it("ancien serveur ou réponse illisible : tout inconnu", () => {
    expect(versConditionsCommande(null)).toEqual({
      tauxFraisService: null,
      grille: null,
      paiementLivraison: false,
      ...ANCIENS_MODES,
    });
    expect(
      versConditionsCommande({
        taux_frais_service: null,
        grille_frais: [],
        grille_frais_appliquee: true,
      }),
    ).toEqual({
      tauxFraisService: null,
      grille: null,
      paiementLivraison: false,
      ...ANCIENS_MODES,
    });
    expect(
      versConditionsCommande({
        ...API,
        grille_frais_appliquee: true,
        grille_frais: [{ distance_max_km: 2, montant: 0 }],
      }).grille,
    ).toBeNull();
    expect(
      versConditionsCommande({ taux_frais_service: -0.01 }).tauxFraisService,
    ).toBeNull();
  });

  it("paiement à la livraison : seulement s'il est annoncé disponible", () => {
    expect(
      versConditionsCommande({
        ...API,
        paiement_livraison: { disponible: true },
      }).paiementLivraison,
    ).toBe(true);
    expect(
      versConditionsCommande({
        ...API,
        paiement_livraison: { disponible: false },
      }).paiementLivraison,
    ).toBe(false);
    // Serveur plus ancien (champ absent) ou réponse abîmée : option cachée.
    expect(versConditionsCommande(API).paiementLivraison).toBe(false);
    for (const abime of [null, true, "1", [], { disponible: "true" }, {}])
      expect(
        versConditionsCommande({ ...API, paiement_livraison: abime })
          .paiementLivraison,
      ).toBe(false);
  });

  // 26/11, même réglage que l'application : `types` et `reception`.
  it("réglages par mode : lus tels que le serveur les publie", () => {
    const lu = versConditionsCommande({
      ...API,
      paiement_livraison: { disponible: true },
      types: {
        DELIVERY: {
          actif: false,
          paiement: "LES_DEUX",
          message: " Livraison suspendue ce soir. ",
        },
        PICKUP: { actif: true, paiement: "A_LA_RECEPTION", message: null },
        // Sur place : l'application seulement, le site ne le lit pas.
        TABLE: { actif: true, paiement: "EN_LIGNE", message: null },
      },
      reception: "DIRECTE",
    });

    expect(lu.modes).toEqual({
      DELIVERY: {
        actif: false,
        paiement: "LES_DEUX",
        message: "Livraison suspendue ce soir.",
      },
      PICKUP: { actif: true, paiement: "A_LA_RECEPTION", message: null },
    });
    expect(lu.reception).toBe("DIRECTE");
  });

  it("serveur plus ancien : le paiement à la livraison annoncé devient « les deux » pour la livraison", () => {
    const lu = versConditionsCommande({
      ...API,
      paiement_livraison: { disponible: true },
    });

    expect(lu.modes.DELIVERY).toEqual({
      actif: true,
      paiement: "LES_DEUX",
      message: null,
    });
    expect(lu.modes.PICKUP).toEqual({
      actif: true,
      paiement: "EN_LIGNE",
      message: null,
    });
    expect(lu.reception).toBe("APRES_CONFIRMATION");
  });

  it("réglages illisibles : ce que le site faisait avant, jamais un mode fermé par erreur", () => {
    for (const types of [
      null,
      "x",
      [],
      {},
      { DELIVERY: { actif: true, paiement: "LES_DEUX" } },
      {
        DELIVERY: { actif: "1", paiement: "LES_DEUX" },
        PICKUP: { actif: true, paiement: "EN_LIGNE" },
      },
      {
        DELIVERY: { actif: true, paiement: "ESPECES" },
        PICKUP: { actif: true, paiement: "EN_LIGNE" },
      },
    ])
      expect(versConditionsCommande({ ...API, types }).modes).toEqual(
        ANCIENS_MODES.modes,
      );
    for (const reception of [null, "", "directe", 1, {}])
      expect(versConditionsCommande({ ...API, reception }).reception).toBe(
        "APRES_CONFIRMATION",
      );
  });

  it("frais de service : arrondis à la dizaine supérieure, comme le serveur", () => {
    expect(fraisServiceEstimes(13500, 0.01)).toBe(140);
    expect(fraisServiceEstimes(5000, 0.01)).toBe(50);
    expect(fraisServiceEstimes(4500, 0.05)).toBe(230);
    expect(fraisServiceEstimes(0, 0.01)).toBe(0);
    expect(fraisServiceEstimes(13500, null)).toBeNull();
  });
});

describe("messages du serveur (recette 10)", () => {
  const N = "\u00a0";

  it("montants écrits à la française, point final", () => {
    expect(
      messageServeur("Le montant minimum de commande est de 50000 FCFA"),
    ).toBe(`Le montant minimum de commande est de 50${N}000${N}FCFA.`);
    expect(messageServeur("Ce code promo a expiré.")).toBe(
      "Ce code promo a expiré.",
    );
  });

  it("code inconnu (ni code promo ni bon) : message neutre", () => {
    expect(
      messageCodeRefuse(
        { message: "Code promo introuvable", statut: 404 },
        { message: "Code promo invalide ou introuvable", statut: 404 },
      ),
    ).toBe(CODE_INCONNU);
  });

  it("code promo qui existe : sa raison ; bon qui existe : la sienne, avec le bon mot", () => {
    expect(
      messageCodeRefuse(
        {
          message: "Le montant minimum de commande est de 50000 FCFA",
          statut: 400,
        },
        { message: "Code promo invalide ou introuvable", statut: 404 },
      ),
    ).toBe(`Le montant minimum de commande est de 50${N}000${N}FCFA.`);
    expect(
      messageCodeRefuse(
        { message: "Code promo introuvable", statut: 404 },
        { message: "Ce code promo a expiré", statut: 400 },
      ),
    ).toBe("Ce bon d'achat a expiré.");
  });

  it("réseau ou trop de demandes : message tel quel", () => {
    expect(
      messageCodeRefuse({ message: "Le service est indisponible." }, null),
    ).toBe("Le service est indisponible.");
    expect(
      messageCodeRefuse(
        { message: "Code promo introuvable", statut: 404 },
        { message: "Trop de demandes.", statut: 429 },
      ),
    ).toBe("Trop de demandes.");
  });
});
