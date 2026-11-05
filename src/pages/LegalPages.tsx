import { Container, PageTitle } from '../components/ui'
import { site } from '../content/site'

function LegalPage({ title, lines }: { title: string; lines: readonly string[] }) {
  return (
    <Container className="max-w-3xl">
      <title>{`${title} · ${site.name}`}</title>
      <PageTitle>{title}</PageTitle>
      <div className="space-y-3">
        {lines.map((line) => (
          <p key={line}>{line}</p>
        ))}
      </div>
    </Container>
  )
}

export const ImpressumPage = () => <LegalPage title="Impressum" lines={site.legal.impressum} />
export const DatenschutzPage = () => <LegalPage title="Datenschutz" lines={site.legal.datenschutz} />
