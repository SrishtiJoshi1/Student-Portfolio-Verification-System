import { useState, useEffect } from "react";
import { notificationsAPI } from "../api";
import { Card, Button, EmptyState, Spinner, Alert, C, fmtDate } from "../components/UI";

export default function NotificationsPage() {
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [alert, setAlert] = useState(null);

  const load = () => {
    setLoading(true);
    notificationsAPI.list().then(r => {
      setNotifications(r.data?.notifications || []);
      setUnreadCount(r.data?.unreadCount || 0);
    }).finally(() => setLoading(false));
  };
  useEffect(load, []);

  const markRead = async (id) => {
    await notificationsAPI.markRead(id);
    setNotifications(ns => ns.map(n => n._id === id ? { ...n, read: true } : n));
    setUnreadCount(c => Math.max(0, c - 1));
  };

  const markAll = async () => {
    await notificationsAPI.markAllRead();
    setNotifications(ns => ns.map(n => ({ ...n, read: true })));
    setUnreadCount(0);
    setAlert({ type: "success", msg: "All notifications marked as read" });
    setTimeout(() => setAlert(null), 2000);
  };

  const icons = {
    verification_approved: "✅",
    verification_rejected: "❌",
    review_request: "📋",
    review_started: "👀",
    certificate_pending: "🏅",
    certificate_verified: "🏅",
    submission_received: "📥",
    default: "🔔",
  };

  if (loading) return <Spinner />;

  return (
    <div>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 20 }}>
        <div>
          <h2 style={{ margin: "0 0 4px", fontSize: 20, fontWeight: 800 }}>Notifications</h2>
          <p style={{ margin: 0, fontSize: 13, color: C.slate }}>{unreadCount} unread</p>
        </div>
        {unreadCount > 0 && (
          <Button onClick={markAll} variant="ghost" size="sm">Mark all as read</Button>
        )}
      </div>

      {alert && <Alert type={alert.type}>{alert.msg}</Alert>}

      {notifications.length === 0
        ? <EmptyState icon="🔔" title="No notifications" subtitle="You're all caught up!" />
        : (
          <div style={{ display: "grid", gap: 8 }}>
            {notifications.map(n => (
              <div
                key={n._id}
                onClick={() => !n.read && markRead(n._id)}
                style={{
                  display: "flex", alignItems: "center", gap: 14,
                  padding: "14px 16px", borderRadius: 10,
                  border: `1px solid ${n.read ? C.slateXL : C.accent}`,
                  background: n.read ? C.white : C.accentLight,
                  cursor: n.read ? "default" : "pointer", transition: "all 0.15s"
                }}
              >
                <span style={{ fontSize: 22, flexShrink: 0 }}>{icons[n.type] || icons.default}</span>
                <div style={{ flex: 1 }}>
                  <p style={{ margin: 0, fontSize: 14, color: n.read ? C.slate : C.navy, fontWeight: n.read ? 400 : 600 }}>
                    {n.message}
                  </p>
                  <p style={{ margin: "3px 0 0", fontSize: 12, color: C.slateLight }}>{fmtDate(n.createdAt)}</p>
                </div>
                {!n.read && (
                  <div style={{ width: 8, height: 8, borderRadius: "50%", background: C.accent, flexShrink: 0 }} />
                )}
              </div>
            ))}
          </div>
        )}
    </div>
  );
}
