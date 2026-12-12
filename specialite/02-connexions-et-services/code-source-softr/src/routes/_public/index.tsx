import { createFileRoute, Link } from '@tanstack/react-router'
import { definePage, guardRoute, pageHead } from '@softr/sdk'
import { ArrowUpRight, Bot, Workflow, Globe2, CheckCircle2 } from 'lucide-react'

const pageSettings = definePage({
  title: 'nocturne.tech_ — Sites web, automatisations et IA',
  visibility: { userGroupTypes: ['NON_LOGGED_IN_USERS', 'LOGGED_IN_USERS'] },
})
export const Route = createFileRoute('/_public/')({
  beforeLoad: guardRoute(pageSettings),
  head: pageHead(pageSettings),
  component: Landing,
})
const services = [
  {
    icon: Globe2,
    name: 'Site vitrine',

    description:
      'Un site rapide, moderne et pensé pour transformer vos visiteurs en clients.',
    items: ['Design sur mesure', 'Responsive mobile', 'Formulaire de contact'],
  },
  {
    icon: Workflow,
    name: 'Automatisation n8n',

    description:
      'Fini les tâches répétitives : vos outils communiquent et vos processus avancent seuls.',
    items: ['Analyse du besoin', 'Workflow sur mesure', 'Mise en service'],
  },
  {
    icon: Bot,
    name: 'Chatbot IA',

    description:
      'Un assistant conversationnel pour informer vos prospects et qualifier leurs demandes.',
    items: [
      'Base de connaissances',
      'Expérience personnalisée',
      'Intégration au site',
    ],
  },
]
function Landing() {
  return (
    <main className="min-h-screen bg-background text-foreground">
      <section className="relative mx-auto max-w-7xl px-4 pb-16 pt-12 sm:px-6 md:pb-24 md:pt-24 lg:pt-32">
        <div
          className="absolute right-0 top-12 h-72 w-72 rounded-full bg-accent/60 blur-[100px]"
          aria-hidden="true"
        />
        <span className="inline-flex rounded-full border border-border bg-secondary px-4 py-2 text-xs font-medium tracking-widest text-primary">
          STUDIO DIGITAL POUR LES TPE
        </span>
        <h1 className="mt-8 max-w-5xl text-4xl font-semibold tracking-tight sm:text-5xl lg:text-7xl">
          Votre entreprise mérite{' '}
          <span className="bg-gradient-to-r from-primary to-[var(--chart-2)] bg-clip-text text-transparent">
            un digital qui travaille pour elle.
          </span>
        </h1>
        <p className="mt-7 max-w-2xl text-lg leading-8 text-muted-foreground">
          Sites web, automatisations n8n et chatbots IA. Des solutions
          concrètes, accessibles et adaptées aux petites entreprises.
        </p>
        <div className="mt-9 flex flex-wrap gap-4">
          <Link
            to="/demande"
            className="inline-flex items-center gap-2 rounded-lg bg-primary px-6 py-4 font-semibold text-primary-foreground hover:bg-primary/90"
          >
            Parler de mon projet <ArrowUpRight size={18} />
          </Link>
          <a
            href="#services"
            className="rounded-lg border border-border px-6 py-4 font-medium text-muted-foreground hover:border-primary"
          >
            Découvrir les services
          </a>
        </div>
        <div className="mt-16 flex flex-wrap gap-8 border-t border-border pt-7 text-sm text-muted-foreground">
          <span>Devis personnalisés</span>
          <span>Solutions sur mesure</span>
          <span>Accompagnement des TPE</span>
        </div>
      </section>
      <section
        id="services"
        className="border-t border-border bg-muted px-6 py-24"
      >
        <div className="mx-auto max-w-7xl">
          <p className="text-sm font-medium uppercase tracking-[0.25em] text-primary">
            Nos expertises
          </p>
          <h2 className="mt-4 text-3xl font-semibold md:text-5xl">
            Trois solutions. Un seul objectif : avancer.
          </h2>
          <div className="mt-12 grid gap-5 md:grid-cols-2 xl:grid-cols-3">
            {services.map((s) => (
              <article
                key={s.name}
                className="rounded-2xl border border-border bg-secondary p-5 shadow-sm sm:p-7"
              >
                <s.icon size={28} className="text-primary" />
                <h3 className="mt-7 text-2xl font-semibold">{s.name}</h3>

                <p className="mt-5 min-h-24 leading-7 text-muted-foreground">
                  {s.description}
                </p>
                <ul className="mt-6 space-y-3">
                  {s.items.map((i) => (
                    <li
                      key={i}
                      className="flex items-center gap-2 text-sm text-muted-foreground"
                    >
                      <CheckCircle2 size={16} className="text-primary" />
                      {i}
                    </li>
                  ))}
                </ul>
                <Link
                  to="/demande"
                  className="mt-9 inline-flex items-center gap-2 font-semibold text-primary hover:text-primary/80"
                >
                  Demander ce service <ArrowUpRight size={16} />
                </Link>
              </article>
            ))}
          </div>
        </div>
      </section>
      <section className="px-6 py-24">
        <div className="mx-auto max-w-5xl rounded-3xl border border-border bg-secondary p-9 md:p-16">
          <p className="text-sm uppercase tracking-widest text-primary">
            Un projet en tête ?
          </p>
          <h2 className="mt-4 text-3xl font-semibold md:text-5xl">
            Discutons de votre prochaine étape.
          </h2>
          <p className="mt-5 max-w-xl text-muted-foreground">
            Demandez un devis, posez une question ou passez une commande depuis
            notre formulaire.
          </p>
          <Link
            to="/demande"
            className="mt-8 inline-flex items-center gap-2 rounded-lg bg-primary px-6 py-4 font-semibold text-primary-foreground hover:bg-primary/90"
          >
            Faire une demande <ArrowUpRight size={18} />
          </Link>
        </div>
      </section>
    </main>
  )
}
