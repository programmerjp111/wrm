import { useEffect, useState } from 'react';
import { NavLink } from 'react-router-dom';
import { navGroups } from '../../routes/navConfig';
import { useAuth } from '../../context/AuthContext';
import Icon from '../common/Icon';

export default function Sidebar({ className = '' }) {
  const { auth } = useAuth();
  const isAdmin = auth?.user?.type === 'admin';
  const [collapsed, setCollapsed] = useState(false);

  useEffect(() => {
    document.body.setAttribute('data-kt-app-sidebar-minimize', collapsed ? 'on' : 'off');
    return () => document.body.removeAttribute('data-kt-app-sidebar-minimize');
  }, [collapsed]);

  return (
    <div id="kt_app_sidebar" className={`app-sidebar flex-column ${className}`}>
      <div
        className="app-sidebar-logo px-6 d-flex align-items-center justify-content-center position-relative"
        style={{ flexShrink: 0 }}
      >
        <img
          src="/assets/media/logos/wlogo_white.png"
          alt="Wilhelmina Rocky Mountains"
          className="app-sidebar-logo-default"
          style={{ maxHeight: 64, maxWidth: '100%', width: 'auto', objectFit: 'contain' }}
        />
        <img
          src="/assets/media/logos/w_logo_white.png"
          alt="Wilhelmina Rocky Mountains"
          className="app-sidebar-logo-minimize"
          style={{ maxHeight: 44, maxWidth: '100%', width: 'auto', objectFit: 'contain' }}
        />
        <div
          id="kt_app_sidebar_toggle"
          className={`app-sidebar-toggle btn btn-icon btn-shadow btn-sm btn-color-muted btn-active-color-primary h-30px w-30px position-absolute top-50 start-100 translate-middle rotate ${collapsed ? 'active' : ''}`}
          onClick={() => setCollapsed((c) => !c)}
          role="button"
          aria-label="Toggle sidebar collapse"
        >
          <Icon name="black-left-line" className="fs-3 rotate-180" />
        </div>
      </div>

      <div className="app-sidebar-menu overflow-hidden flex-column-fluid">
        <div className="app-sidebar-wrapper hover-scroll-overlay-y my-2" data-kt-scroll="true">
          <div className="menu menu-column menu-rounded menu-sub-indention fw-semibold fs-6 px-3">
            {navGroups.map((group) => {
              const visibleItems = group.items.filter((item) => !item.adminOnly || isAdmin);
              if (visibleItems.length === 0) return null;
              return (
              <div className="menu-item pt-3" key={group.label}>
                <div className="menu-content">
                  <span className="menu-heading fw-bold text-uppercase fs-8">{group.label}</span>
                </div>
                {visibleItems.map((item) => (
                  <div className="menu-item" key={item.to}>
                    <NavLink
                      to={item.to}
                      className={({ isActive }) => `menu-link ${isActive ? 'active' : ''}`}
                      title={item.label}
                    >
                      <span className="menu-icon">
                        <Icon name={item.icon} className="fs-2" />
                      </span>
                      <span className="menu-title">{item.label}</span>
                    </NavLink>
                  </div>
                ))}
              </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
