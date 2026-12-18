import React, { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { apiFetch } from '../api/client';
import TrustBadge from '../components/TrustBadge';

export default function Friends() {
  const [query, setQuery] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [friends, setFriends] = useState([]);
  const [incoming, setIncoming] = useState([]);
  const [outgoing, setOutgoing] = useState([]);
  const [msg, setMsg] = useState('');
  const [error, setError] = useState('');

  const loadFriends = useCallback(async () => {
    try {
      const data = await apiFetch('/api/friends');
      setFriends(data.friends || []);
      setIncoming(data.incoming || []);
      setOutgoing(data.outgoing || []);
    } catch (err) {
      setError(err.message);
    }
  }, []);

  const searchUsers = useCallback(async (qText) => {
    try {
      const data = await apiFetch(`/api/friends/search?q=${encodeURIComponent(qText)}`);
      setSearchResults(data.users || []);
    } catch (err) {
      setError(err.message);
    }
  }, []);

  useEffect(() => {
    loadFriends();
    searchUsers('');
  }, [loadFriends, searchUsers]);

  const sendRequest = async (userId) => {
    setError('');
    setMsg('');
    try {
      await apiFetch('/api/friends/request', {
        method: 'POST',
        body: JSON.stringify({ addressee_id: userId }),
      });
      setMsg('Friend request sent!');
      await Promise.all([loadFriends(), searchUsers(query)]);
    } catch (err) {
      setError(err.message);
    }
  };

  const respondRequest = async (id, action) => {
    setError('');
    setMsg('');
    try {
      await apiFetch(`/api/friends/${id}/respond`, {
        method: 'PATCH',
        body: JSON.stringify({ action }),
      });
      setMsg(action === 'accept' ? 'Friend request accepted!' : 'Friend request declined.');
      await Promise.all([loadFriends(), searchUsers(query)]);
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div className="container stack">
      <div className="page-header">
        <h1>Friends &amp; Student Search</h1>
        <p className="muted" style={{ margin: 0 }}>
          Find students by their unique <code>@username</code> or name, send friend requests, and connect.
        </p>
      </div>

      {error && <div className="alert alert-error">{error}</div>}
      {msg && <div className="alert alert-success">{msg}</div>}

      <div className="card stack">
        <h3 style={{ margin: 0 }}>Find Students</h3>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            searchUsers(query);
          }}
          className="row"
        >
          <input
            placeholder="Search by @username or name..."
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              searchUsers(e.target.value);
            }}
            style={{ flex: 1 }}
          />
          <button type="submit" className="btn btn-primary btn-sm">
            Search
          </button>
        </form>

        <div className="grid grid-2">
          {searchResults.map((u) => (
            <div
              key={u.id}
              className="row-between"
              style={{ padding: '0.75rem', border: '1px solid var(--border)', borderRadius: 10 }}
            >
              <div>
                <strong>
                  <Link to={`/users/${u.id}`}>{u.name}</Link>
                </strong>{' '}
                <span className="muted" style={{ fontSize: '0.82rem' }}>
                  @{u.username}
                </span>
                <div className="muted" style={{ fontSize: '0.82rem' }}>
                  {u.college}
                </div>
              </div>
              <div className="row">
                <TrustBadge level={u.trust_level} score={u.trust_score} />
                {!u.friendship || u.friendship.status === 'declined' ? (
                  <button
                    type="button"
                    className="btn btn-primary btn-sm"
                    onClick={() => sendRequest(u.id)}
                  >
                    Add Friend
                  </button>
                ) : u.friendship.status === 'pending' ? (
                  <span className="chip">
                    {u.friendship.direction === 'outgoing' ? 'Requested' : 'Incoming Request'}
                  </span>
                ) : (
                  <Link to={`/messages/${u.id}`} className="btn btn-secondary btn-sm">
                    Message
                  </Link>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="grid grid-2">
        <div className="card stack">
          <h3 style={{ margin: 0 }}>Incoming Friend Requests ({incoming.length})</h3>
          {incoming.length === 0 ? (
            <div className="empty-state">No pending friend requests.</div>
          ) : (
            incoming.map((r) => (
              <div
                key={r.id}
                className="row-between"
                style={{ padding: '0.75rem', border: '1px solid var(--border)', borderRadius: 10 }}
              >
                <div>
                  <strong>{r.peer_name}</strong>{' '}
                  <span className="muted">@{r.peer_username}</span>
                  <div className="muted" style={{ fontSize: '0.82rem' }}>{r.peer_college}</div>
                </div>
                <div className="row">
                  <button
                    type="button"
                    className="btn btn-success btn-sm"
                    onClick={() => respondRequest(r.id, 'accept')}
                  >
                    Accept
                  </button>
                  <button
                    type="button"
                    className="btn btn-danger btn-sm"
                    onClick={() => respondRequest(r.id, 'decline')}
                  >
                    Decline
                  </button>
                </div>
              </div>
            ))
          )}
        </div>

        <div className="card stack">
          <h3 style={{ margin: 0 }}>My Friends ({friends.length})</h3>
          {friends.length === 0 ? (
            <div className="empty-state">No friends connected yet.</div>
          ) : (
            friends.map((f) => (
              <div
                key={f.id}
                className="row-between"
                style={{ padding: '0.75rem', border: '1px solid var(--border)', borderRadius: 10 }}
              >
                <div>
                  <strong>
                    <Link to={`/users/${f.peer_id}`}>{f.peer_name}</Link>
                  </strong>{' '}
                  <span className="muted">@{f.peer_username}</span>
                  <div className="muted" style={{ fontSize: '0.82rem' }}>{f.peer_college}</div>
                </div>
                <div className="row">
                  <Link to={`/messages/${f.peer_id}`} className="btn btn-primary btn-sm">
                    Message / Call
                  </Link>
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      {outgoing.length > 0 && (
        <div className="card stack">
          <h3 style={{ margin: 0 }}>Sent Requests ({outgoing.length})</h3>
          <div className="row">
            {outgoing.map((o) => (
              <span key={o.id} className="chip">
                {o.peer_name} (@{o.peer_username}) · Pending
              </span>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
