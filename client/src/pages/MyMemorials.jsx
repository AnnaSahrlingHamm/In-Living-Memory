import React, { useEffect, useState } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { api } from '../api'
import NavBar from '../components/NavBar'
import '../styles/mymemorials.css'
import {
  HOTSPOTS_3x3_MOBILE,
  HOTSPOTS_3x3_TABLET,
  HOTSPOTS_3x3_DESKTOP,
  HOTSPOTS_4x3_MOBILE,
  HOTSPOTS_4x3_TABLET,
  HOTSPOTS_4x3_DESKTOP,
} from '../helpers/shelfhotspots'

import wallMobile from '../assets/images/lantern-wall-mobile.webp'
import wallDesktop from '../assets/images/lantern-wall.webp'
import wallTablet from '../assets/images/lantern-wall.webp'
import lanternLit from '../assets/images/lit-lantern.png'
import lanternDim from '../assets/images/unlit-lantern.png'
import { useMe } from '../hooks/useMe'

export default function MyMemorials() {
  const [items, setItems] = useState([])
  const navigate = useNavigate()
  const { me, loading: meLoading } = useMe()

  useEffect(() => {
    api('/memorials/mine')
      .then(setItems)
      .catch(err => {
        if (String(err).includes('401')) navigate('/login')
      })
  }, [navigate])

  // 🔹 välj grid (9 eller 12 platser)
  const useFourPerShelf = items.length > 9
  const width = window.innerWidth

  let hotspots = HOTSPOTS_3x3_MOBILE
  if (width >= 1024) {
    hotspots = useFourPerShelf ? HOTSPOTS_4x3_DESKTOP : HOTSPOTS_3x3_DESKTOP
  } else if (width >= 768) {
    hotspots = useFourPerShelf ? HOTSPOTS_4x3_TABLET : HOTSPOTS_3x3_TABLET
  } else {
    hotspots = useFourPerShelf ? HOTSPOTS_4x3_MOBILE : HOTSPOTS_3x3_MOBILE
  }

  return (
    <section>
      <NavBar
        userName={me?.name || ''} 
        menuItems={[
          { label: 'Mina minnesidor', to: '/mymemorials' },
          { label: 'Skapa ny minnessida', to: '/addmemorial' },
          { label: 'Logga ut', href: '/api/auth/logout', to: '/login' },
        ]}
      />
      <section className="wall">
        <div className="wall-stage">
          <picture>
            <source media="(min-width:1024px)" srcSet={wallDesktop} />
            <source media="(min-width:768px)" srcSet={wallTablet} />
            <img className="wall-img" src={wallMobile} alt="Memorial wall" />
          </picture>

          {/* 🔹 mappa items → hotspots i samma ordning */}
          {hotspots.map((p, i) => (
            items[i] ? (
              <Link
                key={i}
                to={`/memorial/${items[i].slug}`}
                className="hotspot is-lit"
                style={{
                  left: `${p.x}%`,
                  top: `${p.y}%`,
                  backgroundImage: `url(${lanternLit})`,
                }}
              >
                <span className="label">{items[i].name}</span>
              </Link>
            ) : (
              <button
                key={i}
                className="hotspot"
                style={{
                  left: `${p.x}%`,
                  top: `${p.y}%`,
                  backgroundImage: `url(${lanternDim})`,
                  opacity: 0.35,
                }}
                onClick={() => navigate('/add')}
              >
                <span className="label">Ledig plats</span>
              </button>
            )
          ))}
        </div>
      </section>
    </section>
  )
}
