import { useState, useEffect } from "react";
import { auditAPI } from "../api";
import { Card, Input, EmptyState, Spinner, Avatar, C, fmtDate } from "../components/UI";

const ACTION_ICONS = {
  project_submitted: "💻", project_updated: "✏️", project_created: "🆕", project_deleted: "🗑️",
  verification_approved: "✅", verification_rejected: "❌", verification_started: "👀",
  certificate_submitted: "🏅", certificate_verified: "🏅",
  profile_updated: "👤", role_assigned: "👥", user_created: "👤",
  user_status_changed: "🔄", user_login: "🔑", account_registered: "🎉",
  appeal_submitted: "⚖️", ai_analysis_run: "🤖", default: "📋",
};

export default function AuditPage() {
  const [events, setEvents] = useState([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);

  const load = (p = 1, s = "") => {
    setLoading(true);
    auditAPI.list({ search: s, page: p, limit: 30 })
      .then(r => { setEvents(r.data?.events || []); setTotal(r.data?.total || 0); })
      .finally(() => setLoading(false));
  };

  useEffect(() => { load(1, search); }, [search]);

  return (
    <div>
      <div style={{ marginBottom: 20 }}>
        <h2 style={{ margin: "0 0 4px", fontSize: 20, fontWeight: 800 }}>Audit Log</h2>
        <p style={{ margin: 0, fontSize: 13, color: C.slate }}>
          Immutable record of all platform actions · {total} total events
        </p>
      </div>

      <div style={{ marginBottom: 16 }}>
        <Input label="" value={search} onChange={setSearch} placeholder="Search audit events..." />
      </div>

      {loading ? <Spinner /> : events.length === 0
        ? <EmptyState icon="📜" title="No audit events" subtitle="No events match your search" />
        : (
          <div style={{ display: "grid", gap: 6 }}>
            {events.map(e => (
              <div key={e._id} style={{ display: "flex", gap: 12, padding: "12px 16px", borderRadius: 8, border: `1px solid ${C.slateXL}`, background: C.white }}>
                <span style={{ fontSize: 20, flexShrink: 0, marginTop: 1 }}>{ACTION_ICONS[e.action] || ACTION_ICONS.default}</span>
                <div style={{ flex: 1 }}>
                  <p style={{ margin: "0 0 3px", fontSize: 13, color: C.navy, fontWeight: 500 }}>{e.details}</p>
                  <div style={{ display: "flex", gap: 16, fontSize: 12, color: C.slateLight, flexWrap: "wrap" }}>
                    {e.actor && (
                      <span style={{ display: "flex", alignItems: "center", gap: 4 }}>
                        <Avatar name={e.actor.name || "?"} size={16} role={e.actor.role} />
                        {e.actor.name || e.actor.email}
                      </span>
                    )}
                    <span>
                      <code style={{ background: C.muted, padding: "1px 5px", borderRadius: 3, fontSize: 11 }}>{e.action}</code>
                    </span>
                    <span>{fmtDate(e.createdAt)}</span>
                  </div>
                </div>
              </div>
            ))}
            {total > 30 && (
              <div style={{ display: "flex", justifyContent: "center", gap: 8, marginTop: 8 }}>
                <button onClick={() => { setPage(p => p - 1); load(page - 1, search); }} disabled={page === 1}
                  style={{ padding: "6px 14px", borderRadius: 6, border: `1px solid ${C.slateXL}`, background: "white", cursor: page === 1 ? "not-allowed" : "pointer", opacity: page === 1 ? 0.5 : 1 }}>
                  ← Prev
                </button>
                <span style={{ padding: "6px 14px", fontSize: 13, color: C.slate }}>Page {page}</span>
                <button onClick={() => { setPage(p => p + 1); load(page + 1, search); }} disabled={events.length < 30}
                  style={{ padding: "6px 14px", borderRadius: 6, border: `1px solid ${C.slateXL}`, background: "white", cursor: events.length < 30 ? "not-allowed" : "pointer", opacity: events.length < 30 ? 0.5 : 1 }}>
                  Next →
                </button>
              </div>
            )}
          </div>
        )}
    </div>
  );
}
