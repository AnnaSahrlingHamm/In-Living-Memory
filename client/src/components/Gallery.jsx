import React from "react";
import "../styles/gallery.css";

/**
 * images: Array av objekt från API:t
 *  - src:    primär URL (t.ex. 1200/1600px)
 *  - srcset: "480w, 800w, 1200w, 1600w" variantsträng
 *  - alt:    valfritt
 */
export default function Gallery({ images = [] }) {
  const [i, setI] = React.useState(0);
  const go = (d) => setI((v) => (images.length ? (v + d + images.length) % images.length : 0));
  if (!images.length) return null;

  const it = images[i];

  return (
    <div className="resp gallery">
      <button className="nav prev" onClick={() => go(-1)} aria-label="Föregående">‹</button>

      <picture>
        {/* valfri framtids-hook för AVIF */}
        {/* <source type="image/avif" srcSet={it.srcsetAvif} sizes={it.sizes} /> */}
        <img
          src={it.src}
          srcSet={it.srcset}
          sizes={it.sizes || "(max-width: 700px) 92vw, (max-width: 1200px) 80vw, 980px"}
          alt={it.alt || ""}
          loading="lazy"
          decoding="async"
        />
      </picture>

      <button className="nav next" onClick={() => go(+1)} aria-label="Nästa">›</button>

      <div className="dots">
        {images.map((_, idx) => (
          <button
            key={idx}
            aria-label={`Bild ${idx + 1}`}
            className={idx === i ? "dot active" : "dot"}
            onClick={() => setI(idx)}
          />
        ))}
      </div>
    </div>
  );
}
