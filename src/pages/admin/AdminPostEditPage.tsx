import { zodResolver } from '@hookform/resolvers/zod'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { useForm, useWatch } from 'react-hook-form'
import Markdown from 'react-markdown'
import { Link, useNavigate, useParams } from 'react-router'
import { buttonClass } from '../../components/classes'
import { ConfirmButton } from '../../components/ConfirmButton'
import { FormError, Notice, TextAreaField, TextField } from '../../components/form'
import { ErrorMessage, Spinner } from '../../components/ui'
import { deletePost, fetchAdminPost, savePost } from '../../features/admin/api'
import { createdState } from '../../features/admin/createdNotice'
import { removeImages, uploadImage } from '../../features/admin/images'
import { postSchema, toPostInsert, type PostFormValues } from '../../features/admin/schemas'
import { errorMessage } from '../../lib/errors'
import { imageUrl } from '../../lib/images'

/** /admin/blog/neu und /admin/blog/:id */
export function AdminPostEditPage() {
  const { id } = useParams()
  const isNew = !id || id === 'neu'
  const post = useQuery({ queryKey: ['admin', 'post', id], queryFn: () => fetchAdminPost(id!), enabled: !isNew })

  if (!isNew && post.isPending) return <Spinner />
  if (!isNew && post.isError) return <ErrorMessage error={post.error} retry={() => post.refetch()} />

  return (
    <div className="max-w-3xl space-y-8">
      <Link to="/admin/blog" className="text-sm text-muted hover:text-accent">
        ← Alle Beiträge
      </Link>
      <PostForm key={post.data?.id ?? 'neu'} post={isNew ? null : post.data!} />
    </div>
  )
}

type Post = Awaited<ReturnType<typeof fetchAdminPost>>

function PostForm({ post }: { post: Post | null }) {
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const [cover, setCover] = useState<{ file: File; preview: string } | null>(null)
  const [removeCover, setRemoveCover] = useState(false)
  const [preview, setPreview] = useState(false)
  const [saved, setSaved] = useState(false)

  const form = useForm<PostFormValues>({
    resolver: zodResolver(postSchema),
    defaultValues: {
      title: post?.title ?? '',
      excerpt: post?.excerpt ?? '',
      content: post?.content ?? '',
      published: post?.published ?? false,
    },
  })
  const errors = form.formState.errors
  const content = useWatch({ control: form.control, name: 'content' })

  const save = useMutation({
    mutationFn: async (values: PostFormValues) => {
      // Titelbild erst beim Speichern hochladen (keine verwaisten Dateien bei Abbruch)
      let coverPath = removeCover ? null : (post?.cover_path ?? null)
      if (cover) coverPath = await uploadImage(cover.file, 'posts')
      const result = await savePost(toPostInsert(values, { cover_path: coverPath, published_at: post?.published_at ?? null }), post?.id)
      // Altes Titelbild aufräumen, wenn es ersetzt oder entfernt wurde
      if (post?.cover_path && post.cover_path !== coverPath) await removeImages([post.cover_path])
      return result
    },
    onSuccess: ({ id }) => {
      queryClient.invalidateQueries({ queryKey: ['admin'] })
      queryClient.invalidateQueries({ queryKey: ['posts'] })
      queryClient.invalidateQueries({ queryKey: ['post'] })
      setCover(null)
      setRemoveCover(false)
      if (post) setSaved(true) // Bearbeiten: auf der Seite bleiben
      else navigate('/admin/blog', createdState(id, form.getValues('title'))) // Neu: zur Übersicht (E72)
    },
  })

  const del = useMutation({
    mutationFn: () => deletePost(post!.id, post!.cover_path),
    onSuccess: () => {
      queryClient.removeQueries({ queryKey: ['admin', 'post', post!.id] })
      queryClient.invalidateQueries({ queryKey: ['admin'] })
      queryClient.invalidateQueries({ queryKey: ['posts'] })
      queryClient.invalidateQueries({ queryKey: ['post'] })
      navigate('/admin/blog', { replace: true })
    },
  })

  const currentCover = cover?.preview ?? (!removeCover && post?.cover_path ? imageUrl(post.cover_path) : null)

  return (
    <form
      onSubmit={form.handleSubmit((values) => {
        setSaved(false)
        save.mutate(values)
      })}
      noValidate
      className="space-y-5"
    >
      <h2 className="text-2xl font-semibold">{post ? 'Beitrag bearbeiten' : 'Neuer Beitrag'}</h2>
      <TextField label="Titel" {...form.register('title')} error={errors.title} />
      <TextAreaField label="Kurzfassung (für Übersicht und Startseite)" rows={2} {...form.register('excerpt')} error={errors.excerpt} />

      <div className="space-y-2">
        <span className="block text-sm font-medium">Titelbild (optional)</span>
        {currentCover && <img src={currentCover} alt="" className="aspect-[16/9] w-full max-w-md rounded-xl object-cover" />}
        <div className="flex flex-wrap items-center gap-3">
          <label className={buttonClass('secondary')}>
            {currentCover ? 'Anderes Bild wählen' : '+ Bild wählen'}
            <input
              type="file"
              accept="image/*"
              className="sr-only"
              onChange={(e) => {
                const file = e.target.files?.[0]
                e.target.value = ''
                if (file) setCover({ file, preview: URL.createObjectURL(file) })
              }}
            />
          </label>
          {currentCover && (
            <button
              type="button"
              onClick={() => {
                setCover(null)
                setRemoveCover(true)
              }}
              className="text-sm text-muted underline hover:text-red-700"
            >
              Bild entfernen
            </button>
          )}
        </div>
      </div>

      <div>
        <div className="mb-1 flex items-center justify-between">
          <span className="text-sm font-medium">Text</span>
          <button type="button" onClick={() => setPreview((v) => !v)} className="text-sm text-accent hover:underline">
            {preview ? 'Bearbeiten' : 'Vorschau'}
          </button>
        </div>
        {preview ? (
          <div className="prose-flohmarkt min-h-48 rounded-lg border border-line bg-card p-4">
            <Markdown>{content}</Markdown>
          </div>
        ) : (
          <TextAreaField
            label="Text"
            rows={14}
            hint={<>Formatierung: **fett**, *kursiv*, ## Zwischenüberschrift, - Aufzählung, [Linktext](https://…)</>}
            {...form.register('content')}
            error={errors.content}
          />
        )}
      </div>

      <label className="flex items-center gap-2">
        <input type="checkbox" {...form.register('published')} className="size-4 accent-accent" />
        Veröffentlicht (sonst nur als Entwurf hier sichtbar)
      </label>

      <FormError>{save.isError ? errorMessage(save.error) : null}</FormError>
      {saved && !form.formState.isDirty && !cover && <Notice tone="success">Gespeichert.</Notice>}
      <div className="flex flex-wrap items-center gap-4">
        <button type="submit" disabled={save.isPending} className={buttonClass()}>
          {save.isPending ? 'Wird gespeichert …' : post ? 'Änderungen speichern' : 'Beitrag anlegen'}
        </button>
        {post?.published && (
          <Link to={`/news/${post.slug}`} className="text-sm text-accent hover:underline">
            Auf der Website ansehen →
          </Link>
        )}
      </div>

      {post && (
        <section className="mt-10 rounded-xl border border-red-200 p-5">
          <h3 className="text-lg font-semibold">Beitrag löschen</h3>
          <div className="mt-3">
            <ConfirmButton
              question={`„${post.title}“ wirklich löschen?`}
              confirmLabel="Ja, löschen"
              danger
              onConfirm={() => del.mutate()}
              disabled={del.isPending}
              className="rounded-full border border-red-300 px-4 py-2 text-sm font-medium text-red-800 hover:bg-red-50"
            >
              Endgültig löschen
            </ConfirmButton>
          </div>
          <FormError>{del.isError ? errorMessage(del.error) : null}</FormError>
        </section>
      )}
    </form>
  )
}
