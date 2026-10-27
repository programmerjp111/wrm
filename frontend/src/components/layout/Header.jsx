import { useLocation, useNavigate } from 'react-router-dom';
import { useState } from 'react';
import { pageTitles } from '../../routes/navConfig';
<<<<<<< HEAD
import { currentUser } from '../../mock/currentUser';
=======
import { useAuth } from '../../context/AuthContext';
>>>>>>> staging
import Avatar from '../common/Avatar';
import Icon from '../common/Icon';
import ChangePasswordModal from '../modals/ChangePasswordModal';

export default function Header({ onToggleSidebar }) {
  const location = useLocation();
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);
  const [passwordModalOpen, setPasswordModalOpen] = useState(false);
  const title = pageTitles[location.pathname]
    || Object.entries(pageTitles).find(([path]) => location.pathname.startsWith(`${path}/`))?.[1]
    || 'Dashboard';

<<<<<<< HEAD
  function handleLogout() {
    setMenuOpen(false);
=======
  const { auth, logout } = useAuth();
  const user = auth?.user;
  const fullName = user ? `${user.first_name} ${user.last_name}` : '';

  function handleLogout() {
    setMenuOpen(false);
    logout();
>>>>>>> staging
    navigate('/sign-in');
  }

  function handleMyProfile() {
    setMenuOpen(false);
    navigate('/profile');
  }

  function handleChangePassword() {
    setMenuOpen(false);
    setPasswordModalOpen(true);
  }

  return (
    <div id="kt_app_header" className="app-header">
      <div className="app-container container-fluid d-flex align-items-center justify-content-between py-3">
        <div className="d-flex align-items-center gap-4">
          <button
            type="button"
            className="app-sidebar-toggle-btn btn btn-icon btn-light btn-sm"
            onClick={onToggleSidebar}
            aria-label="Toggle sidebar"
          >
            <Icon name="abstract-14" className="fs-2" />
          </button>
          <h1 className="fs-4 fw-bold text-dark m-0">{title}</h1>
        </div>

        <div className="d-flex align-items-center gap-2">
          <div className="btn btn-icon btn-light btn-sm">
            <Icon name="sms" className="fs-2" />
          </div>
          <div className="btn btn-icon btn-light btn-sm">
            <Icon name="notification-bing" className="fs-2" />
          </div>

          <div className="position-relative ms-2">
            <div
              className="cursor-pointer"
              onClick={() => setMenuOpen((v) => !v)}
              role="button"
            >
<<<<<<< HEAD
              <Avatar name={currentUser.name} src={currentUser.avatar} size={35} />
=======
              <Avatar name={fullName} src={user?.profile_photo_url} size={35} />
>>>>>>> staging
            </div>

            {menuOpen && (
              <>
                <div
                  className="menu menu-sub menu-sub-dropdown menu-column menu-rounded menu-gray-800 menu-state-bg fw-semibold py-4 fs-6 w-250px show position-absolute end-0 mt-2"
                  style={{ zIndex: 1000 }}
                >
                  <div className="menu-item px-3">
                    <div className="menu-content d-flex align-items-center px-3">
<<<<<<< HEAD
                      <Avatar name={currentUser.name} src={currentUser.avatar} size={40} className="me-3" />
                      <div className="d-flex flex-column">
                        <span className="fw-bold">{currentUser.name}</span>
                        <span className="fw-semibold text-muted fs-8">{currentUser.email}</span>
=======
                      <Avatar name={fullName} src={user?.profile_photo_url} size={40} className="me-3" />
                      <div className="d-flex flex-column">
                        <span className="fw-bold">{fullName}</span>
                        <span className="fw-semibold text-muted fs-8">{user?.email}</span>
>>>>>>> staging
                      </div>
                    </div>
                  </div>
                  <div className="separator my-2"></div>
                  <div className="menu-item px-3">
                    <span className="menu-link px-5" onClick={handleMyProfile}>
                      My Profile
                    </span>
                  </div>
                  <div className="menu-item px-3">
                    <span className="menu-link px-5" onClick={handleChangePassword}>
                      Change Password
                    </span>
                  </div>
                  <div className="separator my-2"></div>
                  <div className="menu-item px-3">
                    <span className="menu-link px-5" onClick={handleLogout}>
                      Logout
                    </span>
                  </div>
                </div>
                <div
                  className="position-fixed top-0 start-0 w-100 h-100"
                  style={{ zIndex: 999 }}
                  onClick={() => setMenuOpen(false)}
                ></div>
              </>
            )}
          </div>
        </div>
      </div>

      <ChangePasswordModal open={passwordModalOpen} onClose={() => setPasswordModalOpen(false)} />
    </div>
  );
}
