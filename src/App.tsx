import { lazy, Suspense } from 'react'
import Home from './pages/Home'

const Admin = lazy(() => import('./pages/Admin'))

export default function App() {
  const path = window.location.pathname.replace(/\/+$/, '') || '/'
  if (path === '/admin') {
    return <Suspense fallback={<main className="loading-page" role="status">Ouverture de l’atelier…</main>}><Admin /></Suspense>
  }
  if (path !== '/') {
    return <main className="loading-page"><h1>Cette page n’existe pas.</h1><a className="button" href="/">Retour à l’atelier</a></main>
  }
  return <Home />
}
