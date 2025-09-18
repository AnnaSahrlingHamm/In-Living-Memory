import React, { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { api } from '../api'


export default function Search(){
const [params, setParams] = useSearchParams()
const [q, setQ] = useState(params.get('q')||'')
const [items, setItems] = useState([])


useEffect(()=>{ setParams(p=>{ p.set('q', q); return p }) }, [q])
useEffect(()=>{ api(`/memorials?q=${encodeURIComponent(q)}`).then(setItems) }, [q])


return (
<div className="container">
<h2>Sök minnessidor</h2>
<input className="input" placeholder="Sök på namn" value={q} onChange={e=>setQ(e.target.value)} />
<div className="grid cards" style={{marginTop:12}}>
{items.map(m=> (
<Link key={m.id} to={`/memorial/${m.slug}`} className="card">
{m.coverImageUrl && <img className="resp" src={`http://localhost:3000${m.coverImageUrl}`} alt="" />}
<h3 style={{marginBottom:4}}>{m.name}</h3>
<div className="muted">{m.birthDate||'—'} — {m.deathDate||'—'}</div>
</Link>
))}
</div>
</div>
)
}