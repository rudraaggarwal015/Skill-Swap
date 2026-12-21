import React, { useState, useEffect } from 'react';
import { NavLink, Link, useNavigate } from 'react-router-dom';
import { apiFetch } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { useNotifications } from '../context/NotificationContext';
import TrustBadge from './TrustBadge';

export default function Navbar() {
  const { user, logout, refreshMe } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const { permission, requestPermission } = useNotifications();
  const navigate = useNavigate();

  const [menuOpen, setMenuOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [creditsOpen, setCreditsOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);

  const [notifications, setNotifications] = useState([]);
  const [transactions, setTransactions] = useState([]);

  // Settings modal state
  const [newUsername, setNewUsername] = useState('');
  const [isPrivate, setIsPrivate] = useState(false);
  const [allowDms, setAllowDms] = useState(true);
  const [buyAmount, setBuyAmount] = useState(5);
  const [settingsMsg, setSettingsMsg] = useState('');
  const [settingsErr, setSettingsErr] = useState('');

  useEffect(() => {
    if (user) {
      setNewUsername(user.username || '');
      setIsPrivate(Boolean(user.is_private));
      setAllowDms(user.allow_dms !== 0);
    }
  }, [user]);

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  const openNotifications = async () => {
    setNotifOpen((prev) => !prev);
    setCreditsOpen(false);
    setMenuOpen(false);
    if (!notifOpen && user) {
      try {
        const data = await apiFetch('/api/notifications');
        setNotifications(data.notifications || []);
      } catch {}
    }
  };

  const deleteNotification = async (id) => {
    try {
      await apiFetch(`/api/notifications/${id}`, { method: 'DELETE' });
      setNotifications((prev) => prev.filter((n) => n.id !== id));
    } catch {}
  };

  const openCredits = async () => {
    setCreditsOpen((prev) => !prev);
    setNotifOpen(false);
    setMenuOpen(false);
    if (!creditsOpen && user) {
      try {
        const data = await apiFetch('/api/auth/me');
        setTransactions(data.transactions || []);
      } catch {}
    }
  };

  const handleUpdateUsername = async (e) => {
    e.preventDefault();
    setSettingsErr('');
    setSettingsMsg('');
    try {
      await apiFetch('/api/users/me/username', {
        method: 'PATCH',
        body: JSON.stringify({ username: newUsername }),
      });
      await refreshMe();
      setSettingsMsg('Username updated!');
    } catch (err) {
      setSettingsErr(err.message);
    }
  };

  const handleUpdatePrivacy = async (nextPrivate, nextDms) => {
    setSettingsErr('');
    setSettingsMsg('');
    try {
      await apiFetch('/api/users/me/privacy', {
        method: 'PATCH',
        body: JSON.stringify({ is_private: nextPrivate, allow_dms: nextDms }),
      });
      await refreshMe();
      setSettingsMsg('Privacy settings saved.');
    } catch (err) {
      setSettingsErr(err.message);
    }
  };

  const handleBuyCredits = async () => {
    setSettingsErr('');
    setSettingsMsg('');
    try {
      await apiFetch('/api/users/me/buy-credits', {
        method: 'POST',
        body: JSON.stringify({ amount: Number(buyAmount) }),
      });
      await refreshMe();
      setSettingsMsg(`Added ${buyAmount} time credits!`);
    } catch (err) {
      setSettingsErr(err.message);
    }
  };

  const handleDeleteAccount = async () => {
    if (!window.confirm('Are you sure you want to permanently delete your account?')) return;
    try {
      await apiFetch('/api/users/me', { method: 'DELETE' });
      logout();
      navigate('/');
    } catch (err) {
      setSettingsErr(err.message);
    }
  };

  const themeIcon =
    theme === 'light' ? (
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
        <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
      </svg>
    ) : (
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
        <circle cx="12" cy="12" r="5" />
        <line x1="12" y1="1" x2="12" y2="3" />
        <line x1="12" y1="21" x2="12" y2="23" />
        <line x1="4.22" y1="4.22" x2="5.64" y2="5.64" />
        <line x1="18.36" y1="18.36" x2="19.78" y2="19.78" />
        <line x1="1" y1="12" x2="3" y2="12" />
        <line x1="21" y1="12" x2="23" y2="12" />
        <line x1="4.22" y1="19.78" x2="5.64" y2="18.36" />
        <line x1="18.36" y1="5.64" x2="19.78" y2="4.22" />
      </svg>
    );

  return (
    <header className="navbar">
      <div className="navbar-inner">
        <div className="row" style={{ position: 'relative' }}>
          {user && (
            <>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => {
                  setMenuOpen((p) => !p);
                  setNotifOpen(false);
                  setCreditsOpen(false);
                }}
                aria-label="Open navigation menu"
                style={{ fontSize: '1.15rem', padding: '0.35rem 0.65rem' }}
              >
                ≡
              </button>

              {menuOpen && (
                <div
                  className="card stack"
                  style={{
                    position: 'absolute',
                    top: 'calc(100% + 8px)',
                    left: 0,
                    width: 220,
                    zIndex: 80,
                    padding: '0.6rem',
                    gap: '0.25rem',
                  }}
                >
                  {[
                    ['/dashboard', 'Dashboard'],
                    ['/matches', 'Find Matches'],
                    ['/workshops', 'Workshops'],
                    ['/requests', 'Requests'],
                    ['/sessions', 'Sessions'],
                    ['/messages', 'Messages'],
                    ['/friends', 'Friends'],
                    ['/profile', 'Profile'],
                  ].map(([to, label]) => (
                    <NavLink
                      key={to}
                      to={to}
                      className="nav-link"
                      onClick={() => setMenuOpen(false)}
                    >
                      {label}
                    </NavLink>
                  ))}
                  {Boolean(user.is_admin) && (
                    <NavLink
                      to="/admin"
                      className="nav-link"
                      onClick={() => setMenuOpen(false)}
                    >
                      Admin
                    </NavLink>
                  )}
                </div>
              )}
            </>
          )}

          <Link to="/" className="brand">
            <span className="brand-mark">S</span>
            <span>SkillSwap</span>
          </Link>
        </div>

        {user ? (
          <div className="nav-actions" style={{ position: 'relative' }}>
            <button
              type="button"
              className="credit-pill"
              style={{ border: 'none', cursor: 'pointer' }}
              onClick={openCredits}
              title="Click to view credit balance & history"
            >
              {user.time_credits} {user.time_credits === 1 ? 'credit' : 'credits'}
            </button>

            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={openNotifications}
              aria-label="Notifications"
              title="Notifications"
            >
              <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" />
                <path d="M13.73 21a2 2 0 0 1-3.46 0" />
              </svg>
            </button>

            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={toggleTheme}
              aria-label="Toggle theme"
              title="Toggle theme"
            >
              {themeIcon}
            </button>

            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => {
                setSettingsOpen(true);
                setNotifOpen(false);
                setCreditsOpen(false);
                setMenuOpen(false);
              }}
              aria-label="Settings"
              title="Settings"
            >
              ⚙
            </button>

            <TrustBadge level={user.trust_level} score={user.trust_score} />

            <button type="button" className="btn btn-secondary btn-sm" onClick={handleLogout}>
              Log out
            </button>

            {notifOpen && (
              <div
                className="card stack"
                style={{
                  position: 'absolute',
                  top: 'calc(100% + 8px)',
                  right: 0,
                  width: 340,
                  maxHeight: 400,
                  overflowY: 'auto',
                  zIndex: 80,
                }}
              >
                <div className="row-between">
                  <strong>Notifications</strong>
                  {permission !== 'unsupported' && permission !== 'granted' && (
                    <button
                      type="button"
                      className="btn btn-primary btn-sm"
                      onClick={requestPermission}
                    >
                      Enable Desktop Alerts
                    </button>
                  )}
                </div>

                {notifications.length === 0 ? (
                  <div className="muted" style={{ fontSize: '0.88rem' }}>
                    No notifications yet.
                  </div>
                ) : (
                  notifications.map((n) => (
                    <div
                      key={n.id}
                      className="row-between"
                      style={{
                        padding: '0.55rem',
                        border: '1px solid var(--border)',
                        borderRadius: 8,
                        alignItems: 'flex-start',
                      }}
                    >
                      <div style={{ flex: 1 }}>
                        <div style={{ fontWeight: 600, fontSize: '0.86rem' }}>{n.title}</div>
                        <div className="muted" style={{ fontSize: '0.8rem' }}>{n.body}</div>
                      </div>
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        onClick={() => deleteNotification(n.id)}
                        aria-label="Delete notification"
                        style={{ padding: '0.15rem 0.45rem' }}
                      >
                        ×
                      </button>
                    </div>
                  ))
                )}
              </div>
            )}

            {creditsOpen && (
              <div
                className="card stack"
                style={{
                  position: 'absolute',
                  top: 'calc(100% + 8px)',
                  right: 0,
                  width: 330,
                  maxHeight: 380,
                  overflowY: 'auto',
                  zIndex: 80,
                }}
              >
                <div className="row-between">
                  <strong>Credit Balance</strong>
                  <span className="credit-pill">{user.time_credits} credits</span>
                </div>
                {transactions.length === 0 ? (
                  <div className="muted" style={{ fontSize: '0.88rem' }}>
                    No credit records yet.
                  </div>
                ) : (
                  transactions.map((tx) => (
                    <div
                      key={tx.id}
                      className="row-between"
                      style={{
                        fontSize: '0.85rem',
                        paddingBottom: '0.35rem',
                        borderBottom: '1px solid var(--border)',
                      }}
                    >
                      <span>{tx.reason}</span>
                      <strong style={{ color: tx.amount >= 0 ? 'var(--success)' : 'var(--danger)' }}>
                        {tx.amount >= 0 ? `+${tx.amount}` : tx.amount}
                      </strong>
                    </div>
                  ))
                )}
              </div>
            )}
          </div>
        ) : (
          <div className="nav-actions">
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={toggleTheme}
              aria-label="Toggle theme"
            >
              {themeIcon}
            </button>
            <Link to="/login" className="btn btn-secondary btn-sm">
              Log in
            </Link>
            <Link to="/signup" className="btn btn-primary btn-sm">
              Sign up
            </Link>
          </div>
        )}
      </div>

      {settingsOpen && user && (
        <div className="modal-backdrop" onClick={() => setSettingsOpen(false)}>
          <div className="modal-card stack" onClick={(e) => e.stopPropagation()}>
            <div className="row-between">
              <h3 style={{ margin: 0 }}>Account Settings</h3>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => setSettingsOpen(false)}
              >
                Close
              </button>
            </div>

            {settingsErr && <div className="alert alert-error">{settingsErr}</div>}
            {settingsMsg && <div className="alert alert-success">{settingsMsg}</div>}

            <form onSubmit={handleUpdateUsername} className="stack" style={{ gap: '0.45rem' }}>
              <label style={{ fontWeight: 600, fontSize: '0.88rem' }}>Change Username</label>
              <div className="row">
                <input
                  value={newUsername}
                  onChange={(e) => setNewUsername(e.target.value)}
                  style={{ flex: 1 }}
                  required
                />
                <button type="submit" className="btn btn-primary btn-sm">
                  Save
                </button>
              </div>
            </form>

            <div className="stack" style={{ gap: '0.45rem' }}>
              <label style={{ fontWeight: 600, fontSize: '0.88rem' }}>Privacy Settings</label>
              <label className="row" style={{ fontSize: '0.88rem', cursor: 'pointer' }}>
                <input
                  type="checkbox"
                  style={{ width: 'auto' }}
                  checked={isPrivate}
                  onChange={(e) => {
                    setIsPrivate(e.target.checked);
                    handleUpdatePrivacy(e.target.checked, allowDms);
                  }}
                />
                Private Profile (hide from public search)
              </label>
              <label className="row" style={{ fontSize: '0.88rem', cursor: 'pointer' }}>
                <input
                  type="checkbox"
                  style={{ width: 'auto' }}
                  checked={allowDms}
                  onChange={(e) => {
                    setAllowDms(e.target.checked);
                    handleUpdatePrivacy(isPrivate, e.target.checked);
                  }}
                />
                Allow Direct Messages from peers
              </label>
            </div>

            <div className="stack" style={{ gap: '0.45rem' }}>
              <label style={{ fontWeight: 600, fontSize: '0.88rem' }}>Buy Time Credits</label>
              <div className="row">
                <select
                  value={buyAmount}
                  onChange={(e) => setBuyAmount(Number(e.target.value))}
                  style={{ flex: 1 }}
                >
                  <option value={2}>2 Credits</option>
                  <option value={5}>5 Credits</option>
                  <option value={10}>10 Credits</option>
                </select>
                <button type="button" className="btn btn-primary btn-sm" onClick={handleBuyCredits}>
                  Buy Credits
                </button>
              </div>
            </div>

            <div style={{ borderTop: '1px solid var(--border)', paddingTop: '0.75rem' }}>
              <button type="button" className="btn btn-danger btn-sm" onClick={handleDeleteAccount}>
                Delete Account Permanently
              </button>
            </div>
          </div>
        </div>
      )}
    </header>
  );
}
