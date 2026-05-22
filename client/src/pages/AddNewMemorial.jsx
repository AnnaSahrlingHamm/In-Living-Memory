// src/pages/AddNewMemorial.jsx
import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "../services/api";                   
import SiteHeader from "../components/SiteHeader";

import wallMobile from "../assets/images/lantern-wall-mobile.webp";
import wallTablet from "../assets/images/lantern-wall.webp";
import wallDesktop from "../assets/images/lantern-wall.webp";

import "../styles/memorialdetail.css";

export default function AddNewMemorial() {
  const navigate = useNavigate();

  const [form, setForm] = useState({
    name: "",
    birthDate: "",
    deathDate: "",
    location: "",
    bio: "",
    isPublic: 1,
    allowGuestLetters: 1,
  });

  const [files, setFiles] = useState([]); 
  const [submitting, setSubmitting] = useState(false);

  async function onSubmit(e) {
    e.preventDefault();
    if (!form.name.trim() || submitting) return;

    try {
      setSubmitting(true);

     
      const payload = {
        name: form.name.trim(),
        birthDate: form.birthDate || null,
        deathDate: form.deathDate || null,
        location: form.location || null,
        bio: form.bio || null,
        isPublic: form.isPublic ? 1 : 0,
        allowGuestLetters: form.allowGuestLetters ? 1 : 0,
      };

      const row = await api("/memorials", {
        method: "POST",
        body: payload,
      });

   
      if (row?.id && files.length > 0) {
        const fd = new FormData();
        for (const f of files) fd.append("images", f); 
        await api(`/memorials/${row.id}/images`, {
          method: "POST",
          body: fd, 
        });
      }

     
      if (row?.slug) navigate(`/memorial/${row.slug}`);
      else navigate("/mymemorials");
    } catch (err) {
      console.error(err);
      alert(err.message || "Kunde inte skapa minnessida.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section
      className="memorial-wall"
      style={{
        "--bg-mobile": `url(${wallMobile})`,
        "--bg-tablet": `url(${wallTablet})`,
        "--bg-desktop": `url(${wallDesktop})`,
      }}
    >
      <SiteHeader />

      <div className="memorial-sheet">
        <form className="detail-body form-card" onSubmit={onSubmit} noValidate>
          <header className="form-header">
            <h2>Grunduppgifter</h2>
            <p className="muted">Fyll i det du vet nu – allt kan ändras senare.</p>
          </header>

          <div className="form-grid">
            
            <label className="form-field">
              <span className="form-label">Namn på den avlidna</span>
              <input
                className="input"
                placeholder="Anna Lindström"
                value={form.name}
                onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                required
              />
            </label>

           
            <label className="form-field">
              <span className="form-label">Födelseår / datum</span>
              <input
                type="date"
                className="input"
                value={form.birthDate}
                onChange={(e) => setForm((f) => ({ ...f, birthDate: e.target.value }))}
              />
            </label>

            <label className="form-field">
              <span className="form-label">Dödsår / datum</span>
              <input
                type="date"
                className="input"
                value={form.deathDate}
                onChange={(e) => setForm((f) => ({ ...f, deathDate: e.target.value }))}
              />
            </label>

           
            <label className="form-field">
              <span className="form-label">Plats</span>
              <input
                className="input"
                placeholder="Lund, Sverige"
                value={form.location}
                onChange={(e) => setForm((f) => ({ ...f, location: e.target.value }))}
              />
            </label>

        
            <label className="form-field form-field--full">
              <span className="form-label">Minnestext</span>
              <textarea
                className="input"
                rows={6}
                value={form.bio}
                onChange={(e) => setForm((f) => ({ ...f, bio: e.target.value }))}
                placeholder="Skriv en minnestext eller biografi…"
              />
            </label>
          </div>

          
          <div className="form-row">
            <label className="chip">
              <input
                type="checkbox"
                checked={!!form.isPublic}
                onChange={(e) =>
                  setForm((f) => ({ ...f, isPublic: e.target.checked ? 1 : 0 }))
                }
              />
              <span>Offentlig sida</span>
            </label>

            <label className="chip">
              <input
                type="checkbox"
                checked={!!form.allowGuestLetters}
                onChange={(e) =>
                  setForm((f) => ({ ...f, allowGuestLetters: e.target.checked ? 1 : 0 }))
                }
              />
              <span>Tillåt gästbrev</span>
            </label>
          </div>

         
          <div className="form-field form-field--full">
            <span className="form-label">Bilder till bildspel</span>
            <label className="upload">
              <input
                type="file"
                accept="image/*"
                multiple
                onChange={(e) => setFiles(Array.from(e.target.files || []))}
                style={{ display: "none" }}
              />
              {files.length > 0 ? `📷 ${files.length} valda bild(er)` : "Välj bilder"}
            </label>

            {files.length > 0 && (
              <div className="thumbs">
                {files.slice(0, 6).map((f, i) => (
                  <img
                    key={i}
                    alt={f.name}
                    src={URL.createObjectURL(f)}
                    onLoad={(e) => URL.revokeObjectURL(e.currentTarget.src)}
                  />
                ))}
                {files.length > 6 && (
                  <div className="thumbs-more">+ {files.length - 6} fler…</div>
                )}
              </div>
            )}
          </div>

          <div className="form-actions">
            <button className="btn primary" type="submit" disabled={submitting || !form.name}>
              {submitting ? "Skapar…" : "Skapa minnessida"}
            </button>
          </div>
        </form>
      </div>
    </section>
  );
}
