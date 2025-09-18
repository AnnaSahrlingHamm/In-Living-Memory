import React, { useEffect, useState } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { api } from '../api'
import NavBar from '../components/NavBar'
import LayoutWrapper from '../layouts/LayoutWrapper'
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

export default function MyMemorials() {
  const [items, setItems] = useState([])
  const navigate = useNavigate()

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
    <LayoutWrapper>
      <NavBar title="My Memorials" />
      <section className="wall">
        <div className="wall-stage">
          <picture>
            <source media="(min-width:1024px)" srcSet={wallDesktop} />
            <source media="(min-width:768px)" srcSet={wallTablet} />
            <img className="wall-img" src={wallMobile} alt="Memorial wall" />
          </picture>

          {/* 🔹 mappa items → hotspots i samma ordning */}
          {hotspots.map((p, i) => {
            const item = items[i] // i = plats i ordningen (rad för rad)
            const lit = !!item
            const style = {
              left: `${p.x}%`,
              top: `${p.y}%`,
              backgroundImage: `url(${lit ? lanternLit : lanternDim})`,
            }

            return item ? (
              <Link
                key={i}
                to={`/memorial/${item.slug}`}
                className={`hotspot ${lit ? 'is-lit' : ''}`}
                style={style}
              >
                <span className="label">{item.name}</span>
              </Link>
            ) : (
              <button
                key={i}
                className="hotspot"
                style={{ ...style, opacity: 0.35 }}
                onClick={() => navigate('/add')}
              >
                <span className="label">Ledig plats</span>
              </button>
            )
          })}
        </div>
      </section>
    </LayoutWrapper>
  )
}
