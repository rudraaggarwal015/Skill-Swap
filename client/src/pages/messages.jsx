import React, { useEffect, useState, useCallback } from 'react';
import { useParams, Link } from 'react-router-dom';
import { apiFetch } from '../api/client';
import { useAuth } from '../context/AuthContext';

export default function Messages() {
  const { userId } = useParams();
  const { user: me } = useAuth();
  const [conversations, setConversations] = useState([]);
  const [peer, setPeer] = useState(null);
  const [messages, setMessages] = useState([]);
  const [text, setText] = useState('');

  const loadConversations = useCallback(async () => {
    const data = await apiFetch('/api/messages/conversations');
    setConversations(data.conversations || []);
  }, []);

  const loadThread = useCallback(async () => {
    if (!userId) return;
    const data = await apiFetch(`/api/messages/${userId}`);
    setPeer(data.peer);
    setMessages(data.messages || []);
  }, [userId]);

  useEffect(() => {
    loadConversations();
    loadThread();
    // Poll every 3s for new messages
    const timer = setInterval(() => {
      loadThread();
      loadConversations();
    }, 3000);
    return () => clearInterval(timer);
  }, [loadConversations, loadThread]);

  const sendMessage = async (e) => {
    e.preventDefault();
    if (!text.trim() || !userId) return;
    await apiFetch(`/api/messages/${userId}`, {
      method: 'POST',
      body: JSON.stringify({ content: text }),
    });
    setText('');
    await loadThread();
    await loadConversations();
  };

  // Shared deterministic video room URL for these two users (no API key needed)
  const videoCallUrl = userId && me
    ? `https://meet.jit.si/SkillSwap-DM-${Math.min(me.id, Number(userId))}-${Math.max(me.id, Number(userId))}`
    : null;

  return (
    <div className="container grid grid-2" style={{ gridTemplateColumns: '280px 1fr' }}>
      <div className="card stack">
        <h3 style={{ margin: 0 }}>Chats</h3>
        {conversations.length === 0 ? (
          <div className="muted">No DMs yet. Open any match profile to start a chat.</div>
        ) : (
          conversations.map((c) => (
            <Link key={c.id} to={`/messages/${c.id}`} className="nav-link">
              <strong>{c.name}</strong>
              <div className="muted" style={{ fontSize: '0.8rem' }}>{c.college}</div>
            </Link>
          ))
        )}
      </div>

      <div className="card stack" style={{ minHeight: 420 }}>
        {!userId || !peer ? (
          <div className="empty-state">Select a conversation or message someone from Find Matches.</div>
        ) : (
          <>
            <div className="row-between" style={{ borderBottom: '1px solid var(--border)', paddingBottom: '0.6rem' }}>
              <div>
                <strong>{peer.name}</strong>
                <div className="muted" style={{ fontSize: '0.82rem' }}>{peer.college}</div>
              </div>
              <a
                href={videoCallUrl}
                target="_blank"
                rel="noreferrer"
                className="btn btn-primary btn-sm"
              >
                Start Video Call
              </a>
            </div>

            <div className="stack" style={{ flex: 1, maxHeight: 340, overflowY: 'auto' }}>
              {messages.map((m) => (
                <div
                  key={m.id}
                  style={{
                    alignSelf: m.sender_id === me.id ? 'flex-end' : 'flex-start',
                    background: m.sender_id === me.id ? 'var(--accent)' : 'var(--surface-muted)',
                    color: m.sender_id === me.id ? '#fff' : 'var(--text)',
                    padding: '0.5rem 0.8rem',
                    borderRadius: 12,
                    maxWidth: '75%',
                  }}
                >
                  {m.content}
                </div>
              ))}
            </div>

            <form onSubmit={sendMessage} className="row">
              <input
                placeholder="Type a message..."
                value={text}
                onChange={(e) => setText(e.target.value)}
                style={{ flex: 1 }}
              />
              <button type="submit" className="btn btn-primary">Send</button>
            </form>
          </>
        )}
      </div>
    </div>
  );
}