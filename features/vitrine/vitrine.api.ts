import { cache } from "react";

import { IMiseEnAvant, IOffreDuMoment } from "./vitrine.type";

import { baseURL } from "@/config/api";

/** Étiquette de cache de la vitrine (à passer à `revalidateTag` après un changement au back-office). */
export const ETIQUETTE_VITRINE = "vitrine";
// Court : une offre qui commence ou se termine apparaît ou disparaît vite.
// Attention : une page qui lit la vitrine est revalidée au même rythme.
const REVALIDATION_VITRINE = 300;

/**
 * Lecture par `fetch` natif et non par ak-api-http (lib/api.ts) : cette
 * bibliothèque passe par axios, que Next ne met pas en cache. Sans jeton :
 * la page d'accueil est la même pour tous, on y montre les offres ouvertes à
 * tout le monde. Lève une erreur si la route ne répond pas (serveur pas
 * encore mis à jour : 404).
 */
async function lireVitrine(): Promise<IMiseEnAvant[]> {
  const res = await fetch(`${baseURL}/marketing/a-la-une`, {
    next: { revalidate: REVALIDATION_VITRINE, tags: [ETIQUETTE_VITRINE] },
  });

  if (!res.ok)
    throw new Error(
      `Vitrine illisible : GET /marketing/a-la-une a répondu ${res.status}`,
    );
  const corps = (await res.json()) as unknown;

  if (!Array.isArray(corps))
    throw new Error("Vitrine illisible : réponse sans liste");

  return corps as IMiseEnAvant[];
}

/**
 * Ce que la rangée « Offres du moment » retient de la vitrine : les mises en
 * avant qui annoncent une offre et demandent le bloc « Offres du moment ».
 * Le jeu se joue dans l'application : il n'est pas repris sur le site.
 */
export function offresDuMoment(
  vitrine: readonly IMiseEnAvant[],
): IOffreDuMoment[] {
  return vitrine.filter(
    (mise): mise is IOffreDuMoment =>
      !!mise.offre &&
      mise.offre.type !== "GAME" &&
      mise.emplacements.includes("OFFERS_BLOCK"),
  );
}

/**
 * « Offres du moment » de l'accueil (30/11 : lues dans la vitrine, plus dans
 * l'ancien module « Promotion », dont les remises ne s'appliquaient à aucune
 * commande). Section secondaire : en cas d'échec, liste vide (section masquée)
 * plutôt qu'une page bloquée. C'est aussi le cas tant que la route n'est pas
 * en production.
 */
export const obtenirOffresDuMoment = cache(
  async (): Promise<IOffreDuMoment[]> => {
    try {
      return offresDuMoment(await lireVitrine());
    } catch (erreur) {
      // eslint-disable-next-line no-console -- journal du serveur : section masquée
      console.warn("Offres du moment masquées :", (erreur as Error).message);

      return [];
    }
  },
);
