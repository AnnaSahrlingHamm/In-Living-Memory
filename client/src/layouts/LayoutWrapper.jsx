import React from 'react'


export default function LayoutWrapper({ children }) {
  return (
    <div className="shell">
      <section className="panel">
        {children}
      </section>
    </div>
  )
}
