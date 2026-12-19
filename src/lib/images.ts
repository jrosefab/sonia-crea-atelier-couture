export const IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp']
export const MAX_IMAGE_SIZE = 8 * 1024 * 1024

export function validateImage(file: { size: number; type: string }) {
  if (!IMAGE_TYPES.includes(file.type)) throw new Error('Choisissez une image JPEG, PNG ou WebP.')
  if (!file.size || file.size > MAX_IMAGE_SIZE) throw new Error('L’image doit peser entre 1 octet et 8 Mo.')
}
