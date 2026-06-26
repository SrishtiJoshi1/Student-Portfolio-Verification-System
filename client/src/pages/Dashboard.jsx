import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { dashboardAPI } from "../api";
import { Card, StatusBadge, Spinner, Avatar, C, fmtDate } from "../components/UI";

function StatCard({ label, value, icon, color, sub }) {
  return (
    <Card style={{ flex: 1, minWidth: 140 }}>
      <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between" }}>
        <div>
          <p style={{ margin: "0 0 4px", fontSize: 12, color: C.slate, fontWeight: 600, textTransform: "uppercase", letterSpacing: 0.5 }}>{label}</p>
          <p style={{ margin: 0, fontSize: 30, fontWeight: 800, color: color || C.navy }}>{value}</p>
          {sub && <p style={{ margin: "4px 0 0", fontSize: 12, color: C.slateLight }}>{sub}</p>}
        </div>
        <span style={{ fontSize: 28 }}>{icon}</span>
      </div>
    </Card>
  );
}

export default function DashboardPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    dashboardAPI.get().then(r => setData(r.data)).catch(() => {}).finally(() => setLoading(false));
  }, []);

  if (loading) return <Spinner />;

  if (user.role === "student") return (
    <div>
      <div style={{ marginBottom: 24 }}>
        <h2 style={{ margin: "0 0 4px", fontSize: 22, fontWeight: 800 }}>Welcome back, {user.name.split(" ")[0]}! 👋</h2>
        <p style={{ margin: 0, color: C.slate, fontSize: 14 }}>Here's your portfolio overview.</p>
      </div>
      <div style={{ display: "flex", gap: 16, marginBottom: 24, flexWrap: "wrap" }}>
        <StatCard label="Verified Projects" value={data?.verifiedProjects || 0} icon="✅" color={C.green} sub={`${data?.pendingProjects || 0} pending`} />
        <StatCard label="Total Projects" value={data?.totalProjects || 0} icon="💻" color={C.accent} />
        <StatCard label="Verified Certs" value={data?.verifiedCerts || 0} icon="🏅" color={C.amber} sub={`of ${data?.totalCerts || 0} total`} />
      </div>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 20 }}>
        <Card>
          <h3 style={{ margin: "0 0 14px", fontSize: 15, fontWeight: 700 }}>Recent Projects</h3>
          {!data?.recentProjects?.length ? <p style={{ color: C.slateLight, fontSize: 13 }}>No projects yet.</p> :
            data.recentProjects.map(p => (
              <div key={p._id} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "8px 0", borderBottom: `1px solid ${C.muted}` }}>
                <div><p style={{ margin: 0, fontSize: 13, fontWeight: 600 }}>{p.title}</p><p style={{ margin: 0, fontSize: 11, color: C.slateLight }}>{fmtDate(p.submittedAt || p.createdAt)}</p></div>
                <StatusBadge status={p.status} />
              </div>
            ))}
          <button onClick={() => navigate("/projects")} style={{ marginTop: 12, background: "none", border: "none", color: C.accent, fontSize: 13, fontWeight: 600, cursor: "pointer", padding: 0 }}>View all →</button>
        </Card>
        <Card>
          <h3 style={{ margin: "0 0 14px", fontSize: 15, fontWeight: 700 }}>Recent Notifications</h3>
          {!data?.recentNotifications?.length ? <p style={{ color: C.slateLight, fontSize: 13 }}>No new notifications.</p> :
            data.recentNotifications.map(n => <div key={n._id} style={{ padding: "7px 0", borderBottom: `1px solid ${C.muted}`, fontSize: 13, color: C.navyLight }}>{n.message}</div>)}
          <button onClick={() => navigate("/notifications")} style={{ marginTop: 12, background: "none", border: "none", color: C.accent, fontSize: 13, fontWeight: 600, cursor: "pointer", padding: 0 }}>View all →</button>
        </Card>
      </div>
    </div>
  );

  if (user.role === "faculty_verifier") return (
    <div>
      <div style={{ marginBottom: 24 }}><h2 style={{ margin: "0 0 4px", fontSize: 22, fontWeight: 800 }}>Verifier Dashboard</h2><p style={{ margin: 0, color: C.slate }}>Manage your review queue.</p></div>
      <div style={{ display: "flex", gap: 16, marginBottom: 24, flexWrap: "wrap" }}>
        <StatCard label="Pending Review" value={data?.pendingVerifications || 0} icon="📋" color={C.amber} />
        <StatCard label="Total Verifications" value={data?.totalVerifications || 0} icon="✅" color={C.green} />
        <StatCard label="My Reviews" value={data?.myReviewed || 0} icon="👤" color={C.accent} />
      </div>
      <Card>
        <h3 style={{ margin: "0 0 14px", fontSize: 15, fontWeight: 700 }}>Pending Queue</h3>
        {!data?.recentQueue?.length ? <p style={{ color: C.slateLight, fontSize: 13 }}>Queue is empty.</p> :
          data.recentQueue.map(vr => (
            <div key={vr._id} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "10px 0", borderBottom: `1px solid ${C.muted}` }}>
              <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                <Avatar name={vr.student?.name || "?"} size={32} role="student" />
                <div><p style={{ margin: 0, fontSize: 13, fontWeight: 600 }}>{vr.project?.title}</p><p style={{ margin: 0, fontSize: 11, color: C.slate }}>{vr.student?.name} · {fmtDate(vr.requestedAt)}</p></div>
              </div>
              <button onClick={() => navigate("/queue")} style={{ padding: "5px 14px", borderRadius: 8, border: `1.5px solid ${C.accent}`, background: "transparent", color: C.accent, fontSize: 13, fontWeight: 600, cursor: "pointer" }}>Review</button>
            </div>
          ))}
        <button onClick={() => navigate("/queue")} style={{ marginTop: 12, background: "none", border: "none", color: C.accent, fontSize: 13, fontWeight: 600, cursor: "pointer", padding: 0 }}>View full queue →</button>
      </Card>
    </div>
  );

  if (user.role === "recruiter") return (
    <div>
      <div style={{ marginBottom: 24 }}><h2 style={{ margin: "0 0 4px", fontSize: 22, fontWeight: 800 }}>Recruiter Dashboard</h2><p style={{ margin: 0, color: C.slate }}>Discover verified student talent.</p></div>
      <div style={{ display: "flex", gap: 16, marginBottom: 24, flexWrap: "wrap" }}>
        <StatCard label="Verified Students" value={data?.totalStudents || 0} icon="🎓" color={C.accent} />
        <StatCard label="Verified Projects" value={data?.verifiedProjects || 0} icon="✅" color={C.green} />
        <StatCard label="Total Projects" value={data?.totalProjects || 0} icon="💻" />
      </div>
      <Card><button onClick={() => navigate("/search")} style={{ width: "100%", padding: "14px", borderRadius: 8, border: `2px dashed ${C.accent}`, background: C.accentLight, color: C.accentDark, fontSize: 15, fontWeight: 600, cursor: "pointer" }}>🔍 Search Verified Student Portfolios →</button></Card>
    </div>
  );

  // Admin
  return (
    <div>
      <div style={{ marginBottom: 24 }}><h2 style={{ margin: "0 0 4px", fontSize: 22, fontWeight: 800 }}>Admin Dashboard</h2><p style={{ margin: 0, color: C.slate }}>Platform overview.</p></div>
      <div style={{ display: "flex", gap: 16, marginBottom: 24, flexWrap: "wrap" }}>
        <StatCard label="Total Users" value={data?.totalUsers || 0} icon="👥" color={C.accent} />
        <StatCard label="Total Projects" value={data?.totalProjects || 0} icon="💻" />
        <StatCard label="Verified" value={(data?.byStatus || []).find(s => s._id === "verified")?.count || 0} icon="✅" color={C.green} />
        <StatCard label="Pending" value={data?.pendingVerifications || 0} icon="⏳" color={C.amber} />
        <StatCard label="Avg Score" value={(data?.avgScore || 0) + "%"} icon="📊" color={C.blue} />
        <StatCard label="Approval Rate" value={(data?.approvalRate || 0) + "%"} icon="🎯" color={C.purple} />
      </div>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 20 }}>
        <Card>
          <h3 style={{ margin: "0 0 14px", fontSize: 15, fontWeight: 700 }}>Users by Role</h3>
          {(data?.byRole || []).map(r => <div key={r._id} style={{ display: "flex", justifyContent: "space-between", padding: "6px 0", borderBottom: `1px solid ${C.muted}`, fontSize: 13 }}><span style={{ textTransform: "capitalize" }}>{r._id?.replace(/_/g, " ")}</span><strong>{r.count}</strong></div>)}
        </Card>
        <Card>
          <h3 style={{ margin: "0 0 14px", fontSize: 15, fontWeight: 700 }}>Top Technologies</h3>
          {(data?.topTech || []).map(t => <div key={t._id} style={{ display: "flex", justifyContent: "space-between", padding: "5px 0", borderBottom: `1px solid ${C.muted}`, fontSize: 13 }}><span>{t._id}</span><strong>{t.count}</strong></div>)}
        </Card>
      </div>
    </div>
  );
}
