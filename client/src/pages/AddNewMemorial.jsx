// src/pages/AddNewMemorial.jsx
import React, { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { upload } from '../api'
import NavBar from '../components/NavBar'
import LayoutWrapper from '../layouts/LayoutWrapper'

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
      alert(err.message || 'Kunde inte skapa memorial.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <LayoutWrapper>
      <NavBar
        title="Memorials"
        left={<button className="chip" onClick={() => navigate(-1)}>Menu</button>}
        menuItems={[
          { label: 'My Memorials', to: '/my' },
          { label: 'Logout', href: '/api/auth/logout' },
        ]}
      />

      {/* EN rubriksektion räcker */}
      <div className="container center">
        <h1>Add New Memorial</h1>
      </div>

      <div className="container">
        <form className="form-stack hero-card" onSubmit={onSubmit}>
          <label>Name of the Deceased</label>
          <input
            className="input"
            value={form.name}
            onChange={(e) => setForm(f => ({ ...f, name: e.target.value }))}
            required
            placeholder="Anna Lindström"
          />

          <label className="mt-2">Birth Date</label>
          <input
            type="date"
            className="input"
            value={form.birthDate}
            onChange={(e) => setForm(f => ({ ...f, birthDate: e.target.value }))}
          />

          <label className="mt-2">Date of Passing</label>
          <input
            type="date"
            className="input"
            value={form.deathDate}
            onChange={(e) => setForm(f => ({ ...f, deathDate: e.target.value }))}
          />

          <label className="mt-2">Location</label>
          <input
            className="input"
            value={form.location}
            onChange={(e) => setForm(f => ({ ...f, location: e.target.value }))}
            placeholder="Lund, Sweden"
          />

          <label className="mt-2">Memorial Text</label>
          <textarea
            className="input"
            rows={6}
            value={form.bio}
            onChange={(e) => setForm(f => ({ ...f, bio: e.target.value }))}
            placeholder="Write a short biography or memory…"
          />

          <div className="row" style={{ gap: 16, alignItems: 'center', marginTop: 8 }}>
            <label className="chip">
              <input
                type="checkbox"
                checked={!!form.isPublic}
                onChange={(e) => setForm(f => ({ ...f, isPublic: e.target.checked ? 1 : 0 }))}
              />
              &nbsp; Public
            </label>
            <label className="chip">
              <input
                type="checkbox"
                checked={!!form.allowGuestLetters}
                onChange={(e) => setForm(f => ({ ...f, allowGuestLetters: e.target.checked ? 1 : 0 }))}
              />
              &nbsp; Allow guest letters
            </label>
          </div>

          <label className="mt-2">Upload Cover Photo</label>
          <label className="upload">
            <input
              type="file"
              accept="image/*"
              onChange={(e) => setFile(e.target.files?.[0] || null)}
              style={{ display: 'none' }}
            />
            {file ? `📷 ${file.name}` : 'Upload photo'}
          </label>

          <button className="btn primary-right mt-2" type="submit" disabled={submitting || !form.name}>
            {submitting ? 'Creating…' : 'Create Memorial'}
          </button>
        </form>
      </div>
    </LayoutWrapper>
  )
}
