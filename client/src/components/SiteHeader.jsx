// src/components/SiteHeader.jsx
import React from 'react';
import { useNavigate } from 'react-router-dom';
import useMe from '../hooks/useMe';       
import NavBar from './NavBar';
import api from '../services/api';

export default function SiteHeader({ titleOverride }) {
  const { user, loading } = useMe();      
  const navigate = useNavigate();

  async function logout() {
    try {
      await api('/auth/logout', { method: 'POST' });
    } catch {}
    window.location.assign('/login');
  }

  const items = user
    ? [
        { label: 'Mina minnessidor', to: '/mymemorials' },
        { label: 'Skapa ny minnessida', to: '/addmemorial' },
        { label: 'Logga ut', onClick: logout },
      ]
    : [{ label: 'Logga in', to: '/login' }];

  const displayName =
    (user?.name && user.name.trim()) ||
    (user?.username && user.username.trim()) ||
    (user?.email ? user.email.split('@')[0] : '');

  return (
    <NavBar
      userName={displayName}
      menuItems={items}
      titleOverride={titleOverride}
    />
  );
}
