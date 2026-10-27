import { Outlet } from 'react-router-dom';
import { useState } from 'react';
import Sidebar from '../components/layout/Sidebar';
import Header from '../components/layout/Header';
<<<<<<< HEAD
import Footer from '../components/layout/Footer';
=======
import ConnectionBanner from '../components/common/ConnectionBanner';
>>>>>>> staging

export default function AdminLayout() {
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <div className="d-flex flex-column flex-root app-root">
      <div className="app-page flex-column flex-column-fluid">
        <Header onToggleSidebar={() => setMobileOpen((v) => !v)} />

        <div className="app-wrapper flex-column flex-row-fluid d-flex">
          <Sidebar className={mobileOpen ? 'mobile-open' : ''} />
          {mobileOpen && (
            <div className="app-sidebar-overlay" onClick={() => setMobileOpen(false)}></div>
          )}

<<<<<<< HEAD
          <div className="app-main flex-column flex-row-fluid" id="kt_app_main">
            <div className="app-content flex-column-fluid">
=======
          <div className="app-main flex-column flex-row-fluid" id="kt_app_main" style={{ display: 'flex', flexDirection: 'column', flex: 1 }}>
            <ConnectionBanner />
            <div className="app-content flex-column-fluid" style={{ flex: 1 }}>
>>>>>>> staging
              <div className="app-container container-fluid py-6">
                <Outlet />
              </div>
            </div>
<<<<<<< HEAD
            <Footer />
=======
            {/* <Footer /> */}
>>>>>>> staging
          </div>
        </div>
      </div>
    </div>
  );
}
