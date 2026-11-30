// @ts-nocheck -- lancé par `bun test` (intégré à Bun) : ses types ne sont pas installés dans le site.
import { afterEach, describe, expect, it } from "bun:test";

import { obtenirOffresDuMoment, offresDuMoment } from "./vitrine.api";

import { baseURL } from "@/config/api";

const fetchOrigine = globalThis.fetch;
let appels = [];

function reponse(corps, status = 200) {
  globalThis.fetch = async (url, init) => {
    appels.push({ url: String(url), init });

    return new Response(JSON.stringify(corps), { status });
  };
}
afterEach(() => {
  globalThis.fetch = fetchOrigine;
  appels = [];
});

// Forme de GET /marketing/a-la-une (banc local, 30/11). Données fictives.
const mise = (surcharge = {}) => ({
  id: "mise-1",
  titre: "Week-end Nation",
  phrase: "Sur tout votre panier.",
  image: null,
  illustration: null,
  image_fenetre: null,
  lien: null,
  bouton: "Voir l'offre",
  couleurs: { fond: null, texte: null },
  emplacements: ["OFFERS_BLOCK"],
  debut: null,
  fin: "2026-12-06T23:59:00.000Z",
  en_cours: true,
  offre: {
    type: "PROMO_CODE",
    id: "code-1",
    nom: null,
    pastille: "−10 %",
    code: "ESSAI10",
    minimum: 5000,
    conditions: [
      "Minimum de commande : 5 000 F",
      "Jusqu'au dimanche 6 décembre, 23:59",
    ],
    tout_le_menu: true,
    plats: [],
    categories: [],
    restaurants: [],
  },
  ...surcharge,
});

describe("offres du moment (vitrine)", () => {
  it("lit la vitrine publique, gardée 5 minutes sous l'étiquette vitrine", async () => {
    reponse([mise()]);
    expect(await obtenirOffresDuMoment()).toEqual([mise()]);
    expect(appels[0].url).toBe(`${baseURL}/marketing/a-la-une`);
    expect(appels[0].init.next).toEqual({ revalidate: 300, tags: ["vitrine"] });
    // Sans jeton : la page d'accueil est la même pour tous.
    expect(appels[0].init.headers).toBeUndefined();
  });

  it("masque la section si la route manque (serveur pas encore à jour) ou répond mal", async () => {
    reponse({ message: "Cannot GET" }, 404);
    expect(await obtenirOffresDuMoment()).toEqual([]);
    reponse({ message: "pas de liste" });
    expect(await obtenirOffresDuMoment()).toEqual([]);
  });

  it("ne retient que les offres qui demandent le bloc « Offres du moment »", () => {
    const retenues = offresDuMoment([
      mise({ id: "bloc" }),
      mise({ id: "annonce", offre: null }),
      mise({ id: "banniere", emplacements: ["BANNER"] }),
      mise({ id: "jeu", offre: { ...mise().offre, type: "GAME" } }),
      mise({
        id: "livraison",
        offre: {
          ...mise().offre,
          type: "DELIVERY_OFFER",
          code: null,
          pastille: "Livraison offerte",
        },
      }),
    ]);

    expect(retenues.map((m) => m.id)).toEqual(["bloc", "livraison"]);
  });
});
