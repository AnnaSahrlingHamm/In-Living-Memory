// src/pages/EditMemorial.jsx
import React, { useEffect, useMemo, useState } from "react";
import { useNavigate, useParams, Link } from "react-router-dom";
import api from "../services/api";
import SiteHeader from "../components/SiteHeader";

import wallMobile from "../assets/images/lantern-wall-mobile.webp";
import wallTablet from "../assets/images/lantern-wall.webp";
import wallDesktop from "../assets/images/lantern-wall.webp";

import "../styles/memorialdetail.css";

export default function EditMemorial() {
  const { slug } = useParams();
  const navigate = useNavigate();

  const [memorial, setMemorial] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const [images, setImages] = useState([]);
  const [selectedFiles, setSelectedFiles] = useState([]);
  const [uploading, setUploading] = useState(false);

  const [form, setForm] = useState({
    name: "",
    bio: "",
    birthDate: "",
    deathDate: "",
    location: "",
    isPublic: true,
    allowGuestLetters: true,
  });

  useEffect(() => {
    let alive = true;

    setLoading(true);
    setError("");

    api(`/memorials/slug/${slug}`)
      .then((data) => {
        if (!alive) return;

        const m = data?.memorial;
        setMemorial(m || null);

        if (m) {
          setForm({
            name: m.name ?? "",
            bio: m.bio ?? "",
            birthDate: m.birthDate ?? "",
            deathDate: m.deathDate ?? "",
            location: m.location ?? "",
            isPublic: !!m.isPublic,
            allowGuestLetters: !!m.allowGuestLetters,
          });
        }
      })
      .catch((e) => setError(e.message || "Kunde inte hämta minnessidan."))
      .finally(() => {
        if (alive) setLoading(false);
      });

    return () => {
      alive = false;
    };
  }, [slug]);

  useEffect(() => {
    if (!memorial?.id) return;

    api(`/memorials/${memorial.id}/images`)
      .then((imgs) => setImages(imgs ?? []))
      .catch(console.error);
  }, [memorial?.id]);

  const canSave = useMemo(
    () => !!form.name && form.name.trim().length > 0 && !saving,
    [form.name, saving]
  );

  function onInput(e) {
    const { name, value } = e.target;
    setForm((f) => ({ ...f, [name]: value }));
  }

  function onCheck(e) {
    const { name, checked } = e.target;
    setForm((f) => ({ ...f, [name]: checked }));
  }

  function onFileChange(e) {
    setSelectedFiles([...e.target.files]);
  }

  async function uploadImages() {
    if (!memorial?.id || selectedFiles.length === 0) return;

    const formData = new FormData();

    selectedFiles.forEach((file) => {
      formData.append("images", file);
    });

    try {
      setUploading(true);
      setError("");

      const uploaded = await api(`/memorials/${memorial.id}/images`, {
        method: "POST",
        body: formData,
      });

      setImages((prev) => [...prev, ...(uploaded ?? [])]);
      setSelectedFiles([]);
    } catch (e) {
      setError(e.message || "Kunde inte ladda upp bilderna.");
    } finally {
      setUploading(false);
    }
  }

  async function onSubmit(e) {
    e.preventDefault();
    if (!memorial || !canSave) return;

    setSaving(true);
    setError("");

    try {
      const payload = {
        name: form.name.trim(),
        bio: (form.bio || "").trim(),
        birthDate: form.birthDate || null,
        deathDate: form.deathDate || null,
        location: (form.location || "").trim() || null,
        isPublic: form.isPublic,
        allowGuestLetters: form.allowGuestLetters,
      };

      const updated = await api(`/memorials/${memorial.id}`, {
        method: "PUT",
        body: payload,
      });

      const nextSlug = updated?.slug || memorial.slug;
      navigate(`/memorial/${nextSlug}`);
    } catch (e) {
      setError(e.message || "Kunde inte spara ändringarna.");
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return <div className="container">Laddar…</div>;
  }

  if (!memorial) {
    return (
      <div className="container">
        <p className="muted">Kunde inte hitta minnessidan.</p>
        <Link to="/mymemorials" className="link-btn">
          Tillbaka
        </Link>
      </div>
    );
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
      <SiteHeader titleOverride={`Redigera: ${memorial.name}`} />

      <div className="memorial-sheet">
        <form className="detail-body form-card" onSubmit={onSubmit} noValidate>
          <header className="form-header">
            <h2>Redigera minnessida</h2>
            <p className="muted" style={{ margin: 0 }}>
              Ändra uppgifterna och spara. Namn kan ändra sidans länk (slug).
            </p>
          </header>

          {error && (
            <div
              role="alert"
              style={{
                background: "rgba(255,0,0,.08)",
                border: "1px solid rgba(255,0,0,.25)",
                color: "#ffd6d6",
                padding: "10px 12px",
                borderRadius: 10,
                marginBottom: 10,
              }}
            >
              {error}
            </div>
          )}

          <div className="form-grid">
            <label className="form-field">
              <span className="form-label">Namn</span>
              <input
                className="input"
                name="name"
                value={form.name}
                onChange={onInput}
                maxLength={25}
                required
              />
            </label>

            <label className="form-field">
              <span className="form-label">Födelsedatum</span>
              <input
                className="input"
                type="date"
                name="birthDate"
                value={form.birthDate || ""}
                onChange={onInput}
              />
            </label>

            <label className="form-field">
              <span className="form-label">Dödsdatum</span>
              <input
                className="input"
                type="date"
                name="deathDate"
                value={form.deathDate || ""}
                onChange={onInput}
              />
            </label>

            <label className="form-field">
              <span className="form-label">Plats</span>
              <input
                className="input"
                name="location"
                value={form.location || ""}
                onChange={onInput}
                placeholder="Ort, Land"
              />
            </label>

            <label className="form-field form-field--full">
              <span className="form-label">Biografi</span>
              <textarea
                className="input"
                name="bio"
                rows={6}
                value={form.bio}
                onChange={onInput}
                placeholder="Skriv en minnestext eller biografi…"
              />
            </label>

            <div className="form-field form-field--full">
              <span className="form-label">Bilder</span>

              <input
                className="input"
                type="file"
                accept="image/*"
                multiple
                onChange={onFileChange}
                disabled={uploading}
              />

              <button
                type="button"
                className="btn"
                onClick={uploadImages}
                disabled={uploading || selectedFiles.length === 0}
                style={{ marginTop: 10 }}
              >
                {uploading ? "Laddar upp…" : "Ladda upp bilder"}
              </button>

              {selectedFiles.length > 0 && (
                <p className="muted" style={{ marginTop: 8 }}>
                  {selectedFiles.length} vald(a) bild(er).
                </p>
              )}

              {images.length > 0 && (
                <p className="muted" style={{ marginTop: 8 }}>
                  {images.length} bild(er) finns på minnessidan.
                </p>
              )}
            </div>
          </div>

          <div className="form-row" style={{ marginTop: 8 }}>
            <label className="chip">
              <input
                type="checkbox"
                name="isPublic"
                checked={!!form.isPublic}
                onChange={onCheck}
              />
              <span>Offentlig sida</span>
            </label>

            <label className="chip">
              <input
                type="checkbox"
                name="allowGuestLetters"
                checked={!!form.allowGuestLetters}
                onChange={onCheck}
              />
              <span>Tillåt gästbrev</span>
            </label>
          </div>

          <div className="form-actions" style={{ gap: 10 }}>
            <button
              type="button"
              className="btn"
              onClick={() => navigate(`/memorial/${memorial.slug}`)}
              disabled={saving}
              style={{
                background: "transparent",
                color: "#eae7e1",
                border: "1px solid rgba(255,255,255,.25)",
              }}
            >
              Avbryt
            </button>

            <button className="btn primary" type="submit" disabled={!canSave}>
              {saving ? "Sparar…" : "Spara ändringar"}
            </button>
          </div>
        </form>

        <div style={{ marginTop: 10, textAlign: "right" }}>
          <Link to={`/memorial/${memorial.slug}`} className="link-btn">
            ← Till minnessidan
          </Link>
        </div>
      </div>
    </section>
  );
}