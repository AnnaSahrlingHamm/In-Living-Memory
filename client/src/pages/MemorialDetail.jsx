// src/pages/MemorialDetail.jsx
import React, { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { api, post } from '../api'
import Gallery from '../components/Gallery'
import LayoutWrapper from '../layouts/LayoutWrapper'
import NavBar from '../components/NavBar'

export default function MemorialDetail() {
  const navigate = useNavigate()
  const { slug } = useParams()

  const [data, setData] = useState(null)
  const [entries, setEntries] = useState([])
  const [images, setImages] = useState([])
  const [form, setForm] = useState({ title: '', body: '' })
  const [loading, setLoading] = useState(false)

  const id = useMemo(() => data?.memorial?.id, [data])

  // Hämta memorial via slug
  useEffect(() => {
    if (!slug) return
    api(`/memorials/slug/${slug}`)
      .then(setData)
      .catch(console.error)
  }, [slug])

  // Hämta entries + bilder när id finns
  useEffect(() => {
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
  }, [id])

  // Skicka nytt brev
  const addEntry = async (e) => {
    e.preventDefault()
    if (!id) return
    try {
      setLoading(true)
      await post(`/memorials/${id}/entries`, form)
      setForm({ title: '', body: '' })
      const rows = await api(`/memorials/${id}/entries`)
      setEntries(rows ?? [])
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
    <LayoutWrapper>
      <NavBar
        title={memorial.name}
        left={<button className="chip" onClick={() => navigate(-1)}>← Back</button>}
        right={<div className="chip">📬</div>}
        menuItems={[
          { label: 'My Memorials', to: '/my' },
          { label: 'Add New Memorial', to: '/add' },
        ]}
      />

      {/* Hero/media */}
      <div className="container">
        <div className="detail-hero hero-card">
          {images.length > 0 ? (
            <Gallery images={images} />
          ) : (
            memorial.coverImageUrl && (
              <img
                className="resp"
                src={`http://localhost:3000${memorial.coverImageUrl}`}
                alt={memorial.name}
              />
            )
          )}
        </div>
      </div>

      {/* Bio + skriv brev */}
      <div className="container detail-body">
        <div className="muted" style={{ marginBottom: 8 }}>
          {memorial.birthDate || '—'} — {memorial.deathDate || '—'}
          {memorial.location ? ` • ${memorial.location}` : ''}
        </div>

        <p style={{ whiteSpace: 'pre-wrap' }}>{memorial.bio}</p>

        <form onSubmit={addEntry} className="letter-form form-stack">
          <h3>Skriv ett brev</h3>
          <input
            className="input"
            placeholder="Titel (valfritt)"
            value={form.title}
            onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
          />
          <textarea
            className="input"
            rows={6}
            placeholder="Dina ord…"
            value={form.body}
            onChange={(e) => setForm((f) => ({ ...f, body: e.target.value }))}
            required
          />
          <button className="btn primary-right" type="submit" disabled={loading}>
            {loading ? 'Skickar…' : 'Skicka brevet'}
          </button>
        </form>
      </div>

      {/* Brevlåda / tidigare brev */}
      <div className="container">
        <h3 className="mt-3">Tidigare brev</h3>
        <section className="letters hero-card">
          {entries.length === 0 && <div className="muted">Inga brev ännu.</div>}
          {entries.map((en) => (
            <div key={en.id} className="row-item">
              <strong>{en.title || '—'}</strong>
              <span className="muted">
                {new Date(en.createdAt).toLocaleDateString()}
              </span>
              <div className="muted" style={{ gridColumn: '1 / -1', whiteSpace: 'pre-wrap' }}>
                {en.body}
              </div>
            </div>
          ))}
        </section>
      </div>

      {/* Relaterade minnessidor */}
      <div className="container">
        <h3>Liknande minnessidor</h3>
        <div className="grid cards">
          {related?.map((m) => (
            <Link key={m.id} className="card" to={`/memorial/${m.slug}`}>
              {m.coverImageUrl && (
                <img
                  className="resp"
                  src={`http://localhost:3000${m.coverImageUrl}`}
                  alt={m.name}
                />
              )}
              <strong>{m.name}</strong>
              <div className="muted">
                {m.birthDate || '—'} — {m.deathDate || '—'}
              </div>
            </Link>
          ))}
          {related?.length === 0 && (
            <div className="muted">Inga förslag ännu.</div>
          )}
        </div>
      </div>

      {/* FAB-ikon nere till höger */}
      <button
        className="fab"
        title="Skriv brev"
        onClick={() => {
          document.querySelector('.letter-form')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
        }}
      >
        ✉️
      </button>
    </LayoutWrapper>
  )
}
