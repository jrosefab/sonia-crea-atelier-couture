import { useEffect, useState } from 'react'
import { collection, deleteDoc, doc, limit, onSnapshot, orderBy, query, startAfter, Timestamp, updateDoc, type QueryDocumentSnapshot } from 'firebase/firestore'
import { validateContact, type ContactData } from '../../functions/src/contact'
import { errorMessage, requireFirebase } from '../lib/firebase'

const STATUSES = { new: 'Nouvelle', 'in-progress': 'En cours', completed: 'Terminée' } as const
type Status = keyof typeof STATUSES
type Contact = Omit<ContactData, 'website' | 'requestId'> & { id: string; status: Status; createdAt: Timestamp }

function parseContact(snapshot: QueryDocumentSnapshot): Contact {
  const data = snapshot.data()
  const contact = validateContact({ ...data, website: '', requestId: snapshot.id })
  if (!(data.status in STATUSES) || !(data.createdAt instanceof Timestamp)) {
    throw new Error('Une demande contient des données invalides.')
  }
  return { ...contact, id: snapshot.id, status: data.status as Status, createdAt: data.createdAt }
}

export default function AdminInbox() {
  const [contacts, setContacts] = useState<Contact[]>([])
  const [cursors, setCursors] = useState<QueryDocumentSnapshot[]>([])
  const [last, setLast] = useState<QueryDocumentSnapshot | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [busyId, setBusyId] = useState('')
  const [message, setMessage] = useState('')

  useEffect(() => {
    setLoading(true)
    setError('')
    const cursor = cursors.at(-1)
    const constraints = [orderBy('createdAt', 'desc'), ...(cursor ? [startAfter(cursor)] : []), limit(50)]
    return onSnapshot(query(collection(requireFirebase().db, 'contacts'), ...constraints), (snapshot) => {
      try {
        setContacts(snapshot.docs.map(parseContact))
        setLast(snapshot.docs.at(-1) ?? null)
        setError('')
      } catch (error) {
        setContacts([])
        setError(errorMessage(error))
      }
      setLoading(false)
    }, (error) => {
      setContacts([])
      setError(errorMessage(error))
      setLoading(false)
    })
  }, [cursors])

  async function changeStatus(contact: Contact, status: Status) {
    setBusyId(contact.id)
    setError('')
    setMessage('')
    try {
      await updateDoc(doc(requireFirebase().db, 'contacts', contact.id), { status })
      setMessage('Le statut de la demande est enregistré.')
    } catch (error) { setError(errorMessage(error)) }
    finally { setBusyId('') }
  }

  async function remove(contact: Contact) {
    if (!window.confirm(`Supprimer définitivement la demande de ${contact.name} et ses coordonnées ?`)) return
    setBusyId(contact.id)
    setError('')
    setMessage('')
    try {
      await deleteDoc(doc(requireFirebase().db, 'contacts', contact.id))
      setMessage('La demande et ses coordonnées ont été supprimées.')
    } catch (error) { setError(errorMessage(error)) }
    finally { setBusyId('') }
  }

  return <><div className="section-heading"><div><h2>Les envies de vos clients</h2><p>Demandes récentes en premier · 50 demandes par page · Page {cursors.length + 1}</p></div></div>{error && <p className="notice error" role="alert">{error}</p>}{message && <p className="notice success" role="status">{message}</p>}{loading ? <p role="status">Chargement des demandes…</p> : <>
    {!contacts.length && !error && <div className="admin-card empty-state"><span aria-hidden="true">✧</span><h3>Aucune demande sur cette page.</h3><p>Les projets envoyés depuis votre site apparaîtront ici.</p></div>}
    <div className="inbox">{contacts.map((contact) => <article className="request-card" key={contact.id}><header><div><span className={`status-badge ${contact.status}`}>{STATUSES[contact.status]}</span><h3>{contact.name}</h3><time dateTime={contact.createdAt.toDate().toISOString()}>{contact.createdAt.toDate().toLocaleString('fr-FR')}</time></div><div className="request-budget"><strong>{contact.budget.toLocaleString('fr-FR', { style: 'currency', currency: 'EUR' })}</strong><small>BUDGET INDICATIF</small></div></header><div className="request-details"><span><strong>Prestation</strong>{contact.service}</span>{contact.date && <span><strong>Date souhaitée</strong>{new Date(`${contact.date}T12:00:00`).toLocaleDateString('fr-FR')}</span>}<span><strong>E-mail</strong><a href={`mailto:${contact.email}`}>{contact.email}</a></span>{contact.phone && <span><strong>Téléphone</strong><a href={`tel:${contact.phone.replace(/[^\d+]/g, '')}`}>{contact.phone}</a></span>}</div><p className="request-message">{contact.message}</p><footer><label>Suivi de la demande<select value={contact.status} disabled={Boolean(busyId)} onChange={(event) => void changeStatus(contact, event.target.value as Status)}>{Object.entries(STATUSES).map(([value, label]) => <option value={value} key={value}>{label}</option>)}</select></label><a className="button small outline" href={`mailto:${contact.email}?subject=${encodeURIComponent(`Votre projet couture — ${contact.service}`)}`}>Répondre par e-mail ↗</a><button className="danger-link" disabled={Boolean(busyId)} onClick={() => void remove(contact)}>Supprimer</button></footer></article>)}</div>
    <div className="pagination"><button className="button outline small" disabled={!cursors.length || Boolean(busyId)} onClick={() => setCursors((current) => current.slice(0, -1))}>← Précédent</button><button className="button outline small" disabled={contacts.length < 50 || !last || Boolean(busyId)} onClick={() => { if (last) setCursors((current) => [...current, last]) }}>Suivant →</button></div>
  </>}</>
}
