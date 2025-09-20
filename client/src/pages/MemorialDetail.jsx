// src/pages/MemorialDetail.jsx
import React, { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { api, post } from '../api'
import Gallery from '../components/Gallery'
import NavBar from '../components/NavBar'
import wallMobile from '../assets/images/lantern-wall-mobile.webp'
import wallDesktop from '../assets/images/lantern-wall.webp'
import wallTablet from '../assets/images/lantern-wall.webp'
import letterBox from '../assets/images/letterbox.png'
// 👉 för preview
import previewHero from '../assets/images/Maja1.webp'

// 👉 lägg till CSS som innehåller .memorial-wall, .memorial-sheet, .detail-hero m.m.
import '../styles/memorialdetail.css'

export default function MemorialDetail({ preview = false }) {
  const navigate = useNavigate()
  const { slug } = useParams()

  const [data, setData] = useState(null)
  const [entries, setEntries] = useState([])
  const [images, setImages] = useState([])
  const [form, setForm] = useState({ title: '', body: '' })
  const [loading, setLoading] = useState(false)
  const [justSent, setJustSent] = useState(false)

  const id = useMemo(() => data?.memorial?.id, [data])

  // PREVIEW: mock-data
  useEffect(() => {
    if (!preview) return
    const mock = {
      memorial: {
        id: 0,
        name: 'Eva-Lena Lindström',
        birthDate: '1952',
        deathDate: '2024',
        location: 'Lund, Sverige',
        bio: 'Eva-Lena älskade havet, böcker och att samla familjen på söndagar.',
        coverImageUrl: null,
      },
      related: [
        { id: 1, name: 'Erik Nilsson', slug: 'erik-nilsson' },
        { id: 2, name: 'Maja Svensson', slug: 'maja-svensson' },
      ],
    }
    setData(mock)
    setEntries([
      { id: 'e1', title: 'Tack', body: 'Tack för allt, mormor.', createdAt: Date.now() - 86400000 },
      { id: 'e2', title: '', body: 'Vi saknar dig varje dag.', createdAt: Date.now() - 3600000 },
    ])
    setImages([])
  }, [preview])

  // RIKTIGT LÄGE: hämta via slug
  useEffect(() => {
    if (preview) return
    if (!slug) return
    api(`/memorials/slug/${slug}`)
      .then(setData)
      .catch(console.error)
  }, [slug, preview])

  // Hämta entries/bilder när id finns (ej i preview)
  useEffect(() => {
    if (preview) return
    if (!id) return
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
    if (preview) { alert('Preview-läge: inga brev sparas.'); return }
    if (!id) return
    try {
      setLoading(true)
      await post(`/memorials/${id}/entries`, form)
      setForm({ title: '', body: '' })
      const rows = await api(`/memorials/${id}/entries`)
      setEntries(rows ?? [])
      setJustSent(true)
      setTimeout(() => setJustSent(false), 1200) // reset efter 1.2s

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
      // CSS vars måste vara strängar med url(...)
      '--bg-mobile': `url(${wallMobile})`,
      '--bg-tablet': `url(${wallTablet})`,
      '--bg-desktop': `url(${wallDesktop})`,
    }}
  >
      <NavBar
        title={memorial.name}
        left={<button className="chip" onClick={() => navigate(-1)}>← Tillbaka</button>}
        right={<div className="chip">📬</div>}
        menuItems={[
          { label: 'Mina minnessidor', to: '/my' },
          { label: 'Skapa ny minnessida', to: '/add' },
        ]}
      />

      {/* Allt innehåll på “arket” ovanpå väggen */}
      <div className="memorial-sheet">
        {/* HERO */}
        <div className="detail-hero">
          {images.length > 0 ? (
            <Gallery images={images} />
          ) : preview ? (
            <img src={previewHero} alt={memorial.name} />
          ) : (
            memorial.coverImageUrl && (
              <img
                src={`http://localhost:3000${memorial.coverImageUrl}`}
                alt={memorial.name}
              />
            )
          )}
        </div>

        {/* Bio + skriv brev */}
        <div className="detail-body">
          <div className="muted" style={{ marginBottom: 8 }}>
            {memorial.birthDate || '—'} — {memorial.deathDate || '—'}
            {memorial.location ? ` • ${memorial.location}` : ''}
          </div>

          <p style={{ whiteSpace: 'pre-wrap' }}>{memorial.bio}</p>

          <form id="letter-form" onSubmit={addEntry} className="letter-form form-stack">
            <h3>Skriv ett brev</h3>
            <input
              className="input"
              placeholder="Titel (valfritt)"
              value={form.title}
              onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
              disabled={preview}
            />
            <textarea
              className="input"
              rows={6}
              placeholder={preview ? '(Preview-läge – inget sparas)' : 'Dina ord…'}
              value={form.body}
              onChange={(e) => setForm((f) => ({ ...f, body: e.target.value }))}
              required
              disabled={preview}
            />
            <button className="btn primary-right" type="submit" disabled={loading || preview}>
              {preview ? 'Preview' : loading ? 'Skickar…' : 'Skicka brevet'}
            </button>
          </form>
          <p className="muted" style={{ marginTop: 6, textAlign: 'center' }}>
            Tryck på brevlådan för att skicka brevet
          </p>
        </div>

        
        <div className="letters hero-card">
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

        {/* Relaterade minnessidor */}
        <div className="grid cards" style={{ marginTop: 12 }}>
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

    </section>
  )
}
