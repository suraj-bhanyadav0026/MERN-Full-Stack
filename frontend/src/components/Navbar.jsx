import React from 'react';
import { Link } from 'react-router-dom';
import { LogOut, Plus, LayoutDashboard, User } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

const Navbar = ({ user, onLogout }) => {
  return (
    <nav className="bg-slate-900/80 backdrop-blur-md border-b border-slate-800 sticky top-0 z-50">
      <div className="max-w-7xl mx-auto px-6">
        <div className="flex items-center justify-between h-16">
          <Link to="/" className="flex items-center gap-2 text-2xl font-bold bg-gradient-to-r from-purple-400 to-pink-400 bg-clip-text text-transparent">
            AI Tasks
          </Link>
          
          <div className="flex items-center gap-4">
            {user && (
              <>
                <Link to="/tasks/new" className="btn btn-primary">
                  <Plus size={18} />
                  New Task
                </Link>
                <Link to="/dashboard" className="p-2 text-slate-400 hover:text-white transition-colors">
                  <LayoutDashboard size={20} />
                </Link>
                <div className="w-8 h-8 bg-gradient-to-r from-purple-500 to-pink-500 rounded-full flex items-center justify-center text-white font-semibold text-sm">
                  {user.username?.[0]?.toUpperCase()}
                </div>
                <button onClick={onLogout} className="p-2 text-slate-400 hover:text-white transition-colors">
                  <LogOut size={20} />
                </button>
              </>
            )}
          </div>
        </div>
      </div>
    </nav>
  );
};

export default Navbar;

