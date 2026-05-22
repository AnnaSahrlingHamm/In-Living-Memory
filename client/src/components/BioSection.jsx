import React, { useEffect, useMemo, useState } from 'react';

export default function BioSection({ memorial }) {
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