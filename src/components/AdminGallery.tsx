import { useState, type FormEvent } from 'react'
import { CATEGORIES, defaultPortraitUrl, moveCreation, positionCreation, type Category, type Creation } from '../data/site'
import { useSiteContent } from '../hooks/useSiteContent'
import { removeStoredImage, updateContent, uploadImage } from '../lib/admin'
import { errorMessage } from '../lib/firebase'

function CreationEditor({ item, index, total, busy, run }: {
  item: Creation; index: number; total: number; busy: boolean;
  run: (operation: () => Promise<unknown>, success: string) => Promise<boolean>;
}) {
  const [title, setTitle] = useState(item.title)
  const [category, setCategory] = useState(item.category)
  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    await run(() => updateContent((current) => ({
      ...current, gallery: current.gallery.map((creation) => creation.id === item.id ? { ...creation, title: title.trim(), category } : creation),
    })), 'Les informations de la création sont enregistrées.')
  }
  async function remove() {
    if (!window.confirm(`Retirer « ${item.title} » de la galerie ?`)) return
    await run(async () => {
      await updateContent((current) => ({ ...current, gallery: current.gallery.filter((creation) => creation.id !== item.id) }))
      await removeStoredImage(item.storagePath)
    }, 'La création a été retirée de la galerie.')
  }
  return <article className="admin-creation">
    <div className="creation-position">
      <label>Position dans la galerie
        <select value={index} disabled={busy} aria-label={`Position de ${item.title}`}
          onChange={(event) => {
            const target = Number(event.target.value)
            void run(() => updateContent((current) => positionCreation(current, item.id, target)), 'Nouvel ordre enregistré.')
          }}>
          {Array.from({ length: total }, (_, position) => <option key={position} value={position}>
            {position === 0 ? '1 — Première image / couverture' : `${position + 1}`}
          </option>)}
        </select>
      </label>
    </div>
    <img src={item.url} alt={item.title} loading="lazy" />
    <form onSubmit={save}><fieldset disabled={busy}><label>Titre<input value={title} onChange={(event) => setTitle(event.target.value)} required maxLength={100} /></label><label>Catégorie<select value={category} onChange={(event) => setCategory(event.target.value as Category)}>{CATEGORIES.map((value) => <option key={value}>{value}</option>)}</select></label><button className="button small outline" type="submit">Enregistrer</button></fieldset></form>
    <div className="creation-actions"><button disabled={busy || index === 0} aria-label={`Monter ${item.title}`} onClick={() => void run(() => updateContent((current) => moveCreation(current, item.id, -1)), 'Nouvel ordre enregistré.')}>↑ Monter</button><button disabled={busy || index === total - 1} aria-label={`Descendre ${item.title}`} onClick={() => void run(() => updateContent((current) => moveCreation(current, item.id, 1)), 'Nouvel ordre enregistré.')}>↓ Descendre</button><button className="danger-link" disabled={busy} onClick={remove}>Retirer</button></div>
  </article>
}

export default function AdminGallery() {
  const { content, loading, error: loadError } = useSiteContent()
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')

  async function run(operation: () => Promise<unknown>, success: string) {
    if (busy) return false
    setBusy(true)
    setError('')
    setMessage('')
    try {
      await operation()
      setMessage(success)
      return true
    } catch (error) {
      setError(errorMessage(error))
      return false
    } finally { setBusy(false) }
  }

  async function addCreation(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = event.currentTarget
    const fields = new FormData(form)
    const file = fields.get('image')
    if (!(file instanceof File)) { setError('Veuillez choisir une image.'); return }
    const title = String(fields.get('title')).trim()
    const category = String(fields.get('category')) as Category
    const saved = await run(() => uploadImage(file, (current, image) => {
      if (current.gallery.length >= 100) throw new Error('La galerie est limitée à 100 créations. Retirez une image avant d’en ajouter une nouvelle.')
      return { ...current, gallery: [...current.gallery, { id: crypto.randomUUID(), ...image, title, category }] }
    }), 'Votre nouvelle création est publiée.')
    if (saved) form.reset()
  }

  async function changePortrait(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = event.currentTarget
    const file = new FormData(form).get('portrait')
    if (!(file instanceof File)) { setError('Veuillez choisir un portrait.'); return }
    const saved = await run(async () => {
      const previous = await uploadImage(file, (current, image) => ({ ...current, portrait: image }))
      await removeStoredImage(previous.portrait?.storagePath ?? null)
    }, 'Votre portrait est mis à jour sur le site.')
    if (saved) form.reset()
  }

  if (loading) return <p role="status">Chargement de la galerie…</p>
  if (loadError) return <p className="notice error" role="alert">{loadError}</p>

  return <>
    <div className="admin-upload-grid"><section className="admin-card"><p className="eyebrow">FAITES GRANDIR VOTRE GALERIE</p><h2>Une nouvelle création</h2><form onSubmit={addCreation}><fieldset disabled={busy || content.gallery.length >= 100}><label>Photo<input name="image" type="file" accept="image/jpeg,image/png,image/webp" required /></label><label>Titre de la création<input name="title" required maxLength={100} placeholder="Ex. : Robe en madras et dentelle" /></label><label>Catégorie<select name="category">{CATEGORIES.map((category) => <option key={category}>{category}</option>)}</select></label><button className="button" type="submit">Publier la création <span aria-hidden="true">↗</span></button></fieldset></form><p className="form-note">JPEG, PNG ou WebP, 8 Mo maximum. Publiez uniquement des images dont vous détenez les droits et l’autorisation des personnes photographiées.</p>{content.gallery.length >= 100 && <p className="notice">La galerie contient 100 créations. Retirez une image pour en ajouter une nouvelle.</p>}</section><section className="admin-card"><p className="eyebrow">LE VISAGE DE L’ATELIER</p><h2>Votre portrait</h2><img className="admin-portrait" src={content.portrait?.url ?? defaultPortraitUrl} alt="Portrait actuel de Sonia" /><form onSubmit={changePortrait}><fieldset disabled={busy}><label>Nouvelle photo de Sonia<input name="portrait" type="file" accept="image/jpeg,image/png,image/webp" required /></label><button className="button outline" type="submit">Remplacer mon portrait</button></fieldset></form><p className="form-note">Préférez une photo verticale, en JPEG, PNG ou WebP (8 Mo maximum).</p></section></div>
    <div className="admin-feedback" aria-live="polite">{busy && <p className="notice" role="status">Enregistrement en cours…</p>}{message && <p className="notice success" role="status">{message}</p>}{error && <p className="notice error" role="alert">{error}</p>}</div>
    <div className="section-heading"><div><h2>Vos créations <em>({content.gallery.length})</em></h2><p>Choisissez la position de chaque photo ou utilisez Monter / Descendre. L’ordre est enregistré automatiquement : la position 1 s’affiche en premier et en couverture.</p></div></div>
    <div className="admin-gallery">{content.gallery.map((item, index) => <CreationEditor key={`${item.id}:${item.title}:${item.category}`} item={item} index={index} total={content.gallery.length} busy={busy} run={run} />)}</div>
    {!content.gallery.length && <p className="empty-state">Votre galerie est vide. Publiez votre première création ci-dessus.</p>}
  </>
}
