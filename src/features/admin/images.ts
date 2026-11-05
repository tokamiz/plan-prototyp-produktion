import { supabase } from '../../lib/supabase'

/** Längste Seite nach dem Verkleinern; reicht für große Bildschirme */
const MAX_SIZE = 1600
const QUALITY = 0.82

/**
 * Verkleinert ein Foto im Browser und wandelt es in WebP um (E21).
 * Ein Handyfoto mit 4–8 MB wird so meist zu 150–400 KB. Das schont den
 * kostenlosen Speicher (1 GB) und lädt schneller.
 */
export async function resizeImage(file: File): Promise<Blob> {
  const bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' })
  const scale = Math.min(1, MAX_SIZE / Math.max(bitmap.width, bitmap.height))
  const canvas = document.createElement('canvas')
  canvas.width = Math.round(bitmap.width * scale)
  canvas.height = Math.round(bitmap.height * scale)
  canvas.getContext('2d')!.drawImage(bitmap, 0, 0, canvas.width, canvas.height)
  bitmap.close()
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/webp', QUALITY))
  if (!blob) throw new Error('image_convert_failed')
  return blob
}

/** Verkleinern und in den Speicher-Bucket „images“ hochladen. Rückgabe: Pfad im Bucket */
export async function uploadImage(file: File, folder: string): Promise<string> {
  if (!file.type.startsWith('image/')) throw new Error('invalid_image')
  const blob = await resizeImage(file)
  const path = `${folder}/${crypto.randomUUID()}.webp`
  const { error } = await supabase.storage.from('images').upload(path, blob, {
    contentType: 'image/webp',
    cacheControl: '31536000', // Dateiname ist eindeutig, Bild darf lange zwischengespeichert werden
  })
  if (error) throw error
  return path
}

export async function removeImages(paths: string[]) {
  if (paths.length === 0) return
  const { error } = await supabase.storage.from('images').remove(paths)
  if (error) throw error
}
