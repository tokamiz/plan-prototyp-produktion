import { useLocation } from 'react-router'

/**
 * Nach dem Anlegen (Stück, Beitrag, Newsletter) springt die App zur Übersicht und
 * übergibt dabei ID und Titel. Die Übersicht zeigt dann einen Hinweis und hebt den Eintrag hervor (E72).
 */
export interface Created {
  id: string
  title: string
}

export function useCreated(): Created | null {
  const state = useLocation().state as { created?: string; title?: string } | null
  return state?.created ? { id: state.created, title: state.title ?? '' } : null
}

export function createdState(id: string, title: string) {
  return { state: { created: id, title } }
}
