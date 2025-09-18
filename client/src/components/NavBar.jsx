// src/components/NavBar.jsx
import React, { useEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'

/**
 * Props:
 *  - title?: string
 *  - left?: ReactNode
 *  - right?: ReactNode
 *  - userName?: string
 *  - menuItems?: { label: string, to?: string, href?: string, onClick?: () => void }[]
 */
export default function NavBar({ title = 'Memorials', left, right, userName, menuItems = [] }) {
  const [open, setOpen] = useState(false)
  const rootRef = useRef(null)      // ← VIKTIG
  const buttonRef = useRef(null)    // ← VIKTIG

  // refs för varje menyitem (roving tabindex)
  const itemRefs = useMemo(() => menuItems.map(() => React.createRef()), [menuItems.length])

  // Stäng vid klick utanför
  useEffect(() => {
    const onDown = (e) => {
      if (!open) return
      if (rootRef.current && !rootRef.current.contains(e.target)) setOpen(false)
    }
    document.addEventListener('mousedown', onDown)
    return () => document.removeEventListener('mousedown', onDown)
  }, [open])

  // När menyn öppnas: fokusera första item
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
      className: 'btn',
      style: { width: '100%', marginBottom: 8, textAlign: 'left' },
      onKeyDown: onMenuKeyDown,
      onClick: () => { setOpen(false); it.onClick?.() },
    }
    if (it.to) return <Link key={i} to={it.to} {...commonProps}>{it.label}</Link>
    if (it.href) return <a key={i} href={it.href} {...commonProps}>{it.label}</a>
    return <button key={i} type="button" {...commonProps}>{it.label}</button>
  }

  return (
    <div className="container" style={{ paddingBottom: 0 }}>
      <div
        className="row"
        style={{ justifyContent: 'space-between', alignItems: 'center' }}
        ref={rootRef}
      >
        {/* Vänster: menyknapp eller custom left */}
        <div style={{ position: 'relative' }}>
          {left ?? (
            <button
              ref={buttonRef}
              className="chip"
              aria-haspopup="menu"
              aria-expanded={open}
              aria-controls="nav-menu"
              onClick={() => setOpen(v => !v)}
              onKeyDown={onButtonKeyDown}
              type="button"
            >
              Menu
            </button>
          )}

          {open && menuItems.length > 0 && (
            <nav
              id="nav-menu"
              role="menu"
              aria-label="Main menu"
              className="hero-card"
              style={{ position: 'absolute', top: 48, left: 0, padding: 10, width: 240, borderRadius: 16 }}
              onKeyDown={onMenuKeyDown}
            >
              {menuItems.map(renderItem)}
            </nav>
          )}
        </div>

        {/* Titel */}
        <h2 style={{ margin: 0 }}>{title}</h2>

        {/* Höger: userName eller right */}
        <div style={{ minWidth: 80, display: 'flex', justifyContent: 'flex-end' }}>
          {userName ? <span className="chip">Hej, {userName}</span> : (right ?? <span className="chip" aria-hidden> </span>)}
        </div>
      </div>
    </div>
  )
}
