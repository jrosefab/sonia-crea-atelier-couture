import { useState } from 'react'
import Brand from '../components/Brand'
import ContactForm from '../components/ContactForm'
import { CATEGORIES, type Category } from '../data/site'
import { useSiteContent } from '../hooks/useSiteContent'

const services = [
  { number: '01', title: 'Tradition & identité', description: 'Robes traditionnelles, madras, wax… Des créations qui racontent votre histoire et mettent vos couleurs à l’honneur.', tags: 'ROBES · ENSEMBLES · SUR MESURE' },
  { number: '02', title: 'Vos moments précieux', description: 'Mariage, anniversaire, baptême ou cérémonie : une tenue pensée pour vous, pour vivre pleinement les jours qui comptent.', tags: 'MARIAGE · FÊTES · CÉRÉMONIES' },
  { number: '03', title: 'Une seconde vie', description: 'Retouches, ajustements, correction de défauts et ourlets. Je reprends vos vêtements pour retrouver une coupe juste et le plaisir de les porter.', tags: 'RETOUCHES · AJUSTEMENTS · OURLETS' },
]

export default function Home() {
  const { content, loading, error } = useSiteContent()
  const [filter, setFilter] = useState<Category | 'Tout'>('Tout')
  const [showAll, setShowAll] = useState(false)
  const [menuOpen, setMenuOpen] = useState(false)
  const filtered = content.gallery.filter((item) => filter === 'Tout' || item.category === filter)
  const displayed = showAll ? filtered : filtered.slice(0, 6)
  const hero = content.gallery[0]

  return <>
    <a className="skip-link" href="#contenu">Aller au contenu</a>
    <header className="site-header">
      <div className="container header-inner">
        <Brand />
        <button className="menu-toggle" aria-expanded={menuOpen} aria-controls="main-nav" onClick={() => setMenuOpen(!menuOpen)}>{menuOpen ? 'Fermer' : 'Menu'}</button>
        <nav id="main-nav" className={menuOpen ? 'navigation open' : 'navigation'} aria-label="Navigation principale" onClick={() => setMenuOpen(false)}>
          <a href="#a-propos">Mon histoire</a><a href="#prestations">Prestations</a><a href="#creations">Mes créations</a><a className="button small" href="#contact">Parlons de votre projet <span aria-hidden="true">↗</span></a>
        </nav>
      </div>
    </header>
    <main id="contenu">
      <section className="hero container">
        <div className="hero-copy">
          <p className="eyebrow"><span className="tiny-line" />COUTURE DE PASSION, DEPUIS 14 ANS</p>
          <h1>Vos envies.<br />Mon savoir-faire.<br /><em>Une création unique.</em></h1>
          <p className="hero-description">Je suis Sonia, couturière passionnée. De la première idée au dernier point, je donne vie à des vêtements qui vous ressemblent.</p>
          <div className="hero-actions"><a className="button" href="#contact">Créons votre projet <span aria-hidden="true">↗</span></a><a className="text-link" href="#creations">Découvrir mes créations <span aria-hidden="true">↓</span></a></div>
          <div className="hero-signature"><span className="signature">Sonia</span><span>Des mains qui créent.<br />Un cœur qui s’y met.</span></div>
        </div>
        <div className="hero-visual">
          {hero ? <img className="hero-image" src={hero.url} alt={hero.title} fetchPriority="high" /> : <div className="hero-empty"><span className="signature">Sonia Créa</span><p>Chaque création commence par une rencontre.</p></div>}
          <span className="hero-decoration" aria-hidden="true">✧</span>
          <div className="experience-badge"><strong>14</strong><span>ANS DE<br />PASSION</span></div>
          <div className="image-caption"><span aria-hidden="true">✧</span> Le sur-mesure, avec une âme.</div>
        </div>
      </section>
      <div className="values-strip"><div className="container"><span>Créations sur mesure</span><span aria-hidden="true">✧</span><span>Finitions soignées</span><span aria-hidden="true">✧</span><span>À l’écoute de vos envies</span><span aria-hidden="true">✧</span><span>Le goût du détail</span></div></div>
      <section className="section container about" id="a-propos">
        <div className="about-visual">
          {content.portrait ? <img className="portrait" src={content.portrait.url} alt="Sonia, couturière passionnée" loading="lazy" /> : <div className="portrait-placeholder"><span className="eyebrow">L’ATELIER DE SONIA</span><span className="signature">Coudre,<br />c’est aimer.</span><span className="thread-art" aria-hidden="true">✧</span><p>Une passion qui se transmet,<br />un point à la fois.</p></div>}
          <span className="about-label">LA PASSION AU BOUT DES DOIGTS</span>
        </div>
        <div className="about-copy"><p className="eyebrow">ENCHANTÉE, MOI C’EST SONIA</p><h2>Bien plus qu’un métier,<br /><em>une histoire de passion.</em></h2>
          <p>Depuis 14 ans, la couture fait partie de ma vie. J’aime imaginer, assembler, ajuster et voir un tissu devenir une pièce que l’on est heureux de porter.</p>
          <p>Qu’il s’agisse d’une robe traditionnelle, d’une tenue pour une occasion spéciale ou d’un vêtement à reprendre, j’y apporte la même attention : une écoute sincère, de la précision et le soin des finitions.</p>
          <div className="about-quote">« Le plus beau vêtement, c’est celui dans lequel vous vous sentez vous-même. »</div>
          <a className="text-link" href="/documents/cv-sonia.pdf" target="_blank" rel="noreferrer">Découvrir mon parcours — CV <span aria-hidden="true">↗</span></a>
        </div>
      </section>
      <section className="services-section" id="prestations"><div className="section container">
        <div className="section-heading"><div><p className="eyebrow">DU SUR-MESURE AU PETIT POINT</p><h2>À chaque envie,<br /><em>son savoir-faire.</em></h2></div><p>Une occasion à célébrer, une tradition à faire vivre,<br />un vêtement à aimer de nouveau.</p></div>
        <div className="service-grid">{services.map((service) => <article className="service-card" key={service.number}><span className="service-number">{service.number}</span><span className="service-star" aria-hidden="true">✧</span><h3>{service.title}</h3><p>{service.description}</p><small>{service.tags}</small><a href="#contact" className="text-link">Parlons-en <span aria-hidden="true">↗</span></a></article>)}</div>
        <p className="services-note">Chaque pièce est différente. Les prestations et les tarifs sont précisés ensemble, sur devis.</p>
      </div></section>
      <section className="section container" id="creations">
        <div className="section-heading"><div><p className="eyebrow">IMAGINÉES, COUSUES, AIMÉES</p><h2>Un aperçu de<br /><em>mes créations.</em></h2></div><p>Des matières, des couleurs et des détails.<br />Et toujours, le plaisir de créer.</p></div>
        <div className="gallery-filters" aria-label="Filtrer les créations">{(['Tout', ...CATEGORIES] as const).map((category) => <button key={category} aria-pressed={filter === category} onClick={() => { setFilter(category); setShowAll(false) }}>{category}</button>)}</div>
        {loading && <p role="status">Actualisation des créations…</p>}
        {error && <p className="notice error" role="alert">Impossible d’actualiser la galerie : {error}</p>}
        <div className="gallery">{displayed.map((item) => <figure className="creation-card" key={item.id}><a href={item.url} target="_blank" rel="noreferrer" aria-label={`Voir en grand : ${item.title}`}><img src={item.url} alt={item.title} loading="lazy" /><span className="image-expand" aria-hidden="true">↗</span></a><figcaption><small>{item.category}</small><h3>{item.title}</h3></figcaption></figure>)}</div>
        {!filtered.length && <p className="empty-state">De nouvelles créations viendront bientôt enrichir cette sélection.</p>}
        {filtered.length > 6 && <div className="center"><button className="button outline" onClick={() => setShowAll(!showAll)}>{showAll ? 'Voir moins de créations' : 'Voir toutes les créations'}<span aria-hidden="true">{showAll ? '↑' : '↓'}</span></button></div>}
      </section>
      <section className="process-section"><div className="section container"><p className="eyebrow">DE VOTRE IDÉE À VOTRE VÊTEMENT</p><h2>Une création, <em>ensemble.</em></h2><div className="process-grid">
        <article><span>01 /</span><h3>On échange</h3><p>Vous me racontez votre envie, votre occasion et votre budget.</p></article>
        <article><span>02 /</span><h3>On imagine</h3><p>Nous définissons la coupe, les matières et les détails. Je vous propose un devis.</p></article>
        <article><span>03 /</span><h3>Je donne vie</h3><p>Place à la couture, aux ajustements et aux finitions, pour une pièce à votre image.</p></article>
      </div></div></section>
      <section className="section container contact-section" id="contact"><div className="contact-copy"><p className="eyebrow">UNE ENVIE ? UNE IDÉE ?</p><h2>Les belles histoires<br />commencent par<br /><em>un premier échange.</em></h2><p>Une robe pour un jour précieux, un ensemble traditionnel ou une retouche qui change tout… Racontez-moi ce que vous avez en tête.</p><div className="contact-details"><span aria-hidden="true">✧</span><p>À votre écoute,<br /><strong>du premier échange au dernier point.</strong></p></div><span className="signature">À bientôt, Sonia</span></div><ContactForm /></section>
      <section className="container privacy-section" id="confidentialite"><details><summary>Vos données & votre confidentialité</summary><p>Le formulaire recueille votre nom, votre e-mail, votre téléphone facultatif et les informations de votre projet. Sonia les utilise uniquement pour répondre à votre demande et en assurer le suivi. Elles ne sont pas publiées ni vendues, et sont accessibles uniquement aux comptes autorisés de l’atelier. Elles sont hébergées dans Firebase (Google). Pour demander leur consultation ou leur suppression, utilisez le formulaire en choisissant « Autre projet couture ». Le site utilise une protection anti-spam Firebase App Check / reCAPTCHA, pas de suivi publicitaire.</p></details></section>
    </main>
    <footer className="footer"><div className="container footer-main"><Brand /><p>La passion du fil.<br />Le soin de chaque détail.</p><a href="#contact">Créons quelque chose de beau <span aria-hidden="true">↗</span></a></div><div className="container footer-bottom"><span>© {new Date().getFullYear()} Sonia Créa. Tous droits réservés.</span><a href="#confidentialite">Confidentialité</a><a href="/admin">Espace atelier</a></div></footer>
  </>
}
