import React, { useEffect, useState, useCallback } from 'react';
import { apiFetch } from '../api/client';
import { useAuth } from '../context/AuthContext';
import TrustBadge from '../components/TrustBadge';

export default function Workshops() {
  const { user, refreshMe } = useAuth();
  const [groups, setGroups] = useState([]);
  const [skills, setSkills] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [msg, setMsg] = useState('');

  // Host workshop form
  const [skillId, setSkillId] = useState('');
  const [scheduledAt, setScheduledAt] = useState(() =>
    new Date(Date.now() + 2 * 60 * 60 * 1000).toISOString().slice(0, 16)
  );
  const [mode, setMode] = useState('online');
  const [maxParticipants, setMaxParticipants] = useState(10);
  const [notes, setNotes] = useState('');
  const [hosting, setHosting] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [gData, sData] = await Promise.all([
        apiFetch('/api/sessions/groups'),
        apiFetch('/api/skills'),
      ]);
      setGroups(gData.groups || []);
      setSkills(sData.skills || []);
      if (sData.skills?.length && !skillId) {
        setSkillId(String(sData.skills[0].id));
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [skillId]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const canHost = user && user.trust_level >= 3;

  const handleHost = async (e) => {
    e.preventDefault();
    setError('');
    setMsg('');
    setHosting(true);
    try {
      await apiFetch('/api/sessions/groups', {
        method: 'POST',
        body: JSON.stringify({
          skill_id: Number(skillId),
          scheduled_at: new Date(scheduledAt).toISOString(),
          mode,
          max_participants: Number(maxParticipants),
          notes,
        }),
      });
      setMsg('Workshop created and published!');
      setNotes('');
      await loadData();
    } catch (err) {
      setError(err.message);
    } finally {
      setHosting(false);
    }
  };

  const handleJoin = async (id) => {
    setError('');
    setMsg('');
    try {
      const res = await apiFetch(`/api/sessions/groups/${id}/join`, { method: 'POST' });
      setMsg(res.message || 'Joined workshop!');
      await Promise.all([loadData(), refreshMe()]);
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div className="container stack">
      <div className="page-header">
        <h1>Workshops</h1>
        <p className="muted" style={{ margin: 0 }}>
          Host group workshops (Trust Level 3+) or join ongoing online and in-person workshops.
        </p>
      </div>

      {error && <div className="alert alert-error">{error}</div>}
      {msg && <div className="alert alert-success">{msg}</div>}

      {/* Host a Workshop at the top */}
      <div className="card stack">
        <h3 style={{ margin: 0 }}>Host a Group Workshop</h3>
        {!canHost ? (
          <div className="alert alert-warning" style={{ margin: 0 }}>
            Reach <strong>Trust Level 3 (Trusted Peer)</strong> to host group workshops. You can
            still join any workshop below!
          </div>
        ) : (
          <form onSubmit={handleHost} className="grid grid-3" style={{ gap: '0.75rem' }}>
            <div className="form-group">
              <label>Skill</label>
              <select value={skillId} onChange={(e) => setSkillId(e.target.value)} required>
                {skills.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name} ({s.category})
                  </option>
                ))}
              </select>
            </div>

            <div className="form-group">
              <label>Date &amp; Time</label>
              <input
                type="datetime-local"
                value={scheduledAt}
                onChange={(e) => setScheduledAt(e.target.value)}
                required
              />
            </div>

            <div className="grid grid-2" style={{ gap: '0.5rem' }}>
              <div className="form-group">
                <label>Mode</label>
                <select value={mode} onChange={(e) => setMode(e.target.value)}>
                  <option value="online">Group · Online</option>
                  <option value="in-person">Group · In-Person</option>
                </select>
              </div>
              <div className="form-group">
                <label>Max Seats</label>
                <input
                  type="number"
                  min={2}
                  max={50}
                  value={maxParticipants}
                  onChange={(e) => setMaxParticipants(e.target.value)}
                />
              </div>
            </div>

            <div className="form-group" style={{ gridColumn: '1 / -1' }}>
              <label>Workshop Topic / Notes</label>
              <input
                placeholder="What will students learn in this workshop?"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
              />
            </div>

            <div>
              <button type="submit" className="btn btn-primary" disabled={hosting}>
                {hosting ? 'Publishing...' : 'Publish Workshop'}
              </button>
            </div>
          </form>
        )}
      </div>

      {/* Ongoing / Upcoming Workshops */}
      <div className="card stack">
        <h3 style={{ margin: 0 }}>Ongoing &amp; Upcoming Workshops ({groups.length})</h3>
        {loading ? (
          <div className="muted">Loading workshops...</div>
        ) : groups.length === 0 ? (
          <div className="empty-state">No workshops scheduled yet.</div>
        ) : (
          <div className="grid grid-2">
            {groups.map((g) => (
              <div
                key={g.id}
                className="stack"
                style={{
                  padding: '0.9rem',
                  border: '1px solid var(--border)',
                  borderRadius: 10,
                  gap: '0.5rem',
                }}
              >
                <div className="row-between">
                  <strong>{g.skill_name}</strong>
                  <span className="chip">Group · {g.mode}</span>
                </div>
                <div className="row">
                  <span className="muted" style={{ fontSize: '0.85rem' }}>
                    Host: {g.host_name}
                  </span>
                  <TrustBadge level={g.host_trust_level} />
                </div>
                <div className="muted" style={{ fontSize: '0.85rem' }}>
                  {new Date(g.scheduled_at).toLocaleString()} · {g.participant_count}/
                  {g.max_participants} joined
                </div>
                {g.notes && <div style={{ fontSize: '0.9rem' }}>{g.notes}</div>}
                <div className="row">
                  {g.provider_id !== user.id && (
                    <button
                      type="button"
                      className="btn btn-primary btn-sm"
                      onClick={() => handleJoin(g.id)}
                    >
                      Join Workshop (1 Credit)
                    </button>
                  )}
                  {g.mode === 'online' && (
                    <a
                      href={`https://meet.jit.si/SkillSwap-Workshop-${g.id}`}
                      target="_blank"
                      rel="noreferrer"
                      className="btn btn-secondary btn-sm"
                    >
                      Join Video Room
                    </a>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
