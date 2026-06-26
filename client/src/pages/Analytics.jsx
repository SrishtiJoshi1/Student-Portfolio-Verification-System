import { useState, useEffect } from "react";
import { dashboardAPI } from "../api";
import { Card, Spinner, C } from "../components/UI";

function BarChart({ data, valueKey = "count", labelKey = "_id", color = C.accent, maxVal }) {
  const max = maxVal || Math.max(...data.map(d => d[valueKey]), 1);
  return (
    <div style={{ display: "grid", gap: 8 }}>
      {data.map((d, i) => (
        <div key={i}>
          <div style={{ display: "flex", justifyContent: "space-between", fontSize: 13, marginBottom: 4 }}>
            <span style={{ color: C.navyLight, textTransform: "capitalize" }}>{String(d[labelKey]).replace(/_/g, " ")}</span>
            <strong style={{ color: C.navy }}>{d[valueKey]}</strong>
          </div>
          <div style={{ background: C.muted, borderRadius: 4, height: 8 }}>
            <div style={{ background: color, height: 8, borderRadius: 4, width: `${(d[valueKey] / max) * 100}%`, transition: "width 0.6s ease" }} />
          </div>
        </div>
      ))}
    </div>
  );
}

export default function AnalyticsPage() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    dashboardAPI.get().then(r => setData(r.data)).finally(() => setLoading(false));
  }, []);

  if (loading) return <Spinner />;

  const stats = [
    { label: "Total Users", value: data?.totalUsers || 0, icon: "👥", color: C.accent },
    { label: "Total Projects", value: data?.totalProjects || 0, icon: "💻", color: C.navy },
    { label: "Certificates", value: data?.totalCerts || 0, icon: "🏅", color: C.amber },
    { label: "Pending Reviews", value: data?.pendingVerifications || 0, icon: "⏳", color: C.amber },
    { label: "Avg Verify Score", value: (data?.avgScore || 0) + "%", icon: "📊", color: C.blue },
    { label: "Approval Rate", value: (data?.approvalRate || 0) + "%", icon: "🎯", color: C.green },
  ];

  return (
    <div>
      <div style={{ marginBottom: 24 }}>
        <h2 style={{ margin: "0 0 4px", fontSize: 20, fontWeight: 800 }}>Platform Analytics</h2>
        <p style={{ margin: 0, fontSize: 13, color: C.slate }}>Real-time platform metrics and trends</p>
      </div>

      {/* Stat cards */}
      <div style={{ display: "flex", gap: 16, marginBottom: 24, flexWrap: "wrap" }}>
        {stats.map(s => (
          <Card key={s.label} style={{ flex: 1, minWidth: 140 }}>
            <div style={{ display: "flex", justifyContent: "space-between" }}>
              <div>
                <p style={{ margin: "0 0 4px", fontSize: 12, color: C.slate, fontWeight: 600, textTransform: "uppercase", letterSpacing: 0.5 }}>{s.label}</p>
                <p style={{ margin: 0, fontSize: 28, fontWeight: 800, color: s.color }}>{s.value}</p>
              </div>
              <span style={{ fontSize: 26 }}>{s.icon}</span>
            </div>
          </Card>
        ))}
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 20, marginBottom: 20 }}>
        <Card>
          <h3 style={{ margin: "0 0 16px", fontSize: 15, fontWeight: 700 }}>Users by Role</h3>
          {(data?.byRole || []).length > 0
            ? <BarChart data={data.byRole} color={C.accent} />
            : <p style={{ color: C.slateLight, fontSize: 13 }}>No data available</p>}
        </Card>

        <Card>
          <h3 style={{ margin: "0 0 16px", fontSize: 15, fontWeight: 700 }}>Projects by Status</h3>
          {(data?.byStatus || []).length > 0
            ? <BarChart data={data.byStatus} color={C.green} />
            : <p style={{ color: C.slateLight, fontSize: 13 }}>No data available</p>}
        </Card>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 20 }}>
        <Card>
          <h3 style={{ margin: "0 0 16px", fontSize: 15, fontWeight: 700 }}>Top Technologies</h3>
          {(data?.topTech || []).length > 0
            ? <BarChart data={data.topTech} color={C.purple} />
            : <p style={{ color: C.slateLight, fontSize: 13 }}>No data available</p>}
        </Card>

        <Card>
          <h3 style={{ margin: "0 0 16px", fontSize: 15, fontWeight: 700 }}>Verification Summary</h3>
          <div style={{ textAlign: "center", padding: "16px 0" }}>
            <div style={{ fontSize: 52, fontWeight: 800, color: C.green, marginBottom: 4 }}>
              {data?.approvalRate || 0}%
            </div>
            <p style={{ margin: "0 0 16px", color: C.slate, fontSize: 13 }}>Overall Approval Rate</p>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
              <div style={{ background: C.greenLight, borderRadius: 8, padding: 12 }}>
                <p style={{ margin: 0, fontSize: 22, fontWeight: 700, color: C.greenDark }}>
                  {(data?.byStatus || []).find(s => s._id === "verified")?.count || 0}
                </p>
                <p style={{ margin: 0, fontSize: 11, color: C.greenDark }}>Verified</p>
              </div>
              <div style={{ background: C.amberLight, borderRadius: 8, padding: 12 }}>
                <p style={{ margin: 0, fontSize: 22, fontWeight: 700, color: C.amberDark }}>
                  {data?.pendingVerifications || 0}
                </p>
                <p style={{ margin: 0, fontSize: 11, color: C.amberDark }}>Pending</p>
              </div>
            </div>
            <div style={{ marginTop: 12, background: C.blueLight, borderRadius: 8, padding: 12 }}>
              <p style={{ margin: 0, fontSize: 22, fontWeight: 700, color: C.blueDark }}>{data?.avgScore || 0}%</p>
              <p style={{ margin: 0, fontSize: 11, color: C.blueDark }}>Average Verification Score</p>
            </div>
          </div>
        </Card>
      </div>
    </div>
  );
}
