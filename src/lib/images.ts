/**
 * Öffentliche Adresse eines Bildes im Supabase-Speicher (Bucket „images“).
 * Wird ohne Client gebaut, damit Komponenten auch in Tests funktionieren.
 */
export function imageUrl(path: string): string {
  const base = import.meta.env.VITE_SUPABASE_URL
  return `${base}/storage/v1/object/public/images/${path.split('/').map(encodeURIComponent).join('/')}`
}
