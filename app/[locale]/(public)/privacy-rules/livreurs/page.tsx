import { setRequestLocale } from "next-intl/server";

import { pageMetadata } from "../../../meta";

import { Ancre } from "@/components/site/Ancre";
import { Encadre, TexteLong } from "@/components/site/TexteLong";
import { INSECABLE, TELEPHONE, telLien } from "@/lib/typo";

export const metadata = pageMetadata({
  chemin: "/privacy-rules/livreurs",
  titre: "Confidentialité des livreurs",
  description:
    "Quelles données l'application des livreurs Chicken Nation Deli collecte, à quoi elles servent, avec qui elles sont partagées et comment les supprimer.",
});

/**
 * POLITIQUE DE CONFIDENTIALITÉ DE L'APPLICATION DES LIVREURS
 * (`com.chickennation.deli`).
 *
 * ⚠️ Adresse déclarée dans la Play Console de l'appli livreur. Ne pas la
 * renommer sans changer la fiche.
 *
 * ⚠️ Le texte décrit ce que le code fait VRAIMENT (Google compare avec la
 * section « Sécurité des données » et avec l'appli) :
 * - position suivie dès que le livreur est connecté, appli ouverte, en
 *   arrière-plan ou écran verrouillé ; arrêtée à la déconnexion ou quand
 *   l'appli est fermée (`useBackgroundLocation` de l'appli livreur) ;
 * - appels audio non enregistrés (table `calls` : qui, quand, durée) ;
 * - effacement à 90 jours : `donneesEffacementLivreur` du serveur.
 * Toute donnée nouvelle collectée par l'appli doit être ajoutée ici.
 */
export default async function ConfidentialiteLivreurs({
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
      titre="Politique de confidentialité des livreurs"
    >
      <h2>1. À qui s&apos;adresse cette politique</h2>
      <p>
        Chicken Nation Deli est l&apos;application des livreurs de Chicken
        Nation. Elle sert à recevoir des courses, livrer les commandes et
        échanger avec les restaurants et le service client. Cette page dit
        quelles données l&apos;application collecte, à quoi elles servent, avec
        qui elles sont partagées et comment les faire supprimer.
      </p>
      <p>
        Vous êtes client{INSECABLE}? Votre application a sa propre{" "}
        <Ancre href="/fr/privacy-rules">politique de confidentialité</Ancre>.
      </p>

      <h2>2. Données collectées</h2>
      <ul>
        <li>
          <strong>Identité et contact{INSECABLE}:</strong> prénom, nom, genre,
          numéro de téléphone et adresse e-mail.
        </li>
        <li>
          <strong>Photo de profil.</strong>
        </li>
        <li>
          <strong>Documents{INSECABLE}:</strong> photo de la pièce
          d&apos;identité, photo du permis de conduire, numéro du permis, type
          de véhicule et numéro d&apos;immatriculation.
        </li>
        <li>
          <strong>Adresse du domicile{INSECABLE}:</strong> le point choisi sur
          la carte à l&apos;inscription.
        </li>
        <li>
          <strong>Position précise{INSECABLE}:</strong> dès que vous êtes
          connecté à l&apos;application, y compris quand elle est en
          arrière-plan ou que l&apos;écran est verrouillé. Le suivi
          s&apos;arrête quand vous vous déconnectez ou fermez
          l&apos;application. Sur Android, une notification permanente
          («{INSECABLE}Tu es en ligne{INSECABLE}» ou «{INSECABLE}Course en
          cours{INSECABLE}») l&apos;indique.
        </li>
        <li>
          <strong>Activité{INSECABLE}:</strong> courses acceptées et livrées,
          heures de service, planning, présence et pauses.
        </li>
        <li>
          <strong>Messages et appels{INSECABLE}:</strong> messages écrits avec
          le service client et les restaurants. Les appels passent par le
          micro du téléphone et ne sont pas enregistrés{INSECABLE}: seuls la
          date, la durée et les personnes en ligne sont gardés.
        </li>
        <li>
          <strong>Données techniques{INSECABLE}:</strong> identifiant de
          notifications du téléphone et version de l&apos;application.
        </li>
        <li>
          <strong>Code de connexion{INSECABLE}:</strong> votre code à
          4{INSECABLE}chiffres est gardé sous une forme chiffrée que personne
          ne peut relire.
        </li>
      </ul>

      <h2>3. À quoi servent ces données</h2>
      <ul>
        <li>
          Vérifier votre identité et votre permis avant d&apos;activer votre
          compte.
        </li>
        <li>
          Vous rattacher à un restaurant, vous proposer les courses proches de
          vous et répartir les livraisons.
        </li>
        <li>
          Montrer l&apos;avancée de la livraison au restaurant et au client.
        </li>
        <li>
          Vous joindre{INSECABLE}: notifications des nouvelles courses, SMS des
          codes de vérification, messages et appels.
        </li>
        <li>Établir vos plannings, vos récompenses et votre historique.</li>
        <li>
          Assurer la sécurité des livraisons, régler les litiges et respecter
          nos obligations légales.
        </li>
      </ul>
      <p>
        Vos données ne servent jamais à de la publicité et ne sont jamais
        vendues.
      </p>

      <h2>4. Avec qui elles sont partagées</h2>
      <ul>
        <li>
          <strong>Le client de la commande{INSECABLE}:</strong> vos nom,
          prénom, photo, numéro de téléphone, type de véhicule et votre
          position pendant la course.
        </li>
        <li>
          <strong>Le restaurant et l&apos;équipe Chicken Nation{INSECABLE}:</strong>{" "}
          votre compte, vos documents (pour valider votre inscription), votre
          activité et votre position.
        </li>
        <li>
          <strong>Nos prestataires techniques{INSECABLE}:</strong> hébergement
          des serveurs et des fichiers, envoi des SMS et des notifications,
          cartes et itinéraires (Google Maps), appels audio. Ils agissent
          uniquement pour notre compte.
        </li>
        <li>
          <strong>Les autorités compétentes{INSECABLE}:</strong> uniquement si
          la loi l&apos;exige.
        </li>
      </ul>

      <h2>5. Sécurité</h2>
      <p>
        Les échanges entre l&apos;application et nos serveurs sont chiffrés.
        L&apos;accès à vos documents est réservé aux personnes chargées de
        valider les inscriptions.
      </p>

      <h2>6. Conservation, suppression et vos droits</h2>
      <p>
        Nous gardons vos données tant que votre compte est actif. Pour le
        supprimer{INSECABLE}: onglet «{INSECABLE}Profil{INSECABLE}», puis
        «{INSECABLE}Réglages{INSECABLE}», puis «{INSECABLE}Supprimer mon
        compte{INSECABLE}». Le compte est coupé tout de suite. Vous pouvez le
        récupérer en vous reconnectant pendant 90{INSECABLE}jours.
      </p>
      <p>
        Au bout de 90{INSECABLE}jours, sont effacés{INSECABLE}: vos nom,
        prénom, genre, téléphone et e-mail, votre photo, vos pièces et votre
        permis (fichiers compris), les numéros du permis et
        d&apos;immatriculation, l&apos;adresse du domicile, vos positions et
        l&apos;identifiant de notifications. L&apos;historique des courses
        reste, rattaché à un compte qui ne désigne plus personne, pour nos
        obligations comptables et le règlement des litiges.
      </p>
      <p>
        Le détail est sur la page{" "}
        <Ancre href="/fr/deletion-of-account">
          supprimer mon compte livreur
        </Ancre>
        . Vous pouvez aussi demander l&apos;accès à vos données, leur
        correction ou leur effacement en nous écrivant.
      </p>

      <Encadre titre="Contact">
        <ul>
          <li>
            <strong>E-mail{INSECABLE}:</strong>{" "}
            <a href="mailto:info@chicken-nation.com">info@chicken-nation.com</a>
          </li>
          <li>
            <strong>E-mail technique{INSECABLE}:</strong>{" "}
            <a href="mailto:support@lunion-lab.com">support@lunion-lab.com</a>
          </li>
          <li>
            <strong>Téléphone{INSECABLE}:</strong>{" "}
            <a className="whitespace-nowrap" href={telLien()}>
              +225 {TELEPHONE}
            </a>
          </li>
        </ul>
      </Encadre>
    </TexteLong>
  );
}
