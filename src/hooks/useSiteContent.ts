import { useEffect, useState } from 'react'
import { doc, onSnapshot } from 'firebase/firestore'
import { initialContent, parseSiteContent } from '../data/site'
import { errorMessage, firebase } from '../lib/firebase'

export function useSiteContent() {
  const [content, setContent] = useState(initialContent)
  const [loading, setLoading] = useState(Boolean(firebase))
  const [error, setError] = useState('')
  useEffect(() => {
    if (!firebase) return
    return onSnapshot(doc(firebase.db, 'site', 'content'), (snapshot) => {
      try {
        setContent(snapshot.exists() ? parseSiteContent(snapshot.data()) : initialContent)
        setError('')
      } catch (error) {
        setError(errorMessage(error))
      }
      setLoading(false)
    }, (error) => {
      setError(errorMessage(error))
      setLoading(false)
    })
  }, [])
  return { content, loading, error }
}
