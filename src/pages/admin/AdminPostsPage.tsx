import { useQuery } from '@tanstack/react-query'
import { Link } from 'react-router'
import { ButtonLink, EmptyState, ErrorMessage, Spinner } from '../../components/ui'
import { fetchAdminPosts } from '../../features/admin/api'
import { formatDate } from '../../lib/format'

export function AdminPostsPage() {
  const posts = useQuery({ queryKey: ['admin', 'posts'], queryFn: fetchAdminPosts })
  if (posts.isPending) return <Spinner />
  if (posts.isError) return <ErrorMessage error={posts.error} retry={() => posts.refetch()} />

  return (
    <div className="space-y-4">
      <div className="flex justify-end">
        <ButtonLink to="/admin/blog/neu">+ Neuer Beitrag</ButtonLink>
      </div>
      {posts.data.length === 0 ? (
        <EmptyState title="Noch keine Beiträge" />
      ) : (
        <ul className="divide-y divide-line rounded-xl border border-line bg-card">
          {posts.data.map((post) => (
            <li key={post.id}>
              <Link to={`/admin/blog/${post.id}`} className="flex flex-wrap items-center justify-between gap-2 p-4 hover:bg-paper">
                <span className="font-medium">{post.title}</span>
                <span className="text-sm">
                  {post.published ? (
                    <span className="text-gift">Veröffentlicht {post.published_at && `am ${formatDate(post.published_at)}`}</span>
                  ) : (
                    <span className="rounded-full bg-stone-200 px-2.5 py-0.5 text-xs font-medium">Entwurf</span>
                  )}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
