import { useEffect, useState, type FormEvent } from 'react'
import { onAuthStateChanged, signInWithEmailAndPassword, signOut, type User } from 'firebase/auth'
import Brand from '../components/Brand'
import AdminGallery from '../components/AdminGallery'
import AdminInbox from '../components/AdminInbox'
import { errorMessage, firebase, requireFirebase } from '../lib/firebase'

export default function Admin() {
  const [user, setUser] = useState<User | null>(null)
  const [loading, setLoading] = useState(Boolean(firebase))
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [tab, setTab] = useState<'requests' | 'gallery'>('requests')

  useEffect(() => {
    document.title = 'Espace atelier — Sonia Créa'
    const meta = document.createElement('meta')
    meta.name = 'robots'
    meta.content = 'noindex,nofollow'
    document.head.append(meta)
    const unsubscribe = firebase ? onAuthStateChanged(firebase.auth, (user) => {
      setUser(user)
      setLoading(false)
    }, (error) => {
      setError(errorMessage(error))
      setLoading(false)
    }) : undefined
    return () => { unsubscribe?.(); meta.remove() }
  }, [])

  async function login(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (busy) return
    const data = new FormData(event.currentTarget)
    setBusy(true)
    setError('')
    try {
      await signInWithEmailAndPassword(requireFirebase().auth, String(data.get('email')), String(data.get('password')))
    } catch (error) {
      setError(errorMessage(error))
    } finally {
      setBusy(false)
    }
  }

  async function logout() {
    setBusy(true)
    setError('')
    try { await signOut(requireFirebase().auth) }
    catch (error) { setError(errorMessage(error)) }
    finally { setBusy(false) }
  }

  if (loading) return <main className="loading-page" role="status">Vérification de votre connexion…</main>
  if (!user) return <main className="login-page"><div className="login-brand"><Brand /></div><form className="login-card" onSubmit={login}><p className="eyebrow">L’ESPACE DE SONIA</p><h1>Bienvenue<br /><em>à l’atelier.</em></h1><p>Connectez-vous pour suivre les demandes et prendre soin de votre galerie.</p><fieldset disabled={busy || !firebase}><label>Adresse e-mail<input name="email" type="email" autoComplete="username" required /></label><label>Mot de passe<input name="password" type="password" autoComplete="current-password" required /></label><button className="button" type="submit">{busy ? 'Connexion…' : 'Se connecter'}<span aria-hidden="true">↗</span></button></fieldset>{!firebase && <p className="notice error" role="alert">Firebase n’est pas configuré. Renseignez le fichier .env pour activer la connexion.</p>}{error && <p className="notice error" role="alert">{error}</p>}<p className="form-note">Accès réservé aux comptes préalablement créés dans Firebase Authentication. Aucune inscription publique.</p><a className="text-link" href="/">← Retour au site</a></form></main>

  return <><header className="site-header"><div className="container header-inner"><Brand /><div className="admin-header-actions"><a href="/" target="_blank" rel="noreferrer">Voir le site ↗</a><button className="button outline small" disabled={busy} onClick={logout}>Se déconnecter</button></div></div></header><main className="container admin-main"><p className="eyebrow">VOTRE ESPACE ATELIER</p><div className="section-heading"><div><h1>Bonjour, <em>Sonia.</em></h1><p className="account-email">{user.email}</p></div><span className="admin-connected">Connexion sécurisée</span></div>{error && <p className="notice error" role="alert">{error}</p>}<div className="admin-tabs" role="tablist" aria-label="Gestion de l’atelier"><button id="requests-tab" role="tab" aria-selected={tab === 'requests'} aria-controls="admin-panel" onClick={() => setTab('requests')}>Demandes de contact</button><button id="gallery-tab" role="tab" aria-selected={tab === 'gallery'} aria-controls="admin-panel" onClick={() => setTab('gallery')}>Créations & portrait</button></div><div id="admin-panel" role="tabpanel" aria-labelledby={tab === 'requests' ? 'requests-tab' : 'gallery-tab'}>{tab === 'requests' ? <AdminInbox /> : <AdminGallery />}</div></main></>
}
