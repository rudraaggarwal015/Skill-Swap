import React, { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { apiFetch } from '../api/client';
import { useAuth } from '../context/AuthContext';
import TrustBadge from '../components/TrustBadge';
import ReportModal from '../components/ReportModal';

export default function Sessions() {
  const { user, refreshMe } = useAuth(); // add `user` here
  const [groups, setGroups] = useState([]);
  const [skills, setSkills] = useState([]);
  const [groupForm, setGroupForm] = useState({
    skill_id: '',
    scheduled_at: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString().slice(0, 16),
    mode: 'online',
    max_participants: 10,
    notes: '',
  });
  const [sessions, setSessions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [msg, setMsg] = useState('');
  const [reviewDrafts, setReviewDrafts] = useState({});
  const [reportTarget, setReportTarget] = useState(null);
  const [sessionType, setSessionType] = useState('one-to-one');
  const [mode, setMode] = useState('online');
  const canBookInPerson = user && user.trust_level >= 2;

    const load = useCallback(async () => {
    setLoading(true);
    try {
      const [sessData, groupData, skillData] = await Promise.all([
        apiFetch('/api/sessions'),
        apiFetch('/api/sessions/groups'),
        apiFetch('/api/skills'),
      ]);
      setSessions(sessData.sessions || []);
      setGroups(groupData.groups || []);
      const allSkills = skillData.skills || [];
      setSkills(allSkills);
      if (allSkills.length > 0) {
        setGroupForm((prev) => (prev.skill_id ? prev : { ...prev, skill_id: String(allSkills[0].id) }));
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const runAction = async (url, successText) => {
    setError('');
    setMsg('');
    try {
      await apiFetch(url, { method: 'PATCH' });
      setMsg(successText);
      await Promise.all([load(), refreshMe()]);
    } catch (err) {
      setError(err.message);
    }
  };

    const handleHostGroup = async (e) => {
    e.preventDefault();
    setError('');
    setMsg('');
    try {
      await apiFetch('/api/sessions/groups', {
        method: 'POST',
        body: JSON.stringify({
          ...groupForm,
          skill_id: Number(groupForm.skill_id),
          scheduled_at: new Date(groupForm.scheduled_at).toISOString(),
          max_participants: Number(groupForm.max_participants),
        }),
      });
      setMsg('Group workshop created!');
      setGroupForm((prev) => ({ ...prev, notes: '' }));
      await load();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleJoinGroup = async (groupId) => {
    setError('');
    setMsg('');
    try {
      await apiFetch(`/api/sessions/groups/${groupId}/join`, { method: 'POST' });
      setMsg('Joined group workshop!');
      await Promise.all([load(), refreshMe()]);
    } catch (err) {
      setError(err.message);
    }
  };

  const visibleSessions = sessions.filter((s) => s.status !== 'pending');

  return (
    <div className="container stack">
      <div className="page-header">
        <h1>My Sessions</h1>
        <p className="muted" style={{ margin: 0 }}>
          Both participants must mark an accepted session as completed before credits transfer and
          reviews unlock.
        </p>
      </div>

      {error && <div className="alert alert-error">{error}</div>}
      {msg && <div className="alert alert-success">{msg}</div>}

      {loading ? (
        <div className="card">Loading sessions...</div>
      ) : visibleSessions.length === 0 ? (
        <div className="card empty-state">
          No active or past sessions yet. <Link to="/matches">Find a match</Link> or check{' '}
          <Link to="/requests">Requests</Link>.
        </div>
      ) : (
        <div className="stack">
          {visibleSessions.map((s) => {
            const isLearner = s.my_role === 'learner';
            const otherUser = isLearner
              ? {
                  id: s.provider_id,
                  name: s.provider_name,
                  trust_level: s.provider_trust_level,
                  trust_score: s.provider_trust_score,
                }
              : {
                  id: s.requester_id,
                  name: s.requester_name,
                  trust_level: s.requester_trust_level,
                  trust_score: s.requester_trust_score,
                };

            const iMarkedComplete = isLearner ? s.requester_completed : s.provider_completed;
            const otherMarkedComplete = isLearner ? s.provider_completed : s.requester_completed;
            const draft = reviewDrafts[s.id] || { rating: 5, comment: '' };

            return (
              <div key={s.id} className="card stack">
                <div className="row-between">
                  <div>
                    <h3 style={{ margin: 0 }}>{s.skill_name}</h3>
                    <div className="muted" style={{ fontSize: '0.88rem' }}>
                      {isLearner ? 'Learning from' : 'Teaching'}{' '}
                      <Link to={`/users/${otherUser.id}`}>{otherUser.name}</Link> · {s.mode} ·{' '}
                      {new Date(s.scheduled_at).toLocaleString()} ({s.duration_hours} hr)
                    </div>
                  </div>
                  <div className="row">
                    <TrustBadge level={otherUser.trust_level} score={otherUser.trust_score} />
                    <span className="chip">{s.status}</span>
                  </div>
                </div>

                {s.status === 'accepted' && (
                  <div className="row-between" style={{ paddingTop: '0.25rem' }}>
                    <div className="muted" style={{ fontSize: '0.86rem' }}>
                      Completion status: You ({iMarkedComplete ? 'Confirmed' : 'Pending'}) ·{' '}
                      {otherUser.name} ({otherMarkedComplete ? 'Confirmed' : 'Pending'})
                    </div>

                    <div className="row">
                      {s.mode === 'online' && s.status === 'accepted' && (
                        <a
                          href={`https://meet.jit.si/SkillSwap-Session-${s.id}`}
                          target="_blank"
                          rel="noreferrer"
                          className="btn btn-primary btn-sm"
                      >
                          Join Video Call
                        </a>
                      )}
                      {!iMarkedComplete && (
                        <button
                          type="button"
                          className="btn btn-primary btn-sm"
                          onClick={() =>
                            runAction(
                              `/api/sessions/${s.id}/complete`,
                              'Marked completed! Credits transfer once both confirm.'
                            )
                          }
                        >
                          Mark Completed
                        </button>
                      )}
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        onClick={() =>
                          runAction(`/api/sessions/${s.id}/cancel`, 'Session cancelled.')
                        }
                      >
                        Cancel
                      </button>
                      <button
                        type="button"
                        className="btn btn-danger btn-sm"
                        onClick={() =>
                          runAction(
                            `/api/sessions/${s.id}/no-show`,
                            'Marked as no-show. Peer trust score updated.'
                          )
                        }
                      >
                        Report No-Show
                      </button>
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        onClick={() => setReportTarget({ user: otherUser, sessionId: s.id })}
                      >
                        Report
                      </button>
                    </div>
                  </div>
                )}

                {s.status === 'completed' && (
                  <div
                    style={{
                      borderTop: '1px solid var(--border)',
                      paddingTop: '0.75rem',
                    }}
                  >
                    {s.my_review ? (
                      <div className="row-between">
                        <div>
                          <strong>Your Review:</strong> {'★'.repeat(s.my_review.rating)}{' '}
                          <span className="muted">{s.my_review.comment}</span>
                        </div>
                        <button
                          type="button"
                          className="btn btn-secondary btn-sm"
                          onClick={() => setReportTarget({ user: otherUser, sessionId: s.id })}
                        >
                          Report
                        </button>
                      </div>
                    ) : (
                      <form
                        onSubmit={(e) => handleReviewSubmit(e, s.id)}
                        className="row"
                        style={{ alignItems: 'flex-end' }}
                      >
                        <div className="form-group" style={{ width: 130 }}>
                          <label>Rating (1–5)</label>
                          <select
                            value={draft.rating}
                            onChange={(e) =>
                              setReviewDrafts({
                                ...reviewDrafts,
                                [s.id]: { ...draft, rating: Number(e.target.value) },
                              })
                            }
                          >
                            <option value={5}>5 ★ Excellent</option>
                            <option value={4}>4 ★ Good</option>
                            <option value={3}>3 ★ Okay</option>
                            <option value={2}>2 ★ Poor</option>
                            <option value={1}>1 ★ Very Poor</option>
                          </select>
                        </div>

                        <div className="form-group" style={{ flex: 1, minWidth: 200 }}>
                          <label>Short Review</label>
                          <input
                            placeholder="Share helpful feedback..."
                            value={draft.comment}
                            onChange={(e) =>
                              setReviewDrafts({
                                ...reviewDrafts,
                                [s.id]: { ...draft, comment: e.target.value },
                              })
                            }
                          />
                        </div>

                        <button type="submit" className="btn btn-primary btn-sm">
                          Submit Review
                        </button>
                      </form>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      <div className="card stack">
        <div className="row-between">
          <h2 style={{ margin: 0 }}>Group Workshops</h2>
          {user && user.trust_level < 3 && (
            <span className="muted" style={{ fontSize: '0.85rem' }}>
              Reach Level 3 to host group workshops
            </span>
          )}
        </div>

        {user && user.trust_level >= 3 && (
          <form onSubmit={handleHostGroup} className="grid grid-3" style={{ gap: '0.6rem', paddingBottom: '0.75rem', borderBottom: '1px solid var(--border)' }}>
            <select
              value={groupForm.skill_id}
              onChange={(e) => setGroupForm({ ...groupForm, skill_id: e.target.value })}
              required
            >
              {skills.map((s) => (
                <option key={s.id} value={s.id}>{s.name}</option>
              ))}
            </select>
            <input
              type="datetime-local"
              value={groupForm.scheduled_at}
              onChange={(e) => setGroupForm({ ...groupForm, scheduled_at: e.target.value })}
              required
            />
            <select
              id="req-mode"
              value={`${sessionType}:${mode}`}
              onChange={(e) => {
                const [type, m] = e.target.value.split(':');
                setSessionType(type);
                setMode(m);
              }}
            >
              <option value="one-to-one:online">One-to-One · Online</option>
              <option value="one-to-one:in-person" disabled={!canBookInPerson}>
                One-to-One · In-Person {!canBookInPerson ? '(Requires Level 2)' : ''}
              </option>
              <option value="group:online">Group · Online</option>
              <option value="group:in-person" disabled={!canBookInPerson}>
                Group · In-Person {!canBookInPerson ? '(Requires Level 2)' : ''}
              </option>
            </select>
            <input
              type="number"
              min={2}
              max={50}
              value={groupForm.max_participants}
              onChange={(e) => setGroupForm({ ...groupForm, max_participants: e.target.value })}
              placeholder="Max seats"
            />
            <input
              placeholder="Topic / notes (optional)"
              value={groupForm.notes}
              onChange={(e) => setGroupForm({ ...groupForm, notes: e.target.value })}
            />
            <button type="submit" className="btn btn-primary btn-sm">
              Host Group Workshop
            </button>
          </form>
        )}

        {groups.length === 0 ? (
          <div className="muted">No upcoming group workshops yet.</div>
        ) : (
          groups.map((g) => {
            const isFull = g.participant_count >= g.max_participants;
            const isHost = user && g.provider_id === user.id;
            const blockedInPerson = g.mode === 'in-person' && user && user.trust_level < 2;

            return (
              <div key={g.id} className="row-between" style={{ padding: '0.75rem', border: '1px solid var(--border)', borderRadius: 10 }}>
                <div>
                  <strong>{g.skill_name}</strong> <span className="chip">{g.mode}</span>
                  <div className="muted" style={{ fontSize: '0.85rem' }}>
                    Host: {g.host_name} · {new Date(g.scheduled_at).toLocaleString()} · {g.participant_count}/{g.max_participants} joined
                  </div>
                  {g.notes && <div style={{ fontSize: '0.88rem' }}>{g.notes}</div>}
                </div>

                {!isHost && (
                  <button
                    type="button"
                    className="btn btn-primary btn-sm"
                    disabled={isFull || blockedInPerson || (user && user.trust_level < 1)}
                    onClick={() => handleJoinGroup(g.id)}
                  >
                    {isFull ? 'Full' : blockedInPerson ? 'Needs Level 2' : 'Join Group (1 Credit)'}
                  </button>
                )}
              </div>
            );
          })
        )}
      </div>

      {reportTarget && (
        <ReportModal
          reportedUser={reportTarget.user}
          sessionId={reportTarget.sessionId}
          onClose={() => setReportTarget(null)}
          onSubmitted={() => setMsg('Report submitted for admin review.')}
        />
      )}
    </div>
  );
}
