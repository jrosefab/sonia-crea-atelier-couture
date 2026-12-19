import { initializeApp } from 'firebase/app'
import { initializeAppCheck, ReCaptchaEnterpriseProvider } from 'firebase/app-check'
import { connectAuthEmulator, getAuth } from 'firebase/auth'
import { connectFirestoreEmulator, getFirestore } from 'firebase/firestore'
import { connectFunctionsEmulator, getFunctions } from 'firebase/functions'
import { connectStorageEmulator, getStorage } from 'firebase/storage'

const config = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
}
export const useEmulators = import.meta.env.DEV && import.meta.env.VITE_USE_EMULATORS === 'true'

function connectFirebase() {
  if (!Object.values(config).every(Boolean)) return null
  const app = initializeApp(config)
  const auth = getAuth(app)
  const db = getFirestore(app)
  const storage = getStorage(app)
  const functions = getFunctions(app, 'europe-west1')
  if (useEmulators) {
    connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true })
    connectFirestoreEmulator(db, '127.0.0.1', 8080)
    connectStorageEmulator(storage, '127.0.0.1', 9199)
    connectFunctionsEmulator(functions, '127.0.0.1', 5001)
  } else if (import.meta.env.VITE_RECAPTCHA_SITE_KEY) {
    initializeAppCheck(app, {
      provider: new ReCaptchaEnterpriseProvider(import.meta.env.VITE_RECAPTCHA_SITE_KEY),
      isTokenAutoRefreshEnabled: true,
    })
  }
  return { auth, db, storage, functions }
}

export const firebase = connectFirebase()
export const contactAvailable = Boolean(firebase &&
  (useEmulators || import.meta.env.VITE_RECAPTCHA_SITE_KEY))

export function requireFirebase() {
  if (!firebase) {
    throw new Error('Firebase n’est pas configuré. Renseignez les variables du fichier .env.')
  }
  return firebase
}

export function errorMessage(error: unknown): string {
  const code = error && typeof error === 'object' && 'code' in error ? String(error.code) : ''
  switch (code) {
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
    case 'auth/invalid-email':
      return 'Adresse e-mail ou mot de passe incorrect.'
    case 'auth/user-disabled': return 'Ce compte a été désactivé.'
    case 'auth/too-many-requests': return 'Trop de tentatives. Veuillez patienter avant de réessayer.'
    case 'auth/network-request-failed': return 'Connexion impossible. Vérifiez votre accès à Internet.'
    case 'permission-denied':
    case 'storage/unauthorized': return 'Accès refusé. Vérifiez votre connexion et les règles Firebase.'
    case 'functions/unauthenticated': return 'La vérification anti-spam a échoué. Rechargez la page et réessayez.'
    case 'functions/resource-exhausted': return 'Trop de demandes. Veuillez réessayer dans une heure.'
    case 'functions/unavailable':
    case 'unavailable': return 'Le service est indisponible. Veuillez réessayer plus tard.'
    default: return error instanceof Error ? error.message : 'Une erreur est survenue. Veuillez réessayer.'
  }
}
