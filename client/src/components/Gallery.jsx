import React, { useEffect, useState, useMemo, useCallback } from "react";
import '../styles/gallery.css'
import api from "../api";


export default function Gallery({ images = [], auto = true, interval = 4000 }){
const [idx, setIdx] = useState(0);
const has = images?.length || 0;


useEffect(()=>{
if (!auto || has < 2) return;
const t = setInterval(()=> setIdx(i => (i+1)%has), interval);
return ()=> clearInterval(t);
}, [auto, interval, has]);


const go = useCallback((d)=> setIdx(i => (i + d + has) % has), [has]);
if (!has) return null;


return (
<div className="gallery">
  <img src={`http://localhost:3000${images[idx].imageUrl}`} alt="" />
  {has > 1 && (
    <>
      <button onClick={() => go(-1)}>‹</button>
      <button onClick={() => go(1)}>›</button>
      <div className="gallery-dots">
        {images.map((_, i) => (
          <span
            key={i}
            className={i === idx ? "active" : ""}
            onClick={() => setIdx(i)}
          />
        ))}
      </div>
    </>
  )}
</div>
)}