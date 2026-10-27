import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
<<<<<<< HEAD

export default function SignIn() {
  const navigate = useNavigate();
=======
import { useAuth } from '../../context/AuthContext';

export default function SignIn() {
  const navigate = useNavigate();
  const { login } = useAuth();
>>>>>>> staging
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

<<<<<<< HEAD
  function handleSubmit(e) {
    e.preventDefault();
    setError('');

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setError('Enter a valid email address.');
      return;
    }
    if (!password) {
      setError('Password is required.');
      return;
    }

    setSubmitting(true);
    // No backend yet — mock login, then continue to the dashboard.
    setTimeout(() => {
      setSubmitting(false);
      navigate('/dashboard');
    }, 900);
=======
  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    if (!email) { setError('Email is required.'); return; }
    if (!password) { setError('Password is required.'); return; }

    setSubmitting(true);
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json();
      if (!res.ok) { setError(data.message || 'Login failed.'); return; }
      login(data);
      navigate('/dashboard');
    } catch {
      setError('Could not connect to server.');
    } finally {
      setSubmitting(false);
    }
>>>>>>> staging
  }

  return (
    <div
      id="kt_app_root"
      className="d-flex flex-column flex-root"
      style={{
        backgroundImage: "url('/assets/media/auth/bg10-dark.jpeg')",
        backgroundSize: 'cover',
        backgroundAttachment: 'fixed',
        backgroundPosition: 'center',
        minHeight: '100vh',
      }}
    >
      <div className="d-flex flex-column flex-lg-row flex-column-fluid">
        <div className="d-flex flex-lg-row-fluid">
          <div className="d-flex flex-column flex-center pb-0 pb-lg-10 p-10 w-100">
            <div className="text-center mb-6">
<<<<<<< HEAD
                <img
                  src="/assets/media/logos/wlogo_white.png"
                  alt="Wilhelmina Rocky Mountains"
                  style={{
                  width: '300px',
                  height: 'auto',
                }}
                />
              {/* <div
                className="fw-bold fs-2 text-white text-uppercase"
                style={{ letterSpacing: '.2em' }}
              >
                Wilhelmina
              </div>
              <div
                className="fs-8 text-gray-400 text-uppercase mt-1"
                style={{ letterSpacing: '.4em' }}
              >
                Rocky Mountains
              </div> */}
            </div>
            <div className="text-gray-400 fs-base text-center fw-semibold" style={{ maxWidth: 600 }}>
            Wilhelmina Rocky Mountains is the largest full-service model, talent, and artist agency representing the entire Rocky Mountain region. Renowned for our unparalleled commitment to both clients and talent, we specialize in providing regional opportunities while also scouting, developing, and managing models in major markets around the world.
=======
              <img
                src="/assets/media/logos/wlogo_white.png"
                alt="Wilhelmina Rocky Mountains"
                style={{ width: '300px', height: 'auto' }}
              />
            </div>
            <div className="text-gray-400 fs-base text-center fw-semibold" style={{ maxWidth: 600 }}>
              Wilhelmina Rocky Mountains is the largest full-service model, talent, and artist agency representing the entire Rocky Mountain region.
>>>>>>> staging
            </div>
          </div>
        </div>

        <div className="d-flex flex-column-fluid flex-lg-row-auto justify-content-center justify-content-lg-end p-12">
          <div className="bg-body d-flex flex-column flex-center rounded-4 w-md-600px p-10">
            <div className="d-flex flex-center flex-column align-items-stretch h-lg-100 w-md-400px">
              <div className="d-flex flex-center flex-column flex-column-fluid pb-15 pb-lg-20">
                <form className="form w-100" onSubmit={handleSubmit} noValidate>
                  <div className="text-center mb-11">
                    <h1 className="text-dark fw-bolder mb-3">Welcome to Admin Panel</h1>
                    <div className="text-gray-500 fw-semibold fs-6">To get started, please sign in</div>
                  </div>

<<<<<<< HEAD
                  {error && (
                    <div className="alert alert-danger py-3 mb-6">{error}</div>
                  )}

                  <div className="fv-row mb-8">
                    <input
                      type="text"
                      placeholder="Email"
                      name="email"
                      autoComplete="off"
=======
                  {error && <div className="alert alert-danger py-3 mb-6">{error}</div>}

                  <div className="fv-row mb-8">
                    <input
                      type="email"
                      placeholder="Email"
                      name="email"
                      autoComplete="email"
>>>>>>> staging
                      className="form-control bg-transparent"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                    />
                  </div>

                  <div className="fv-row mb-3">
                    <input
                      type="password"
                      placeholder="Password"
                      name="password"
<<<<<<< HEAD
                      autoComplete="off"
=======
                      autoComplete="current-password"
>>>>>>> staging
                      className="form-control bg-transparent"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                    />
                  </div>

                  <div className="d-flex flex-stack flex-wrap gap-3 fs-base fw-semibold mb-8">
                    <div></div>
                    <a href="#" className="link-primary" onClick={(e) => e.preventDefault()}>
                      Forgot Password ?
                    </a>
                  </div>

                  <div className="d-grid mb-10">
                    <button type="submit" className="btn btn-primary" disabled={submitting}>
                      {submitting ? (
                        <span>
                          Please wait...
                          <span className="spinner-border spinner-border-sm align-middle ms-2"></span>
                        </span>
                      ) : (
                        <span>Sign In</span>
                      )}
                    </button>
                  </div>
<<<<<<< HEAD

                  {/* <div className="text-center text-muted fs-8">
                    Static frontend build — any email/password signs you in.
                  </div> */}
=======
>>>>>>> staging
                </form>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
