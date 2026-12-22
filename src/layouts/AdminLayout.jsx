
/**
 * Responsive layout for EcoLanka admin
 * and system manager pages.
 */

import React, { useState, useEffect } from 'react';

import {
  Outlet,
  useLocation,
  Link,
  useNavigate,
} from 'react-router-dom';

import { useAuth } from '../context/AuthContext';
import AdminSidebar from '../components/AdminSidebar';
import ManagerSidebar from '../components/ManagerSidebar';

import {
  HiUserCircle,
  HiBars3,
  HiXMark,
} from 'react-icons/hi2';

export default function AdminLayout() {
  const { user, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  const [profileDropdownOpen, setProfileDropdownOpen] =
    useState(false);

  const [sidebarOpen, setSidebarOpen] = useState(false);

  const pathnames = location.pathname
    .split('/')
    .filter(Boolean);

  // Close menus when navigating to another page.
  useEffect(() => {
    setSidebarOpen(false);
    setProfileDropdownOpen(false);
  }, [location.pathname]);

  // Close the mobile sidebar using Escape.
  useEffect(() => {
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        setSidebarOpen(false);
        setProfileDropdownOpen(false);
      }
    };

    window.addEventListener('keydown', handleKeyDown);

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <div className="flex h-screen overflow-hidden bg-gray-50">

      {/* Mobile Sidebar Overlay */}
      {sidebarOpen && (
        <button
          type="button"
          aria-label="Close navigation menu"
          onClick={() => setSidebarOpen(false)}
          className="fixed inset-0 bg-black/50 z-40 lg:hidden"
        />
      )}

      {/* Responsive Sidebar */}
      <aside
        id="admin-navigation"
        className={`
          fixed inset-y-0 left-0 z-50
          flex-shrink-0
          lg:static lg:block
          ${sidebarOpen ? 'block' : 'hidden'}
        `}
        onClick={(event) => {
          if (event.target.closest('a')) {
            setSidebarOpen(false);
          }
        }}
      >

        {/* Mobile Close Button */}
        <button
          type="button"
          aria-label="Close sidebar"
          onClick={() => setSidebarOpen(false)}
          className="absolute top-2 right-2 z-10 p-1 rounded-md text-white hover:bg-gray-700 lg:hidden"
        >
          <HiXMark className="w-6 h-6" />
        </button>

        {/* Sidebar Based on Role */}
        {user?.role === 'manager' ? (
          <ManagerSidebar />
        ) : (
          <AdminSidebar />
        )}

      </aside>

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col overflow-hidden">

        {/* Responsive Top Bar */}
        <header className="bg-white shadow-sm h-16 flex-shrink-0 flex items-center justify-between gap-3 px-3 sm:px-6 lg:px-8 z-10">

          {/* Left Section */}
          <div className="flex items-center min-w-0 gap-3">

            {/* Mobile Hamburger Button */}
            <button
              type="button"
              aria-label="Open navigation menu"
              aria-controls="admin-navigation"
              aria-expanded={sidebarOpen}
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden flex-shrink-0 p-2 rounded-md text-gray-700 hover:bg-gray-100"
            >
              <HiBars3 className="w-6 h-6" />
            </button>

            {/* Mobile Page Title */}
            <span className="sm:hidden text-sm font-semibold text-gray-800 capitalize truncate">
              {pathnames[pathnames.length - 1]
                ?.replace(/-/g, ' ')}
            </span>

            {/* Desktop Breadcrumbs */}
            <div className="hidden sm:flex flex-wrap items-center text-sm text-gray-500">

              <Link
                to="/dashboard"
                className="hover:text-eco-ocean transition-colors"
              >
                Home
              </Link>

              {pathnames.map((value, index) => {
                const last =
                  index === pathnames.length - 1;

                const to =
                  `/${pathnames.slice(0, index + 1).join('/')}`;

                const isRoleRoot =
                  to === '/admin' || to === '/manager';

                const linkTarget =
                  isRoleRoot ? `${to}/dashboard` : to;

                return (
                  <span
                    key={to}
                    className="flex items-center"
                  >
                    <span className="mx-2">/</span>

                    {last ? (
                      <span className="text-gray-800 font-medium capitalize">
                        {value.replace(/-/g, ' ')}
                      </span>
                    ) : (
                      <Link
                        to={linkTarget}
                        className="hover:text-eco-ocean transition-colors capitalize"
                      >
                        {value.replace(/-/g, ' ')}
                      </Link>
                    )}

                  </span>
                );
              })}

            </div>
          </div>

          {/* User Profile */}
          <div className="relative flex flex-shrink-0 items-center gap-3">

            <span className="hidden sm:block text-sm font-medium text-gray-700">
              {user?.name || 'Admin User'}
            </span>

            <button
              type="button"
              aria-label="User profile menu"
              aria-expanded={profileDropdownOpen}
              onClick={() =>
                setProfileDropdownOpen(prev => !prev)
              }
              className="focus:outline-none rounded-full flex items-center"
            >
              {user?.avatar ? (
                <img
                  src={user.avatar}
                  alt="User Avatar"
                  className="h-9 w-9 rounded-full object-cover border border-gray-200"
                />
              ) : (
                <HiUserCircle className="h-10 w-10 text-gray-400" />
              )}
            </button>

            {/* Profile Dropdown */}
            {profileDropdownOpen && (
              <div className="absolute right-0 top-full mt-2 w-48 bg-white rounded-md shadow-lg py-1 border border-gray-100 z-50">

                <Link
                  to={`/${
                    user?.role === 'manager'
                      ? 'manager'
                      : 'admin'
                  }/profile`}
                  className="block px-4 py-2 text-sm text-gray-700 hover:bg-gray-50"
                  onClick={() =>
                    setProfileDropdownOpen(false)
                  }
                >
                  Profile Settings
                </Link>

                <button
                  type="button"
                  onClick={() => {
                    setProfileDropdownOpen(false);
                    handleLogout();
                  }}
                  className="block w-full text-left px-4 py-2 text-sm text-red-600 hover:bg-red-50"
                >
                  Sign out
                </button>

              </div>
            )}

          </div>
        </header>

        {/* Responsive Main Content */}
        <main className="flex-1 min-w-0 p-2 sm:p-4 lg:p-8 overflow-auto">
          <Outlet />
        </main>

      </div>
    </div>
  );
}
