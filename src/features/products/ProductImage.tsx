import { imageUrl } from '../../lib/images'

/** Bild eines Stücks oder ein freundlicher Platzhalter, wenn es noch kein Foto gibt */
export function ProductImage({
  image,
  title,
  className = '',
}: {
  image?: { path: string; alt: string }
  title: string
  className?: string
}) {
  if (image) {
    return (
      <img
        src={imageUrl(image.path)}
        alt={image.alt || title}
        loading="lazy"
        className={`h-full w-full object-cover ${className}`}
      />
    )
  }
  return (
    <div
      role="img"
      aria-label={`Noch kein Foto von „${title}“`}
      className={`flex h-full w-full items-center justify-center bg-gradient-to-br from-sale-soft to-paper ${className}`}
    >
      <svg aria-hidden="true" viewBox="0 0 24 24" className="size-12 text-accent/40" fill="none" stroke="currentColor" strokeWidth="1.5">
        <path d="M20.59 13.41 13.42 20.58a2 2 0 0 1-2.83 0L2 12V2h10l8.59 8.59a2 2 0 0 1 0 2.82Z" />
        <circle cx="7" cy="7" r="1.5" />
      </svg>
    </div>
  )
}
