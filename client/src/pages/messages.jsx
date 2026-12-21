import React, { useEffect, useState, useCallback } from 'react';
import { useParams, Link } from 'react-router-dom';
import { apiFetch } from '../api/client';
import { useAuth } from '../context/AuthContext';

const EMOJIS = ['😀', '😂', '🙌', '👍', '🔥', '🎉', '💡', '📚', '💻', '🎸', '🙏', '✨'];

const GIFS = [
  { label: 'Thumbs Up', url: 'https://media.giphy.com/media/111ebonMs90YLu/giphy.gif' },
  { label: 'Clapping', url: 'https://media.giphy.com/media/7rj2ZgttvgomY/giphy.gif' },
  { label: 'Coding', url: 'https://media.giphy.com/media/13HgwGsXF0aiGY/giphy.gif' },
  { label: 'High Five', url: 'https://media.giphy.com/media/3oEjHV0z8S7WM4MwnK/giphy.gif' },
  { label: 'Celebrate', url: 'https://media.giphy.com/media/g9582DNuQppxC/giphy.gif' },
  { label: 'Thinking', url: 'https://media.giphy.com/media/a5viI92PAF89q/giphy.gif' },
];

export default function Messages() {
  const { userId } = useParams();
  const { user: me } = useAuth();
  const [conversations, setConversations] = useState([]);
  const [peer, setPeer] = useState(null);
  const [messages, setMessages] = useState([]);
  const [text, setText] = useState('');
  const [showEmoji, setShowEmoji] = useState(false);
  const [showGif, setShowGif] = useState(false);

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
    const timer = setInterval(() => {
      loadThread();
      loadConversations();
    }, 3000);
    return () => clearInterval(timer);
  }, [loadConversations, loadThread]);

  const sendRaw = async (content) => {
    if (!content.trim() || !userId) return;
    await apiFetch(`/api/messages/${userId}`, {
      method: 'POST',
      body: JSON.stringify({ content }),
    });
    await loadThread();
    await loadConversations();
  };

  const sendMessage = async (e) => {
    e.preventDefault();
    if (!text.trim() || !userId) return;
    const toSend = text;
    setText('');
    setShowEmoji(false);
    setShowGif(false);
    await sendRaw(toSend);
  };

  const sendGif = async (url) => {
    setShowGif(false);
    await sendRaw(`[GIF] ${url}`);
  };

  const videoCallUrl =
    userId && me
      ? `https://meet.jit.si/SkillSwap-DM-${Math.min(me.id, Number(userId))}-${Math.max(me.id, Number(userId))}`
      : null;

  return (
    <div className="container grid grid-2" style={{ gridTemplateColumns: '280px 1fr' }}>
      <div className="card stack">
        <h3 style={{ margin: 0 }}>Chats</h3>
        {conversations.length === 0 ? (
          <div className="muted">No DMs yet. Open any match profile or Friends to start a chat.</div>
        ) : (
          conversations.map((c) => (
            <Link key={c.id} to={`/messages/${c.id}`} className="nav-link">
              <strong>{c.name}</strong>
              <div className="muted" style={{ fontSize: '0.8rem' }}>
                {c.college}
              </div>
            </Link>
          ))
        )}
      </div>

      <div className="card stack" style={{ minHeight: 440, position: 'relative' }}>
        {!userId || !peer ? (
          <div className="empty-state">
            Select a conversation or message someone from Find Matches / Friends.
          </div>
        ) : (
          <>
            <div
              className="row-between"
              style={{ borderBottom: '1px solid var(--border)', paddingBottom: '0.6rem' }}
            >
              <div>
                <strong>{peer.name}</strong>
                <div className="muted" style={{ fontSize: '0.82rem' }}>
                  {peer.college}
                </div>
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
              {messages.map((m) => {
                const isGif = m.content.startsWith('[GIF] ');
                const gifUrl = isGif ? m.content.slice(6).trim() : '';
                return (
                  <div
                    key={m.id}
                    style={{
                      alignSelf: m.sender_id === me.id ? 'flex-end' : 'flex-start',
                      background: m.sender_id === me.id ? 'var(--accent)' : 'var(--surface-muted)',
                      color: m.sender_id === me.id ? '#fff' : 'var(--text)',
                      padding: isGif ? '0.35rem' : '0.5rem 0.8rem',
                      borderRadius: 12,
                      maxWidth: '75%',
                    }}
                  >
                    {isGif ? (
                      <img
                        src={gifUrl}
                        alt="GIF"
                        style={{ maxWidth: 200, borderRadius: 8, display: 'block' }}
                      />
                    ) : (
                      m.content
                    )}
                  </div>
                );
              })}
            </div>

            {showEmoji && (
              <div
                className="card row"
                style={{ padding: '0.5rem', gap: '0.35rem', flexWrap: 'wrap' }}
              >
                {EMOJIS.map((em) => (
                  <button
                    key={em}
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={() => setText((prev) => prev + em)}
                  >
                    {em}
                  </button>
                ))}
              </div>
            )}

            {showGif && (
              <div
                className="card grid grid-3"
                style={{ padding: '0.5rem', gap: '0.4rem', maxHeight: 200, overflowY: 'auto' }}
              >
                {GIFS.map((g) => (
                  <button
                    key={g.label}
                    type="button"
                    onClick={() => sendGif(g.url)}
                    style={{
                      border: '1px solid var(--border)',
                      borderRadius: 8,
                      padding: 2,
                      background: 'transparent',
                      cursor: 'pointer',
                    }}
                    title={g.label}
                  >
                    <img
                      src={g.url}
                      alt={g.label}
                      style={{ width: '100%', height: 70, objectFit: 'cover', borderRadius: 6 }}
                    />
                  </button>
                ))}
              </div>
            )}

            <form onSubmit={sendMessage} className="row">
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => {
                  setShowEmoji((p) => !p);
                  setShowGif(false);
                }}
                title="Add Emoji"
              >
                😊
              </button>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => {
                  setShowGif((p) => !p);
                  setShowEmoji(false);
                }}
                title="Send GIF"
              >
                GIF
              </button>
              <input
                placeholder="Type a message..."
                value={text}
                onChange={(e) => setText(e.target.value)}
                style={{ flex: 1 }}
              />
              <button type="submit" className="btn btn-primary">
                Send
              </button>
            </form>
          </>
        )}
      </div>
    </div>
  );
}
