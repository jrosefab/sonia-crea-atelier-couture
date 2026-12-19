export const CATEGORIES = ['Tradition', 'Cérémonie', 'Retouches', 'Détails'] as const
export type Category = (typeof CATEGORIES)[number]

export interface Creation {
  id: string
  url: string
  title: string
  category: Category
  storagePath: string | null
}

export interface Portrait {
  url: string
  storagePath: string
}

export interface SiteContent {
  gallery: Creation[]
  portrait: Portrait | null
}

export const defaultPortraitUrl = '/images/moi.jpeg'

const initialPhotos: [number, string, Category][] = [
  [8, 'Bordeaux & fils d’or', 'Cérémonie'],
  [14, 'Madras & dentelle', 'Tradition'],
  [11, 'Une robe pour les grands jours', 'Cérémonie'],
  [20, 'Le wax, tout en couleurs', 'Tradition'],
  [4, 'Dentelle sur terre de sienne', 'Cérémonie'],
  [5, 'La finesse d’une dentelle', 'Détails'],
  [12, 'À l’atelier, point après point', 'Détails'],
  [9, 'Des finitions qui font la différence', 'Retouches'],
  [10, 'Un ourlet, une touche de couleur', 'Retouches'],
  [1, 'Une finition satinée', 'Retouches'],
  [3, 'Le soin du détail', 'Détails'],
  [6, 'Dentelle & bleu nuit', 'Détails'],
  [7, 'Des matières qui se rencontrent', 'Détails'],
  [16, 'Le début d’une création', 'Détails'],
]

export const initialContent: SiteContent = {
  gallery: initialPhotos.map(([number, title, category]) => ({
    id: `initial-${number}`,
    url: `/images/creations/creation-${String(number).padStart(2, '0')}.jpeg`,
    title, category, storagePath: null,
  })),
  portrait: null,
}

export function parseSiteContent(value: unknown): SiteContent {
  if (!value || typeof value !== 'object') throw new Error('Contenu du site invalide.')
  const data = value as Record<string, unknown>
  if (!Array.isArray(data.gallery) || data.gallery.length > 100) {
    throw new Error('Galerie invalide.')
  }
  const ids = new Set<string>()
  const gallery = data.gallery.map((value: unknown): Creation => {
    if (!value || typeof value !== 'object') throw new Error('Création invalide.')
    const item = value as Record<string, unknown>
    if (typeof item.id !== 'string' || ids.has(item.id) ||
        typeof item.url !== 'string' || !validImageUrl(item.url) ||
        typeof item.title !== 'string' || !item.title.trim() || item.title.length > 100 ||
        !CATEGORIES.includes(item.category as Category) ||
        !(item.storagePath === null || typeof item.storagePath === 'string')) {
      throw new Error('Les informations d’une création sont invalides.')
    }
    ids.add(item.id)
    return {
      id: item.id, url: item.url, title: item.title,
      category: item.category as Category, storagePath: item.storagePath,
    }
  })
  let portrait: Portrait | null = null
  if (data.portrait !== null) {
    if (!data.portrait || typeof data.portrait !== 'object') throw new Error('Portrait invalide.')
    const value = data.portrait as Record<string, unknown>
    if (typeof value.url !== 'string' || !validImageUrl(value.url) ||
        typeof value.storagePath !== 'string') throw new Error('Portrait invalide.')
    portrait = { url: value.url, storagePath: value.storagePath }
  }
  return { gallery, portrait }
}

function validImageUrl(value: string) {
  return /^\/images\/creations\/creation-\d{2}\.jpeg$/.test(value) ||
    /^https:\/\/firebasestorage\.googleapis\.com\/v0\/b\//.test(value) ||
    /^http:\/\/127\.0\.0\.1:9199\/v0\/b\//.test(value)
}

export function moveCreation(content: SiteContent, id: string, direction: -1 | 1): SiteContent {
  const index = content.gallery.findIndex((item) => item.id === id)
  if (index === -1) return content
  return positionCreation(content, id, index + direction)
}

export function positionCreation(content: SiteContent, id: string, target: number): SiteContent {
  const index = content.gallery.findIndex((item) => item.id === id)
  if (index === -1 || index === target || !Number.isInteger(target) ||
      target < 0 || target >= content.gallery.length) return content
  const gallery = [...content.gallery]
  const [creation] = gallery.splice(index, 1)
  gallery.splice(target, 0, creation)
  return { ...content, gallery }
}
