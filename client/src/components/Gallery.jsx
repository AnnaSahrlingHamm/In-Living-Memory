import React, { useEffect, useState, useMemo, useCallback } from "react";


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
<div style={{ position:'relative' }}>
<img className="resp" src={`http://localhost:3000${images[idx].imageUrl}`} alt="" />
{has>1 && (
<>
<button className="btn" style={{position:'absolute', top:8, left:8}} onClick={()=>go(-1)}>‹</button>
<button className="btn" style={{position:'absolute', top:8, right:8}} onClick={()=>go(1)}>›</button>
<div style={{position:'absolute', bottom:8, left:0, right:0, textAlign:'center'}}>
{images.map((_,i)=> (
<span key={i} style={{display:'inline-block', width:8, height:8, margin:3, borderRadius:999, border:'1px solid #999', background: i===idx? '#999':'#fff'}} />
))}
</div>
</>
)}
</div>
);
}