// src/components/SiteHeader.jsx
import React from 'react';
import { useNavigate } from 'react-router-dom';
import { useMe } from '../hooks/useMe';
import NavBar from './NavBar';
import { api } from '../api';

export default function SiteHeader({ titleOverride }) {
  const { me } = useMe();
  const navigate = useNavigate();

  const logout = async () => {
    try {
      await api('/auth/logout', { method: 'POST' }); // VIKTIGT: POST
    } catch {}
    // Hård redirect rensar ev. cache i minnet
    window.location.assign('/login');
    // Alternativt: navigate('/login', { replace: true });
  };

  const items = me ? [
    { label: 'Mina minnessidor', to: '/mymemorials' },
    { label: 'Skapa ny minnessida', to: '/addmemorial' },
    { label: 'Logga ut', onClick: logout },
  ] : [
    { label: 'Logga in', to: '/login' },
  ];

 const displayName = (me?.name?.trim()) || (me?.email?.split('@')[0]) || '';

  return (
    <NavBar
      userName={displayName}
      menuItems={items}
      titleOverride={titleOverride}
    />
  );
}
