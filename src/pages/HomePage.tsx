import { useQuery } from '@tanstack/react-query'
import { Link } from 'react-router'
import { ButtonLink, Container, ErrorMessage, OfferBadge, Spinner } from '../components/ui'
import { site } from '../content/site'
import { NewsletterForm } from '../features/newsletter/NewsletterForm'
import { postsQuery } from '../features/posts/api'
import { PostList } from '../features/posts/PostList'
import { productsQuery } from '../features/products/api'
import { DEFAULT_FILTERS } from '../features/products/filters'
import { ProductCard } from '../features/products/ProductCard'

export function HomePage() {
  return (
    <>
      <title>{`${site.name} · ${site.slogan}`}</title>
      <Hero />
      <HowItWorks />
      <LatestProducts />
      <About />
      <LatestNews />
      <Newsletter />
    </>
  )
}

function Hero() {
  return (
    <Container>
      <section className="rounded-3xl bg-gradient-to-br from-sale-soft via-paper to-gift-soft px-6 py-16 sm:px-12 sm:py-24">
        <p className="text-sm font-medium tracking-wide text-accent uppercase">{site.slogan}</p>
        <h1 className="mt-3 max-w-3xl text-4xl leading-tight font-semibold sm:text-5xl">{site.hero.title}</h1>
        <p className="mt-5 max-w-2xl text-lg text-ink/80">{site.hero.text}</p>
        <div className="mt-8">
          <ButtonLink to="/stuecke">{site.hero.cta}</ButtonLink>
        </div>
      </section>
    </Container>
  )
}

function HowItWorks() {
  return (
    <Container className="mt-20">
      <section aria-labelledby="so-gehts">
        <h2 id="so-gehts" className="text-3xl font-semibold">
          So funktioniert's
        </h2>
        <div className="mt-8 grid gap-6 md:grid-cols-3">
          {site.howItWorks.map((item) => (
            <Link
              key={item.offer}
              to={item.link}
              className="rounded-xl border border-line bg-card p-6 transition-shadow hover:shadow-md"
            >
              <OfferBadge offer={item.offer} />
              <h3 className="mt-3 text-xl font-semibold">{item.title}</h3>
              <p className="mt-2 text-muted">{item.text}</p>
            </Link>
          ))}
        </div>
        <ol className="mt-8 grid gap-4 md:grid-cols-3">
          {site.steps.map((step, index) => (
            <li key={step} className="flex gap-3">
              <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-accent font-display text-white">
                {index + 1}
              </span>
              <span className="pt-1">{step}</span>
            </li>
          ))}
        </ol>
      </section>
    </Container>
  )
}

function LatestProducts() {
  const products = useQuery(productsQuery(DEFAULT_FILTERS, 6))
  return (
    <Container className="mt-20">
      <section aria-labelledby="neu">
        <div className="flex items-end justify-between gap-4">
          <h2 id="neu" className="text-3xl font-semibold">
            Neu dazugekommen
          </h2>
          <Link to="/stuecke" className="text-sm font-medium text-accent hover:underline">
            Alle Stücke →
          </Link>
        </div>
        <div className="mt-8">
          {products.isPending ? (
            <Spinner />
          ) : products.isError ? (
            <ErrorMessage error={products.error} retry={() => products.refetch()} />
          ) : (
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {products.data.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
          )}
        </div>
      </section>
    </Container>
  )
}

function About() {
  return (
    <Container className="mt-20">
      <section aria-labelledby="ueber-uns" className="rounded-3xl border border-line bg-card px-6 py-12 sm:px-12">
        <h2 id="ueber-uns" className="text-3xl font-semibold">
          {site.about.title}
        </h2>
        <p className="mt-4 max-w-3xl text-lg text-ink/85">{site.about.paragraphs[0]}</p>
        <Link to="/ueber-uns" className="mt-4 inline-block text-sm font-medium text-accent hover:underline">
          Mehr über uns →
        </Link>
      </section>
    </Container>
  )
}

function Newsletter() {
  return (
    <Container className="mt-20">
      <section aria-labelledby="newsletter" className="rounded-3xl bg-gift-soft/60 px-6 py-12 sm:px-12">
        <h2 id="newsletter" className="text-3xl font-semibold">
          Nichts verpassen
        </h2>
        <p className="mt-2 max-w-2xl text-ink/80">
          Wir schreiben dir, wenn neue Stücke dazukommen – ohne Werbung, nur ab und zu.
        </p>
        <div className="mt-6 max-w-xl">
          <NewsletterForm />
        </div>
      </section>
    </Container>
  )
}

function LatestNews() {
  const posts = useQuery(postsQuery(3))
  return (
    <Container className="mt-20">
      <section aria-labelledby="news">
        <div className="flex items-end justify-between gap-4">
          <h2 id="news" className="text-3xl font-semibold">
            Neuigkeiten
          </h2>
          <Link to="/news" className="text-sm font-medium text-accent hover:underline">
            Alle Beiträge →
          </Link>
        </div>
        <div className="mt-8">
          {posts.isPending ? (
            <Spinner />
          ) : posts.isError ? (
            <ErrorMessage error={posts.error} retry={() => posts.refetch()} />
          ) : (
            <PostList posts={posts.data} />
          )}
        </div>
      </section>
    </Container>
  )
}
