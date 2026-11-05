import { Link } from 'react-router'
import { EmptyState } from '../../components/ui'
import { formatDate } from '../../lib/format'
import { imageUrl } from '../../lib/images'

export interface PostListItem {
  id: string
  slug: string
  title: string
  excerpt: string
  cover_path: string | null
  published_at: string | null
}

export function PostList({ posts }: { posts: PostListItem[] }) {
  if (posts.length === 0) return <EmptyState title="Noch keine Beiträge" />

  return (
    <div className="grid gap-6 md:grid-cols-3">
      {posts.map((post) => (
        <article key={post.id} className="overflow-hidden rounded-xl border border-line bg-card">
          <Link to={`/news/${post.slug}`} className="group block h-full">
            {post.cover_path && (
              <img src={imageUrl(post.cover_path)} alt="" loading="lazy" className="aspect-[16/9] w-full object-cover" />
            )}
            <div className="p-5">
              {post.published_at && (
                <time dateTime={post.published_at} className="text-xs text-muted">
                  {formatDate(post.published_at)}
                </time>
              )}
              <h3 className="mt-1 text-xl font-semibold group-hover:text-accent">{post.title}</h3>
              {post.excerpt && <p className="mt-2 text-muted">{post.excerpt}</p>}
            </div>
          </Link>
        </article>
      ))}
    </div>
  )
}
