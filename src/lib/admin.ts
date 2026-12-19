import { doc, runTransaction } from 'firebase/firestore'
import { deleteObject, getDownloadURL, ref, uploadBytes } from 'firebase/storage'
import { initialContent, parseSiteContent, type SiteContent } from '../data/site'
import { errorMessage, requireFirebase } from './firebase'
import { validateImage } from './images'

export async function updateContent(change: (current: SiteContent) => SiteContent) {
  const document = doc(requireFirebase().db, 'site', 'content')
  return runTransaction(requireFirebase().db, async (transaction) => {
    const snapshot = await transaction.get(document)
    const current = snapshot.exists() ? parseSiteContent(snapshot.data()) : initialContent
    const next = parseSiteContent(change(current))
    transaction.set(document, next)
    return current
  })
}

export async function removeStoredImage(storagePath: string | null) {
  if (!storagePath) return
  try {
    await deleteObject(ref(requireFirebase().storage, storagePath))
  } catch (error) {
    if (error && typeof error === 'object' && 'code' in error && error.code === 'storage/object-not-found') return
    throw new Error(`Modification enregistrée, mais l’ancien fichier n’a pas pu être supprimé : ${errorMessage(error)}`)
  }
}

export async function uploadImage(
  file: File,
  change: (current: SiteContent, image: { url: string; storagePath: string }) => SiteContent,
) {
  validateImage(file)
  const storagePath = `site/${crypto.randomUUID()}`
  const fileRef = ref(requireFirebase().storage, storagePath)
  await uploadBytes(fileRef, file, { contentType: file.type, cacheControl: 'public,max-age=31536000,immutable' })
  try {
    const url = await getDownloadURL(fileRef)
    return await updateContent((current) => change(current, { url, storagePath }))
  } catch (error) {
    try {
      await deleteObject(fileRef)
    } catch (cleanupError) {
      throw new Error(`Publication échouée : ${errorMessage(error)}. Le fichier téléversé n’a pas pu être nettoyé : ${errorMessage(cleanupError)}`)
    }
    throw error
  }
}
