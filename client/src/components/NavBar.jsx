// src/components/NavBar.jsx
import React, { useEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import '../styles/navbar.css'

/**
 * Props:
 *  - userName?: string
 *  - menuItems?: { label: string, to?: string, href?: string, onClick?: () => void }[]
 *  - right?: ReactNode (valfritt – ikon etc)
 */
export default function NavBar({ userName, menuItems = [], right, titleOverride }) {
  const [open, setOpen] = useState(false)
  const rootRef = useRef(null)
  const buttonRef = useRef(null)

  // refs till menyobjekt för keyboard-nav
  const itemRefs = useMemo(() => menuItems.map(() => React.createRef()), [menuItems.length])

  // stäng vid klick utanför
  useEffect(() => {
    const onDown = (e) => {
      if (!open) return
      if (rootRef.current && !rootRef.current.contains(e.target)) setOpen(false)
    }
    document.addEventListener('mousedown', onDown)
    return () => document.removeEventListener('mousedown', onDown)
  }, [open])

  // fokusera första item när menyn öppnas
  useEffect(() => {
    if (open && itemRefs[0]?.current) setTimeout(() => itemRefs[0]?.current?.focus(), 0)
  }, [open, itemRefs])

  const onButtonKeyDown = (e) => {
    if (e.key === 'ArrowDown' || e.key === 'Enter' || e.key === ' ') {
      e.preventDefault()
      setOpen(true)
    }
    if (e.key === 'Escape') setOpen(false)
  }

  const focusByIndex = (i) => itemRefs[i]?.current?.focus()
  const onMenuKeyDown = (e) => {
    const currentIndex = itemRefs.findIndex(r => r.current === document.activeElement)
    const last = itemRefs.length - 1
    switch (e.key) {
      case 'Escape':
        e.preventDefault(); setOpen(false); buttonRef.current?.focus(); break
      case 'ArrowDown':
        e.preventDefault(); focusByIndex(currentIndex >= 0 && currentIndex < last ? currentIndex + 1 : 0); break
      case 'ArrowUp':
        e.preventDefault(); focusByIndex(currentIndex > 0 ? currentIndex - 1 : last); break
      case 'Home':
        e.preventDefault(); focusByIndex(0); break
      case 'End':
        e.preventDefault(); focusByIndex(last); break
      default: break
    }
  }

  const renderItem = (it, i) => {
    const commonProps = {
      ref: itemRefs[i],
      role: 'menuitem',
      tabIndex: -1,
      className: 'menu-btn',
      onKeyDown: onMenuKeyDown,
      onClick: () => { setOpen(false); it.onClick?.() },
    }
    if (it.to) return <Link key={i} to={it.to} {...commonProps}>{it.label}</Link>
    if (it.href) return <a key={i} href={it.href} {...commonProps}>{it.label}</a>
    return <button key={i} type="button" {...commonProps}>{it.label}</button>
  }

  const titleText = titleOverride ?? (userName ? `Välkommen, ${userName}` : 'Välkommen');

  return (
    <header className="navbar" ref={rootRef}>
      <div className="navbar-inner">
        {/* Vänster: menyknapp */}
          <div className="navbar-left" onMouseEnter={() => setOpen(true)}onMouseLeave={() => setOpen(false)}>
            <span
              ref={buttonRef}
              className="menu-text"
              role="button"
              tabIndex={0}
              aria-haspopup="menu"
              aria-expanded={open}
              aria-controls="nav-menu"
              onClick={() => setOpen(v => !v)}
              onKeyDown={onButtonKeyDown}
            >
              Meny
            </span>

            {open && menuItems.length > 0 && (
              <nav
                id="nav-menu"
                role="menu"
                aria-label="Huvudmeny"
                className="menu-panel"
                onKeyDown={onMenuKeyDown}
              >
                {menuItems.map(renderItem)}
              </nav>
            )}
          </div>

        {/* Titel i mitten */}
        <h1 className="navbar-title">{titleText}</h1>

        {/* Höger (valfritt) */}
        <div className="navbar-right">
          {right ?? null}
        </div>
      </div>
    </header>
  )
}
