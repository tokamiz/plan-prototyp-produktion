import { useQuery } from '@tanstack/react-query'
import Markdown from 'react-markdown'
import { Link, useParams } from 'react-router'
import { Container, ErrorMessage, PageTitle, Spinner } from '../components/ui'
import { site } from '../content/site'
import { postQuery, postsQuery } from '../features/posts/api'
import { PostList } from '../features/posts/PostList'
import { formatDate } from '../lib/format'
import { imageUrl } from '../lib/images'
import { NotFoundPage } from './NotFoundPage'

export function NewsPage() {
  const posts = useQuery(postsQuery())
  return (
    <Container>
      <title>{`News · ${site.name}`}</title>
      <PageTitle lead="Geschichten zu einzelnen Stücken und Neuigkeiten vom Flohmarkt.">News</PageTitle>
      {posts.isPending ? (
        <Spinner />
      ) : posts.isError ? (
        <ErrorMessage error={posts.error} retry={() => posts.refetch()} />
      ) : (
        <PostList posts={posts.data} />
      )}
    </Container>
  )
}

export function PostPage() {
  const { slug = '' } = useParams()
  const post = useQuery(postQuery(slug))

  if (post.isPending) return <Container><Spinner /></Container>
  if (post.isError) return <Container><ErrorMessage error={post.error} retry={() => post.refetch()} /></Container>
  if (!post.data) return <NotFoundPage what="Dieser Beitrag" />

  const p = post.data
  return (
    <Container className="max-w-3xl">
      <title>{`${p.title} · ${site.name}`}</title>
      <Link to="/news" className="text-sm text-muted hover:text-accent">
        ← Alle Beiträge
      </Link>
      <article className="mt-6">
        {p.published_at && (
          <time dateTime={p.published_at} className="text-sm text-muted">
            {formatDate(p.published_at)}
          </time>
        )}
        <h1 className="mt-2 text-4xl font-semibold">{p.title}</h1>
        {p.cover_path && (
          <img src={imageUrl(p.cover_path)} alt="" className="mt-8 aspect-[16/9] w-full rounded-xl object-cover" />
        )}
        {/* Markdown ohne rohes HTML: react-markdown rendert kein HTML aus dem Text (E20) */}
        <div className="prose-flohmarkt mt-8">
          <Markdown>{p.content}</Markdown>
        </div>
      </article>
    </Container>
  )
}
