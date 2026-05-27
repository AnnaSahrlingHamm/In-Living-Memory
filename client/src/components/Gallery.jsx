import React from "react";
import "../styles/gallery.css";

export default function Gallery({ images = [] }) {
  const [i, setI] = React.useState(0);

  React.useEffect(() => {
    if (i >= images.length) {
      setI(0);
    }
  }, [images.length, i]);

  const validImages = images.filter((img) => Boolean(img?.src));

  const go = (d) => {
    setI((v) =>
      validImages.length ? (v + d + validImages.length) % validImages.length : 0
    );
  };

  if (!validImages.length) return null;

  const it = validImages[i];

  return (
    <div className="resp gallery">
      {validImages.length > 1 && (
        <button
          className="nav prev"
          type="button"
          onClick={() => go(-1)}
          aria-label="Föregående bild"
        >
          ‹
        </button>
      )}

      <picture>
        <img
          src={it.src}
          srcSet={it.srcset || undefined}
          sizes={
            it.sizes ||
            "(max-width: 700px) 92vw, (max-width: 1200px) 80vw, 980px"
          }
          alt={it.alt || ""}
          loading="lazy"
          decoding="async"
          onError={(e) => {
            console.warn("Image failed to load:", it.src);
            e.currentTarget.style.display = "none";
          }}
        />
      </picture>

      {validImages.length > 1 && (
        <button
          className="nav next"
          type="button"
          onClick={() => go(1)}
          aria-label="Nästa bild"
        >
          ›
        </button>
      )}

      {validImages.length > 1 && (
        <div className="dots">
          {validImages.map((_, idx) => (
            <button
              key={idx}
              type="button"
              aria-label={`Bild ${idx + 1}`}
              className={idx === i ? "dot active" : "dot"}
              onClick={() => setI(idx)}
            />
          ))}
        </div>
      )}
    </div>
  );
}