import type { IOffreDuMoment } from "@/features/vitrine/vitrine.type";

import { RangeeDefilante } from "../RangeeDefilante";

import styles from "./VosAvantages.module.css";

import { typo } from "@/lib/typo";

/**
 * « Offres du moment », rangée compacte dans « Vos avantages ». Depuis le
 * 30/11 elle lit la vitrine « À la une » (`GET /marketing/a-la-une`), la même
 * que l'application : les offres réglées au back-office dans Marketing,
 * Nouveautés, avec leur pastille, leur code et leurs conditions écrits par le
 * serveur. Masquée s'il n'y a aucune offre (route absente d'un serveur pas
 * encore mis à jour comprise). Les couleurs choisies au back-office ne sont
 * pas reprises : la rangée garde celles de la section.
 */
export function OffresDuMoment({
  offres,
}: {
  offres: readonly IOffreDuMoment[];
}) {
  if (offres.length === 0) return null;

  return (
    <div className={styles.offres}>
      <div className={styles.offresTete}>
        <h3 id="offres-du-moment">Offres du moment</h3>
        <p>
          À utiliser sur le site ou dans l&apos;application, selon les
          conditions de chaque offre.
        </p>
      </div>
      <RangeeDefilante
        as="ul"
        className={styles.offresListe}
        colonnes={3}
        libelle="Offres du moment"
      >
        {offres.map((mise) => {
          const { offre } = mise;
          const conditions = offre.code
            ? [
                `Code à saisir au moment de payer : ${offre.code}`,
                ...offre.conditions,
              ]
            : offre.conditions;

          return (
            <li key={mise.id} className={styles.offre}>
              <p className={styles.remise}>{offre.pastille}</p>
              <p className={styles.offreTitre}>{typo(mise.titre)}</p>
              {mise.phrase ? (
                <p className={styles.offreTexte}>{typo(mise.phrase)}</p>
              ) : null}
              {conditions.length > 0 ? (
                <ul className={styles.conditions}>
                  {conditions.map((c) => (
                    <li key={c}>{typo(c)}</li>
                  ))}
                </ul>
              ) : null}
            </li>
          );
        })}
      </RangeeDefilante>
    </div>
  );
}
