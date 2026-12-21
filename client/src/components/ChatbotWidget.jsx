import React, { useState } from 'react';

function getBotReply(input) {
  const q = input.toLowerCase();
  if (q.includes('credit') || q.includes('buy')) {
    return 'You start with 2 time credits. Teaching 1 hour earns +1 credit, and learning 1 hour costs 1 credit. You can also click your credit pill at the top to view history, or open Settings (⚙) to buy more credits.';
  }
  if (q.includes('trust') || q.includes('level')) {
    return 'Trust Levels go from L0 (Unverified) to L4 (Community Mentor). Verify your email & complete your profile for L1 (online sessions), complete 3+ sessions with 4.0+ rating for L2 (in-person), and reach L3 to host Workshops.';
  }
  if (q.includes('workshop') || q.includes('group')) {
    return 'Open the ≡ menu → Workshops! Level 3+ users can host group workshops at the top of the Workshops page, and any Level 1+ user can join ongoing workshops below.';
  }
  if (q.includes('friend') || q.includes('username')) {
    return 'Open the ≡ menu → Friends to search students by their unique @username or name, send friend requests, and start a chat or video call.';
  }
  if (q.includes('video') || q.includes('call') || q.includes('chat') || q.includes('message')) {
    return 'Go to Messages from the ≡ menu (or click Message on any profile/friend) to send text, emojis, GIFs, or click "Start Video Call" for an instant video room.';
  }
  if (q.includes('setting') || q.includes('delete') || q.includes('privacy')) {
    return 'Click the ⚙ Settings icon in the top bar to change your username, update privacy settings, buy credits, or delete your account.';
  }
  return 'Hi! I am the SkillSwap Assistant. Ask me about time credits, Trust Levels, workshops, friends, messages/video calls, or account settings.';
}

export default function ChatbotWidget() {
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState('');
  const [messages, setMessages] = useState([
    {
      from: 'bot',
      text: 'Hi! Need help with SkillSwap? Ask me about credits, trust levels, workshops, or friends.',
    },
  ]);

  const send = (e) => {
    e.preventDefault();
    if (!input.trim()) return;
    const userText = input.trim();
    const reply = getBotReply(userText);
    setMessages((prev) => [
      ...prev,
      { from: 'user', text: userText },
      { from: 'bot', text: reply },
    ]);
    setInput('');
  };

  return (
    <div style={{ position: 'fixed', bottom: 20, right: 20, zIndex: 90 }}>
      {open ? (
        <div
          className="card stack"
          style={{
            width: 320,
            height: 390,
            padding: '0.85rem',
            boxShadow: '0 16px 40px rgba(15, 23, 42, 0.25)',
          }}
        >
          <div className="row-between" style={{ borderBottom: '1px solid var(--border)', paddingBottom: '0.45rem' }}>
            <strong>SkillSwap AI Help</strong>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => setOpen(false)}
              style={{ padding: '0.15rem 0.5rem' }}
            >
              ×
            </button>
          </div>

          <div className="stack" style={{ flex: 1, overflowY: 'auto', gap: '0.5rem' }}>
            {messages.map((m, i) => (
              <div
                key={i}
                style={{
                  alignSelf: m.from === 'user' ? 'flex-end' : 'flex-start',
                  background: m.from === 'user' ? 'var(--accent)' : 'var(--surface-muted)',
                  color: m.from === 'user' ? '#fff' : 'var(--text)',
                  padding: '0.45rem 0.7rem',
                  borderRadius: 10,
                  fontSize: '0.86rem',
                  maxWidth: '85%',
                }}
              >
                {m.text}
              </div>
            ))}
          </div>

          <form onSubmit={send} className="row" style={{ gap: '0.4rem' }}>
            <input
              placeholder="Ask a question..."
              value={input}
              onChange={(e) => setInput(e.target.value)}
              style={{ flex: 1, padding: '0.45rem 0.65rem', fontSize: '0.86rem' }}
            />
            <button type="submit" className="btn btn-primary btn-sm">
              Send
            </button>
          </form>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-label="Open AI Help Chatbot"
          style={{
            width: 54,
            height: 54,
            borderRadius: '50%',
            border: 'none',
            background: 'var(--accent)',
            color: '#fff',
            fontSize: '1.35rem',
            cursor: 'pointer',
            boxShadow: '0 8px 24px rgba(79, 70, 229, 0.4)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          💬
        </button>
      )}
    </div>
  );
}
