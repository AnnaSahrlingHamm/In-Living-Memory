// src/pages/AddNewMemorial.jsx
import React, { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { upload } from '../api'
import NavBar from '../components/NavBar'

// 🖼 samma vägg-bilder som MemorialDetail
import wallMobile from '../assets/images/lantern-wall-mobile.webp'
import wallTablet from '../assets/images/lantern-wall.webp'
import wallDesktop from '../assets/images/lantern-wall.webp'

// ✅ återanvänd samma bakgrund/vignette-stilar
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
  const [file, setFile] = useState(null)
  const [submitting, setSubmitting] = useState(false)

  const onSubmit = async (e) => {
    e.preventDefault()
    try {
      setSubmitting(true)
      const fd = new FormData()
      fd.append('name', form.name)
      fd.append('birthDate', form.birthDate || '')
      fd.append('deathDate', form.deathDate || '')
      fd.append('location', form.location || '')
      fd.append('bio', form.bio || '')
      fd.append('isPublic', form.isPublic ? '1' : '0')
      fd.append('allowGuestLetters', form.allowGuestLetters ? '1' : '0')
      if (file) fd.append('coverImage', file)

      const row = await upload('/memorials', fd)
      if (row?.slug) navigate(`/memorial/${row.slug}`)
      else navigate('/my')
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
      <NavBar
        title="Skapa minnessida"
        left={<button className="chip" onClick={() => navigate(-1)}>← Tillbaka</button>}
        menuItems={[
          { label: 'Mina minnessidor', to: '/my' },
          { label: 'Logga ut', href: '/api/auth/logout' },
        ]}
      />

      {/* Innehållet ligger på “arket” som i MemorialDetail */}
      <div className="memorial-sheet">
        {/* Form-kort: återanvänd “detail-body” för glas/ram */}
        <form className="detail-body form-stack" onSubmit={onSubmit}>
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

          <label className="mt-2">Omslagsbild</label>
          <label className="upload">
            <input
              type="file"
              accept="image/*"
              onChange={(e) => setFile(e.target.files?.[0] || null)}
              style={{ display: 'none' }}
            />
            {file ? `📷 ${file.name}` : 'Ladda upp bild'}
          </label>

          {/* Valfritt: en liten förhandsvisning om bild valts */}
          {file && (
            <img
              alt="Förhandsvisning"
              className="resp"
              style={{
                marginTop: 10,
                borderRadius: 12,
                border: '1px solid rgba(255,255,255,.12)',
                maxHeight: 220,
                objectFit: 'cover'
              }}
              src={URL.createObjectURL(file)}
              onLoad={e => URL.revokeObjectURL(e.currentTarget.src)}
            />
          )}

          <button className="btn primary-right mt-2" type="submit" disabled={submitting || !form.name}>
            {submitting ? 'Skapar…' : 'Skapa minnessida'}
          </button>
        </form>
      </div>
    </section>
  )
}
