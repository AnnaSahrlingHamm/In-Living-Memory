// src/pages/AddNewMemorial.jsx
import React, { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { post, api } from '../api'
import SiteHeader from '../components/SiteHeader'
import wallMobile from '../assets/images/lantern-wall-mobile.webp'
import wallTablet from '../assets/images/lantern-wall.webp'
import wallDesktop from '../assets/images/lantern-wall.webp'
import '../styles/memorialdetail.css'

export default function AddNewMemorial() {
  const navigate = useNavigate()
  const [form, setForm] = useState({
    name: '',
    birthDate: '',
    deathDate: '',
    location: '',
    bio: '',
    isPublic: 1,
    allowGuestLetters: 1,
  })
  const [files, setFiles] = useState([]) // multiple
  const [submitting, setSubmitting] = useState(false)

  const onSubmit = async (e) => {
    e.preventDefault()
    try {
      setSubmitting(true)

      // 1) skapa memorial (JSON)
      const created = await post('/memorials', {
        name: form.name,
        birthDate: form.birthDate || '',
        deathDate: form.deathDate || '',
        location: form.location || '',
        bio: form.bio || '',
        isPublic: !!form.isPublic,
        allowGuestLetters: !!form.allowGuestLetters,
      })

      // 2) om bilder valts: ladda upp dem
      if (created?.id && files?.length) {
        const fd = new FormData()
        for (const f of files) fd.append('images', f)
        await api(`/memorials/${created.id}/images`, {
          method: 'POST',
          body: fd, // låt fetch sätta boundary; api() tar bort Content-Type själv om body är FormData
        })
      }

      // 3) gå till detaljsidan
      if (created?.slug) navigate(`/memorial/${created.slug}`)
      else navigate('/mymemorials')

    } catch (err) {
      console.error(err)
      alert(err.message || 'Kunde inte skapa minnessida.')
    } finally {
      setSubmitting(false)
    }
  }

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
        <form className="detail-body form-stack form-narrow" onSubmit={onSubmit}>
          <h2 style={{ marginTop: 0 }}>Grunduppgifter</h2>

          <label>Namn på den avlidna</label>
          <input
            className="input"
            value={form.name}
            onChange={(e) => setForm(f => ({ ...f, name: e.target.value }))}
            required
            placeholder="Anna Lindström"
          />

          <div className="row" style={{ gap: 12 }}>
            <div style={{ flex: 1 }}>
              <label className="mt-2">Födelseår / datum</label>
              <input
                type="date"
                className="input"
                value={form.birthDate}
                onChange={(e) => setForm(f => ({ ...f, birthDate: e.target.value }))}
              />
            </div>
            <div style={{ flex: 1 }}>
              <label className="mt-2">Dödsår / datum</label>
              <input
                type="date"
                className="input"
                value={form.deathDate}
                onChange={(e) => setForm(f => ({ ...f, deathDate: e.target.value }))}
              />
            </div>
          </div>

          <label className="mt-2">Plats</label>
          <input
            className="input"
            value={form.location}
            onChange={(e) => setForm(f => ({ ...f, location: e.target.value }))}
            placeholder="Lund, Sverige"
          />

          <label className="mt-2">Minnestext</label>
          <textarea
            className="input"
            rows={6}
            value={form.bio}
            onChange={(e) => setForm(f => ({ ...f, bio: e.target.value }))}
            placeholder="Skriv en minnestext eller biografi…"
          />

          <div className="row" style={{ gap: 16, alignItems: 'center', marginTop: 8 }}>
            <label className="chip">
              <input
                type="checkbox"
                checked={!!form.isPublic}
                onChange={(e) => setForm(f => ({ ...f, isPublic: e.target.checked ? 1 : 0 }))}
              />
              &nbsp; Offentlig sida
            </label>
            <label className="chip">
              <input
                type="checkbox"
                checked={!!form.allowGuestLetters}
                onChange={(e) => setForm(f => ({ ...f, allowGuestLetters: e.target.checked ? 1 : 0 }))}
              />
              &nbsp; Tillåt gästbrev
            </label>
          </div>

          <label className="mt-2">Bilder till bildspelet (valfritt)</label>
          <input
            type="file"
            accept="image/*"
            multiple
            onChange={(e) => setFiles(Array.from(e.target.files || []))}
          />

          <button className="btn primary-right mt-2" type="submit" disabled={submitting || !form.name}>
            {submitting ? 'Skapar…' : 'Skapa minnessida'}
          </button>
        </form>
      </div>
    </section>
  )
}
