import { setRequestLocale } from "next-intl/server";

import { pageMetadata } from "../../meta";

import { Ancre } from "@/components/site/Ancre";
import { Encadre, TexteLong } from "@/components/site/TexteLong";
import { INSECABLE, TELEPHONE, telLien } from "@/lib/typo";

export const metadata = pageMetadata({
  chemin: "/deletion-of-account",
  titre: "Supprimer mon compte livreur",
  description:
    "Comment supprimer votre compte livreur Chicken Nation Deli, ce qui est effacé au bout de 90 jours et ce qui est conservé.",
});

/**
 * SUPPRESSION DU COMPTE LIVREUR (appli `com.chickennation.deli`).
 *
 * ⚠️ Adresse déclarée dans la Play Console de l'appli livreur (section
 * « Sécurité des données »). Ne pas la renommer sans changer la fiche.
 * La page du compte CLIENT est `/fr/request/deletion-of-delivery-account`.
 *
 * ⚠️ Le texte décrit ce que le code fait VRAIMENT : demande depuis Réglages
 * avec le code à 4 chiffres, compte coupé tout de suite et récupérable en se
 * reconnectant pendant 90 jours (`AuthDelivererService`), puis effacement par
 * la tâche de 3 h (`donneesEffacementLivreur` du serveur).
 */
const ETAPES = [
  "Ouvrez l'application Chicken Nation Deli et connectez-vous",
  "Touchez l'onglet « Profil » en bas de l'écran",
  "Ouvrez « Réglages »",
  "En bas, sous « Attention », touchez « Supprimer mon compte »",
  "Saisissez votre code à 4 chiffres, puis touchez « Supprimer »",
];

export default async function SuppressionCompte({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;

  setRequestLocale(locale);

  return (
    <TexteLong
      fondEntete="jaune"
      miseAJour={`Dernière mise à jour${INSECABLE}: 14${INSECABLE}novembre${INSECABLE}2026`}
      surtitre="Application Chicken Nation Deli"
      titre="Supprimer mon compte livreur"
    >
      <Encadre genre="alerte" titre="Avant de commencer">
        <p>
          Terminez vos courses en cours. Dès la demande, votre compte est coupé
          et vous ne recevez plus de courses.
        </p>
      </Encadre>

      <h2>Depuis l&apos;application</h2>
      <ol>
        {ETAPES.map((etape) => (
          <li key={etape}>{etape}</li>
        ))}
      </ol>

      <h2>Si vous n&apos;avez plus l&apos;application</h2>
      <p>
        Écrivez à{" "}
        <a href="mailto:info@chicken-nation.com">info@chicken-nation.com</a> ou
        appelez le{" "}
        <a className="whitespace-nowrap" href={telLien()}>
          +225 {TELEPHONE}
        </a>{" "}
        en indiquant le numéro de téléphone de votre compte. Nous traitons la
        demande sous 30{INSECABLE}jours.
      </p>

      <h2>Pendant 90{INSECABLE}jours, vous pouvez changer d&apos;avis</h2>
      <p>
        Reconnectez-vous avec votre numéro et votre code{INSECABLE}:
        l&apos;application vous propose de récupérer votre compte.
      </p>

      <h2>Ce qui est effacé au bout de 90{INSECABLE}jours</h2>
      <ul>
        <li>Vos nom, prénom, genre, numéro de téléphone et e-mail</li>
        <li>Votre photo de profil</li>
        <li>
          Les photos de votre pièce d&apos;identité et de votre permis de
          conduire
        </li>
        <li>Les numéros de votre permis et de votre immatriculation</li>
        <li>L&apos;adresse de votre domicile</li>
        <li>Vos positions</li>
        <li>L&apos;identifiant de notifications de votre téléphone</li>
      </ul>
      <p>Votre numéro de téléphone est libéré et la connexion n&apos;est plus possible.</p>

      <h2>Ce qui est conservé, et pourquoi</h2>
      <p>
        L&apos;historique des courses reste, rattaché à un compte qui ne
        désigne plus personne{INSECABLE}: nos obligations comptables et le
        règlement des litiges l&apos;imposent. Les appels n&apos;ont jamais été
        enregistrés.
      </p>

      <h2>Protection des données</h2>
      <p>
        Vos données sont traitées conformément à notre{" "}
        <Ancre href="/fr/privacy-rules/livreurs">
          politique de confidentialité des livreurs
        </Ancre>{" "}
        et aux lois en vigueur.
      </p>
    </TexteLong>
  );
}
