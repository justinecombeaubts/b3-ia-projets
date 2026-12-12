import { createFileRoute } from '@tanstack/react-router'
import { definePage, guardRoute, pageHead } from '@softr/sdk'

const pageSettings = definePage({
  visibility: {
    userGroupTypes: ['NON_LOGGED_IN_USERS', 'LOGGED_IN_USERS'],
  },
  title: 'Politique de confidentialité | nocturne.tech_',
})

export const Route = createFileRoute('/_public/confidentialite')({
  beforeLoad: guardRoute(pageSettings),
  head: pageHead(pageSettings),
  component: ConfidentialitePage,
})

function ConfidentialitePage() {
  return (
    <main className="bg-background text-foreground">
      <div className="mx-auto max-w-4xl space-y-10 px-4 py-12 sm:px-6 sm:py-16">
        <header className="space-y-4 border-b border-border pb-8">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-primary">
            Protection des données
          </p>
          <h1 className="font-heading text-3xl font-semibold tracking-tight sm:text-5xl">
            Politique de confidentialité
          </h1>
          <p className="max-w-2xl leading-relaxed text-muted-foreground">
            Informations relatives aux données personnelles transmises à
            nocturne.tech_ au moyen des formulaires et de l’espace de gestion.
          </p>
          <p className="text-xs text-muted-foreground">
            Version de travail du 27 novembre 2026.
          </p>
        </header>

        <section
          aria-label="Information sur le statut du document"
          className="rounded-2xl border border-primary/30 bg-secondary p-5 sm:p-6"
        >
          <h2 className="text-lg font-semibold text-secondary-foreground">
            Document provisoire — informations à confirmer
          </h2>
          <p className="mt-2 leading-relaxed text-secondary-foreground/85">
            Cette notice est préparée pour le projet pédagogique nocturne.tech_.
            Elle n’est pas encore une politique définitive : l’identité
            juridique du responsable, l’adresse de contact et la mise en œuvre
            effective des durées de conservation doivent être vérifiées avant
            publication.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="font-heading text-2xl font-semibold">
            1. Qui est responsable de vos données ?
          </h2>
          <p className="leading-relaxed text-muted-foreground">
            Le projet qui reçoit les demandes est désigné sous le nom{' '}
            <strong className="text-foreground">nocturne.tech_</strong>.
            L’identité juridique de la personne physique ou morale qui détermine
            les finalités et les moyens du traitement n’a pas encore été
            communiquée.
          </p>
          <div className="rounded-xl border border-border bg-card p-4 text-sm">
            <p>
              <strong>Responsable du traitement :</strong> à renseigner
              (identité juridique vérifiée).
            </p>
            <p className="mt-2">
              <strong>Contact pour exercer vos droits :</strong> à renseigner
              (adresse email dédiée et opérationnelle).
            </p>
          </div>
        </section>

        <section className="space-y-3">
          <h2 className="font-heading text-2xl font-semibold">
            2. Quelles données sont concernées ?
          </h2>
          <p className="leading-relaxed text-muted-foreground">
            Les formulaires de demande peuvent recueillir votre nom, votre
            adresse email, le nom de votre entreprise, le type de demande, le
            service recherché, une description libre du projet, le budget
            indicatif et le délai souhaité. Les dossiers peuvent ensuite
            comporter un statut, une décision, des dates de traitement et des
            références techniques de notification ou d’événement.
          </p>
          <p className="leading-relaxed text-muted-foreground">
            Les comptes internes contiennent un nom, une adresse email et un
            rôle. Le journal technique peut contenir des dates, le service
            concerné, le résultat d’une opération, un code d’erreur et des
            références d’exécution. Évitez d’ajouter des données sensibles non
            nécessaires dans les champs libres.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="font-heading text-2xl font-semibold">
            3. Pourquoi les traiter ?
          </h2>
          <ul className="list-disc space-y-2 pl-6 leading-relaxed text-muted-foreground">
            <li>
              Répondre à une question ou à une demande d’information : intérêt
              légitime à répondre à la sollicitation reçue.
            </li>
            <li>
              Préparer un devis ou une commande demandée : mesures
              précontractuelles, puis exécution d’un contrat lorsqu’il existe.
            </li>
            <li>
              Assurer le suivi des demandes, les notifications et la sécurité de
              l’application : intérêts légitimes liés à la gestion et à la
              protection du service.
            </li>
            <li>
              Conserver des pièces comptables lorsqu’elles existent : respect
              des obligations légales applicables.
            </li>
          </ul>
          <p className="leading-relaxed text-muted-foreground">
            Les coordonnées fournies pour une demande ne doivent pas être
            réutilisées pour une prospection électronique sans base légale
            appropriée et information distincte.
          </p>
        </section>

        <section className="space-y-4">
          <h2 className="font-heading text-2xl font-semibold">
            4. Durées de conservation proposées
          </h2>
          <p className="leading-relaxed text-muted-foreground">
            Les durées ci-dessous constituent la politique cible à mettre en
            place. Elles ne prouvent pas l’existence d’une suppression
            automatique dans les bases ou dans les services connectés.
          </p>
          <div className="space-y-3">
            <div className="rounded-xl border border-border bg-card p-4">
              <h3 className="font-semibold">Demandes sans suite</h3>
              <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
                12 mois après le dernier échange utile, puis suppression ou
                anonymisation. Si une prospection est distinctement autorisée et
                justifiée, sa durée doit être gérée séparément ; le repère CNIL
                est au plus trois ans après la collecte ou le dernier contact
                émanant du prospect.
              </p>
            </div>
            <div className="rounded-xl border border-border bg-card p-4">
              <h3 className="font-semibold">Commandes et dossiers clients</h3>
              <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
                Pendant la relation contractuelle, puis, lorsque nécessaire pour
                établir ou défendre un droit, archivage à accès restreint
                jusqu’à cinq ans après la fin de cette relation, sous réserve
                des délais légaux particuliers.
              </p>
            </div>
            <div className="rounded-xl border border-border bg-card p-4">
              <h3 className="font-semibold">
                Pièces comptables, si elles existent
              </h3>
              <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
                Dix ans, conformément aux obligations de conservation des
                documents comptables applicables.
              </p>
            </div>
            <div className="rounded-xl border border-border bg-card p-4">
              <h3 className="font-semibold">
                Journal technique et de sécurité
              </h3>
              <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
                Six mois glissants en principe, sauf nécessité particulière
                documentée (incident de sécurité, litige ou obligation légale).
              </p>
            </div>
            <div className="rounded-xl border border-border bg-card p-4">
              <h3 className="font-semibold">
                Comptes administrateurs internes
              </h3>
              <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
                Pendant la période d’habilitation, puis suppression des
                informations non nécessaires après désactivation, sous réserve
                des journaux de sécurité et obligations de conservation
                applicables.
              </p>
            </div>
          </div>
          <p className="text-sm leading-relaxed text-muted-foreground">
            Une procédure d’archivage, de suppression et de contrôle périodique
            doit encore être paramétrée pour que ces durées soient effectivement
            respectées, y compris dans les copies conservées par les outils
            connectés.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="font-heading text-2xl font-semibold">
            5. Destinataires et prestataires
          </h2>
          <p className="leading-relaxed text-muted-foreground">
            L’accès aux demandes est réservé aux personnes habilitées à gérer le
            projet. Les demandes sont stockées dans Softr Databases. Softr
            indique héberger les données de cette base en Allemagne.
          </p>
          <p className="leading-relaxed text-muted-foreground">
            Selon les intégrations mises en service, Gmail peut servir aux
            réponses par email, Google Agenda à la planification interne et
            Discord aux notifications de l’équipe. Aucune région européenne
            n’est confirmée pour les comptes Google de test. Discord indique
            traiter et stocker des données aux États-Unis et possiblement
            ailleurs. Les données transmises et les conditions de transfert
            doivent être validées avant l’usage de ces services avec de vraies
            demandes.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="font-heading text-2xl font-semibold">6. Vos droits</h2>
          <p className="leading-relaxed text-muted-foreground">
            Selon les conditions prévues par le RGPD, vous pouvez demander
            l’accès, la rectification, l’effacement ou la limitation du
            traitement de vos données, vous opposer à certains usages et
            demander leur portabilité lorsque ce droit s’applique. Le contact
            dédié à ces demandes reste à confirmer. Vous pouvez également
            déposer une réclamation auprès de la CNIL.
          </p>
          <a
            className="inline-flex font-medium text-primary underline underline-offset-4 hover:text-primary/80"
            href="https://www.cnil.fr/fr/plaintes"
            target="_blank"
            rel="noopener noreferrer"
          >
            Faire une réclamation auprès de la CNIL
          </a>
        </section>
      </div>
    </main>
  )
}
