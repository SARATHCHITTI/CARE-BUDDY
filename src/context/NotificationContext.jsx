import { createContext, useContext, useEffect, useState } from "react";
import {
  collection,
  onSnapshot,
  query,
  updateDoc,
  doc,
  where,
} from "firebase/firestore";
import { db } from "../lib/firebase";
import { useAuth } from "./AuthContext";

const NotificationContext = createContext(null);

// Notification doc shape (from seed data):
// { uid, title, body, type, read, createdAt }
// The `uid` field is the user the notification is FOR (rules allow
// read/update only when resource.data.uid == request.auth.uid).
export function NotificationProvider({ children }) {
  const { user } = useAuth();
  const [notifications, setNotifications] = useState([]);

  useEffect(() => {
    if (!user) {
      setNotifications([]);
      return undefined;
    }
    // No orderBy here: a where() + orderBy() on different fields needs a
    // composite index. We sort client-side instead (see below).
    const q = query(
      collection(db, "notifications"),
      where("uid", "==", user.uid)
    );
    const unsub = onSnapshot(q, (snap) => {
      const items = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
      items.sort((a, b) => toMillis(b.createdAt) - toMillis(a.createdAt));
      setNotifications(items);
    });
    return unsub;
  }, [user]);

  const unreadCount = notifications.filter((n) => !n.read).length;

  async function markRead(id) {
    await updateDoc(doc(db, "notifications", id), { read: true });
  }

  async function markAllRead() {
    await Promise.all(
      notifications
        .filter((n) => !n.read)
        .map((n) => updateDoc(doc(db, "notifications", n.id), { read: true }))
    );
  }

  return (
    <NotificationContext.Provider
      value={{ notifications, unreadCount, markRead, markAllRead }}
    >
      {children}
    </NotificationContext.Provider>
  );
}

export function useNotifications() {
  return useContext(NotificationContext);
}

// createdAt may be a Firestore Timestamp (serverTimestamp) or an ISO string
// (seed data). Normalise both to epoch millis for sorting.
export function toMillis(value) {
  if (!value) return 0;
  if (typeof value.toDate === "function") return value.toDate().getTime();
  const parsed = Date.parse(value);
  return Number.isNaN(parsed) ? 0 : parsed;
}
