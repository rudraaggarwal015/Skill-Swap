import React, { createContext, useContext, useEffect, useRef, useState } from 'react';
import { apiFetch } from '../api/client';
import { useAuth } from './AuthContext';

const NotificationContext = createContext(null);

export function NotificationProvider({ children }) {
  const { user } = useAuth();
  const [permission, setPermission] = useState(() =>
    typeof Notification !== 'undefined' ? Notification.permission : 'unsupported'
  );
  const snapshotRef = useRef(null);

  const requestPermission = async () => {
    if (typeof Notification === 'undefined') return 'unsupported';
    const res = await Notification.requestPermission();
    setPermission(res);
    if (res === 'granted') {
      new Notification('SkillSwap Alerts Enabled', {
        body: 'You will now receive desktop notifications for requests, matches, and messages.',
      });
    }
    return res;
  };

  useEffect(() => {
    if (!user || permission !== 'granted') return;

    let active = true;

    async function checkUpdates() {
      try {
        const [sessData, friendData, convData] = await Promise.all([
          apiFetch('/api/sessions'),
          apiFetch('/api/friends'),
          apiFetch('/api/messages/conversations'),
        ]);
        if (!active) return;

        const sessions = sessData.sessions || [];
        const incomingSessions = sessions.filter((s) => s.my_role === 'teacher' && s.status === 'pending').length;
        const acceptedSessions = sessions.filter((s) => s.my_role === 'learner' && s.status === 'accepted').length;
        const incomingFriends = (friendData.incoming || []).length;
        const latestMsgAt = (convData.conversations || [])[0]?.last_message_at || '';

        const prev = snapshotRef.current;
        if (prev) {
          if (incomingSessions > prev.incomingSessions) {
            new Notification('New Session Request', {
              body: 'A student requested a skill-exchange session with you!',
            });
          }
          if (acceptedSessions > prev.acceptedSessions) {
            new Notification('Session Request Accepted', {
              body: 'Your session request was accepted! Check Sessions to view details.',
            });
          }
          if (incomingFriends > prev.incomingFriends) {
            new Notification('New Friend Request', {
              body: 'Someone sent you a friend request on SkillSwap!',
            });
          }
          if (latestMsgAt && latestMsgAt !== prev.latestMsgAt) {
            new Notification('New Message on SkillSwap', {
              body: `New message from ${(convData.conversations || [])[0]?.name || 'a peer'}.`,
            });
          }
        }

        snapshotRef.current = {
          incomingSessions,
          acceptedSessions,
          incomingFriends,
          latestMsgAt,
        };
      } catch {
        // Ignore transient polling errors
      }
    }

    checkUpdates();
    const timer = setInterval(checkUpdates, 15000);
    return () => {
      active = false;
      clearInterval(timer);
    };
  }, [user, permission]);

  return (
    <NotificationContext.Provider value={{ permission, requestPermission }}>
      {children}
    </NotificationContext.Provider>
  );
}

export function useNotifications() {
  return useContext(NotificationContext);
}
