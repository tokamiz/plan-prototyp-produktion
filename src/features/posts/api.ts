import { queryOptions } from '@tanstack/react-query'
import { supabase } from '../../lib/supabase'

export async function fetchPosts(limit = 50) {
  const { data, error } = await supabase
    .from('posts')
    .select('id, slug, title, excerpt, cover_path, published_at')
    .eq('published', true)
    .order('published_at', { ascending: false })
    .limit(limit)
  if (error) throw error
  return data
}

export async function fetchPost(slug: string) {
  const { data, error } = await supabase
    .from('posts')
    .select('id, slug, title, excerpt, content, cover_path, published_at')
    .eq('slug', slug)
    .eq('published', true)
    .maybeSingle()
  if (error) throw error
  return data
}

export const postsQuery = (limit?: number) =>
  queryOptions({ queryKey: ['posts', limit], queryFn: () => fetchPosts(limit) })

export const postQuery = (slug: string) =>
  queryOptions({ queryKey: ['post', slug], queryFn: () => fetchPost(slug) })
