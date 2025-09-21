// src/pages/MemorialDetail.jsx
import React, { useEffect, useMemo, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { api, post } from '../api'
import Gallery from '../components/Gallery'
import SiteHeader from '../components/SiteHeader'

import wallMobile from '../assets/images/lantern-wall-mobile.webp'
import wallDesktop from '../assets/images/lantern-wall.webp'
import wallTablet from '../assets/images/lantern-wall.webp'
import letterBox from '../assets/images/letterbox.png'

import '../styles/memorialdetail.css'

function BioSection({ memorial }) {
  const [open, setOpen] = React.useState(false)
  if (!memorial) return null

  const bio = memorial.bio || ''

  return (
    <div className="bio-card section-bio">
      {/* Livsdata / plats */}
      <div className="muted" style={{ marginBottom: 8 }}>
        {memorial.birthDate || '—'} — {memorial.deathDate || '—'}
        {memorial.location ? ` • ${memorial.location}` : ''}
      </div>

      {/* Biografi */}
      {bio && <h3>Biografi</h3>}
      {bio && (
        <>
          <div className={`bio-text ${open ? 'open' : ''}`}>
            {bio}
          </div>
          {bio.length > 280 && (
            <button
              className="link-btn"
              type="button"
              onClick={() => setOpen(v => !v)}
            >
              {open ? 'Visa mindre' : 'Läs mer'}
            </button>
          )}
        </>
      )}
    </div>
  )
}

export default function MemorialDetail({ preview = false }) {
  const { slug } = useParams()

  const [data, setData] = useState(null)
  const [entries, setEntries] = useState([])
  const [images, setImages] = useState([])
  const [form, setForm] = useState({ title: '', body: '' })
  const [loading, setLoading] = useState(false)
  const [justSent, setJustSent] = useState(false)

  const id = useMemo(() => data?.memorial?.id, [data])

  // Hämta memorial via slug
  useEffect(() => {
    if (preview || !slug) return
    api(`/memorials/slug/${slug}`).then(setData).catch(console.error)
  }, [slug, preview])

  // Hämta brev & galleri när id finns
  useEffect(() => {
    if (preview || !id) return
    Promise.all([
      api(`/memorials/${id}/entries`),
      api(`/memorials/${id}/images`),
    ])
      .then(([rows, imgs]) => {
        setEntries(rows ?? [])
        setImages(imgs ?? [])
      })
      .catch(console.error)
  }, [id, preview])

  // Skicka nytt brev
  const addEntry = async (e) => {
    e.preventDefault()
    if (preview || !id) return
    try {
      setLoading(true)
      await post(`/memorials/${id}/entries`, form)
      setForm({ title: '', body: '' })
      const rows = await api(`/memorials/${id}/entries`)
      setEntries(rows ?? [])
      setJustSent(true)
      setTimeout(() => setJustSent(false), 1200) // glow-reset
    } catch (err) {
      console.error(err)
      alert(err.message || 'Något gick fel när brevet skulle skickas.')
    } finally {
      setLoading(false)
    }
  }

  if (!data) return <div className="container">Laddar…</div>
  const { memorial, related } = data

  return (
    <section
      className="memorial-wall"
      style={{
        '--bg-mobile': `url(${wallMobile})`,
        '--bg-tablet': `url(${wallTablet})`,
        '--bg-desktop': `url(${wallDesktop})`,
      }}
    >
      <SiteHeader />

      <div className="memorial-sheet">
        <div className="memorial-grid">
          {/* GALLERI (ingen cover-fallback) */}
          <div className="detail-hero section-hero">
            {images.length > 0 ? <Gallery images={images} /> : null}
          </div>

          {/* BIO – egen stor sektion (inkl. datum/ort) */}
          <BioSection memorial={memorial} />

          {/* FORMULÄR */}
          <div className="detail-body section-body">
            <form id="letter-form" onSubmit={addEntry} className="letter-form">
              <h3>Skriv ett brev</h3>
              <br />
              <input
                className="input"
                placeholder="Titel (valfritt)"
                value={form.title}
                onChange={(e) => setForm(f => ({ ...f, title: e.target.value }))}
                disabled={preview}
              />
              <textarea
                className="input"
                rows={6}
                placeholder={preview ? '(Preview-läge – inget sparas)' : 'Dina ord…'}
                value={form.body}
                onChange={(e) => setForm(f => ({ ...f, body: e.target.value }))}
                required
                disabled={preview}
              />
            </form>

            <p className="muted" style={{ marginTop: 6, textAlign: 'center' }}>
              Tryck på brevlådan för att skicka brevet
            </p>
          </div>

          {/* TIDIGARE BREV */}
          <div className="letters hero-card section-letters">
            <h3 className="mt-3">Tidigare brev</h3>
            {entries.length === 0 && <div className="muted">Inga brev ännu.</div>}
            {entries.map((en) => (
              <div key={en.id} className="row-item">
                <strong>{en.title || '—'}</strong>
                <span className="muted">{new Date(en.createdAt).toLocaleDateString()}</span>
                <div className="muted" style={{ gridColumn: '1 / -1', whiteSpace: 'pre-wrap' }}>
                  {en.body}
                </div>
              </div>
            ))}
          </div>

          {/* FAB – brevlådan skickar formuläret */}
          <button
            className={`fab ${justSent ? 'sent' : ''}`}
            type="submit"
            form="letter-form"
            title="Skicka brevet"
            disabled={loading || preview}
            aria-label="Skicka brevet"
          >
            <img src={letterBox} alt="Skicka brevet" />
          </button>

          {/* RELATERADE */}
          <div className="grid cards section-related" style={{ marginTop: 12 }}>
            <h3>Liknande minnessidor</h3>
            {related?.map((m) => (
              <Link key={m.id} className="card" to={`/memorial/${m.slug}`}>
                <strong>{m.name}</strong>
                <div className="muted">—</div>
              </Link>
            ))}
            {related?.length === 0 && <div className="muted">Inga förslag ännu.</div>}
          </div>
        </div>
      </div>
    </section>
  )
}
