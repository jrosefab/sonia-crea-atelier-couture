import { useRef, useState, type FormEvent } from 'react'
import { httpsCallable } from 'firebase/functions'
import { SERVICES, validateContact } from '../../functions/src/contact'
import { contactAvailable, errorMessage, requireFirebase } from '../lib/firebase'

export default function ContactForm() {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [sent, setSent] = useState(false)
  const requestId = useRef<string | null>(null)

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (busy) return
    const form = event.currentTarget
    const fields = new FormData(form)
    setError('')
    setSent(false)
    setBusy(true)
    try {
      requestId.current ??= crypto.randomUUID()
      const data = validateContact({
        name: fields.get('name'), email: fields.get('email'), phone: fields.get('phone'),
        service: fields.get('service'), budget: Number(fields.get('budget')),
        date: fields.get('date'), message: fields.get('message'),
        consent: fields.get('consent') === 'on', website: fields.get('website'),
        requestId: requestId.current,
      })
      if (!contactAvailable) throw new Error('Les demandes en ligne ne sont pas encore disponibles.')
      const send = httpsCallable<typeof data, { received: boolean }>(requireFirebase().functions, 'submitContact')
      const result = await send(data)
      if (result.data.received !== true) throw new Error('L’enregistrement de votre demande n’a pas été confirmé.')
      setSent(true)
      form.reset()
      requestId.current = null
    } catch (error) {
      setError(errorMessage(error))
    } finally {
      setBusy(false)
    }
  }

  return <form className="contact-form" onSubmit={submit}>
    <div className="form-heading"><span className="eyebrow">VOTRE PROJET COMMENCE ICI</span><h3>Parlons de votre envie.</h3></div>
    <fieldset disabled={busy || !contactAvailable}>
      <div className="form-row">
        <label>Votre nom <span>*</span><input name="name" autoComplete="name" required minLength={2} maxLength={100} placeholder="Prénom et nom" /></label>
        <label>Adresse e-mail <span>*</span><input name="email" type="email" autoComplete="email" required maxLength={254} placeholder="vous@exemple.fr" /></label>
      </div>
      <div className="form-row">
        <label>Téléphone <input name="phone" type="tel" autoComplete="tel" maxLength={30} placeholder="Facultatif" /></label>
        <label>Date souhaitée <input name="date" type="date" /></label>
      </div>
      <div className="form-row">
        <label>Prestation souhaitée <span>*</span><select name="service" required defaultValue=""><option value="" disabled>Choisissez une prestation</option>{SERVICES.map((service) => <option key={service}>{service}</option>)}</select></label>
        <label>Votre budget en euros <span>*</span><input name="budget" type="number" min="0" max="100000" step="0.01" required placeholder="Ex. : 150" /></label>
      </div>
      <label>Racontez-moi votre projet <span>*</span><textarea name="message" required minLength={10} maxLength={3000} rows={5} placeholder="Votre occasion, vos envies, le vêtement à retoucher… Je suis à votre écoute." /></label>
      <label className="honeypot" aria-hidden="true">Ne pas remplir<input name="website" tabIndex={-1} autoComplete="off" /></label>
      <label className="checkbox-label"><input name="consent" type="checkbox" required /><span>J’accepte que Sonia utilise ces informations uniquement pour me répondre et suivre ma demande. <a href="#confidentialite">Confidentialité</a>.</span></label>
      <button className="button" type="submit">{busy ? 'Envoi en cours…' : 'Envoyer ma demande'}<span aria-hidden="true">↗</span></button>
    </fieldset>
    {!contactAvailable && <p className="notice">Les demandes en ligne ne sont pas encore disponibles : la connexion Firebase doit être configurée.</p>}
    {error && <p className="notice error" role="alert">{error}</p>}
    {sent && <p className="notice success" role="status">Merci ! Votre demande est bien enregistrée. Sonia pourra vous répondre à l’adresse indiquée.</p>}
    <p className="form-note">Les champs marqués * sont obligatoires. Votre budget est indicatif, le devis sera adapté à votre projet.</p>
  </form>
}
