import React from 'react'
import '../styles/layoutwrapper.css'


export default function LayoutWrapper({ children }) {
  return (
    <div className="shell">
      <section className="panel">
        {children}
      </section>
    </div>
  )
}
