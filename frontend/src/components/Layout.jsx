import React from 'react';
import { Outlet } from 'react-router-dom';
import Navbar from './Navbar';
import { useAuth } from '../context/AuthContext';

const Layout = () => {
  const { user, logout } = useAuth();

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900/20 to-slate-900">
      {user && <Navbar user={user} onLogout={logout} />}
      <main className="main-content page-transition">
        <Outlet />
      </main>
    </div>
  );
};

export default Layout;

