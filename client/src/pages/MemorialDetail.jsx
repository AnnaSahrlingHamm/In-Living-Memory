// src/pages/MemorialDetail.jsx
import React, { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import api from '../services/api';
import Gallery from '../components/Gallery';
import SiteHeader from '../components/SiteHeader';
import useMe from '../hooks/useMe';

import wallMobile from '../assets/images/lantern-wall-mobile.webp';
import wallDesktop from '../assets/images/lantern-wall.webp';
import wallTablet from '../assets/images/lantern-wall.webp';
import letterBox from '../assets/images/letterbox.png';
import BioSection from '../components/BioSection';

import '../styles/memorialdetail.css';

/* ===== Bio-sektion (enbart presentation) ===== */
function BioSection({ memorial }) {
  const [open, setOpen] = React.useState(false);
  if (!memorial) return null;

  const bio = memorial.bio || '';

  return (
    <div className="bio-card section-bio">
      <div className="muted" style={{ marginBottom: 8 }}>
        {memorial.birthDate || '—'} — {memorial.deathDate || '—'}
        {memorial.location ? ` • ${memorial.location}` : ''}
      </div>

      {bio && <h3>Biografi</h3>}
      {bio && (
        <>
          <div className={`bio-text ${open ? 'open' : ''}`}>{bio}</div>
          {bio.length > 280 && (
            <button
              className="link-btn"
              type="button"
              onClick={() => setOpen((v) => !v)}
            >
              {open ? 'Visa mindre' : 'Läs mer'}
            </button>
          )}
        </>
      )}
    </div>
  );
}

export default function MemorialDetail({ preview = false }) {
  const { slug } = useParams();
  const { user: me } = useMe();

  const [data, setData] = useState(null);
  const [entries, setEntries] = useState([]);
  const [images, setImages] = useState([]);
  const [form, setForm] = useState({ title: '', body: '' });
  const [loading, setLoading] = useState(false);
  const [justSent, setJustSent] = useState(false);
  const [error, setError] = useState("");

  const id = useMemo(() => data?.memorial?.id, [data]);
  const memorial = data?.memorial;

  // Förberett bildobjekt åt galleriet (med stöd för srcset när det finns)
 const preparedImages = useMemo(() => {
    return images.map((img) => ({
      src: img.src || img.imageUrl,
      srcset: img.srcset || undefined,
      sizes: "(max-width: 700px) 92vw, (max-width: 1200px) 80vw, 980px",
      alt: img.caption || "",
    }));
}, [images]);

  // Behörighet
  const canEdit =
    !!me && (me.role === 'admin' || me.id === (memorial?.ownerId ?? -1));

  // Hämta memorial + related via slug
  useEffect(() => {
  if (preview || !slug) return;

  setError("");

  api(`/memorials/slug/${slug}`)
    .then(setData)
    .catch((err) => {
      setError(err.message || "Kunde inte ladda minnessidan.");
    });
}, [slug, preview]);

  // Hämta brev och bilder när vi har ID
  useEffect(() => {
    if (preview || !id) return;
    Promise.all([api(`/memorials/${id}/entries`), api(`/memorials/${id}/images`)])
      .then(([rows, imgs]) => {
        setEntries(rows ?? []);
        setImages(imgs ?? []);
      })
      .catch(console.error);
  }, [id, preview]);

  // Skicka nytt brev
  const addEntry = async (e) => {
    e.preventDefault();
    if (preview || !id || loading) return;

    const payload = {
      title: (form.title || '').trim(),
      body: (form.body || '').trim(),
    };
      if (!payload.body) {
      setError("Brevet verkar vara tomt. Skriv några ord innan du skickar.");
    return;
  }

    try {
      setLoading(true);

      await api(`/memorials/${id}/entries`, {
        method: 'POST',
        body: payload,
      });

      setForm({ title: '', body: '' });
      setError("");

      // Hämta uppdaterad lista
      const rows = await api(`/memorials/${id}/entries`);
      setEntries(rows ?? []);

      // Animera “glow” en kort stund
      setJustSent(true);
      setTimeout(() => setJustSent(false), 1200);
    } catch (err) {
      console.error(err);

      setError(
        err.message ||
          "Brevet kunde inte skickas just nu. Försök igen om en liten stund."
      );
    } finally {
      setLoading(false);
    }
  };

  if (!data && error) {
  return <div className="container">{error}</div>;
  }

  if (!data) {
    return <div className="container">Laddar…</div>;
  }
  const { related } = data;

  return (
    <section
      className="memorial-wall"
      style={{
        '--bg-mobile': `url(${wallMobile})`,
        '--bg-tablet': `url(${wallTablet})`,
        '--bg-desktop': `url(${wallDesktop})`,
      }}
    >
      {/* Titel = den avlidnes namn */}
      <SiteHeader titleOverride={memorial?.name || ''} />

      <div className="memorial-sheet">
        <div className="memorial-grid">
          {/* Bildspel */}
          <div className="detail-hero section-hero" style={{ position: 'relative' }}>
            {canEdit && memorial?.slug && (
              <Link className="edit-chip" to={`/memorial/${memorial.slug}/edit`}>
                Redigera
              </Link>
            )}
            {preparedImages.length > 0 ? <Gallery images={preparedImages} /> : null}
          </div>

          {/* Bio */}
          <BioSection memorial={memorial} />

          {/* Brevformulär */}
          <div className="detail-body section-body">
            <form id="letter-form" onSubmit={addEntry} className="letter-form" noValidate>
              <h3>Skriv ett brev</h3>
              <br />
              <input
                className="input"
                placeholder="Titel (valfritt)"
                value={form.title}
                onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
                disabled={preview || loading}
              />
              <textarea
                className="input"
                rows={6}
                placeholder={preview ? '(Preview-läge – inget sparas)' : 'Dina ord…'}
                value={form.body}
                onChange={(e) => setForm((f) => ({ ...f, body: e.target.value }))}
                required
                disabled={preview || loading}
              />
            </form>

              {error && (
              <p className="letter-error" role="alert">
                {error}
              </p>
            )}

            <p className="muted" style={{ marginTop: 6, textAlign: 'center' }}>
              Tryck på brevlådan för att skicka brevet
            </p>
          </div>

          {/* Tidigare brev */}
          <div className="letters hero-card section-letters">
            <h3 className="mt-3">Tidigare brev</h3>
            {entries.length === 0 && <div className="muted">Inga brev ännu.</div>}
            {entries.map((en) => (
              <div key={en.id} className="row-item">
                <strong>{en.title || '—'}</strong>
                <span className="muted">
                  {new Date(en.createdAt).toLocaleDateString("sv-SE")}
                </span>
                <div
                  className="muted"
                  style={{ gridColumn: '1 / -1', whiteSpace: 'pre-wrap' }}
                >
                  {en.body}
                </div>
              </div>
            ))}
          </div>

          {/* Skicka-knapp (brevlådan) */}
          <button
            className={`fab ${justSent ? 'sent' : ''}`}
            type="submit"
            form="letter-form"
            title="Skicka brevet"
            disabled={loading || preview}
            aria-busy={loading ? 'true' : undefined}
            aria-label="Skicka brevet"
          >
            <img src={letterBox} alt="Skicka brevet" />
          </button>

          {/* Relaterade */}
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
  );
}
