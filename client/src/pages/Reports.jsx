import { useState, useEffect } from "react";
import { usersAPI, projectsAPI, certificatesAPI } from "../api";
import { Button, Spinner, Alert, StatusBadge, Avatar, C, fmtDate } from "../components/UI";

export default function ReportsPage() {
  const [students, setStudents] = useState([]);
  const [projects, setProjects] = useState([]);
  const [certs, setCerts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [exported, setExported] = useState(false);
  const [alert, setAlert] = useState(null);

  useEffect(() => {
    Promise.all([
      usersAPI.list({ role: "student" }),
      projectsAPI.list({ limit: 200 }),
      certificatesAPI.list(),
    ]).then(([uRes, pRes, cRes]) => {
      setStudents(uRes.data || []);
      setProjects(pRes.data?.projects || []);
      setCerts(cRes.data || []);
    }).finally(() => setLoading(false));
  }, []);

  const getStudentStats = (studentId) => {
    const sid = studentId?.toString();
    const sp = projects.filter(p => (p.owner?._id || p.owner)?.toString() === sid);
    const sc = certs.filter(c => (c.owner?._id || c.owner)?.toString() === sid);
    return {
      total: sp.length,
      verified: sp.filter(p => p.status === "verified").length,
      pending: sp.filter(p => ["pending", "under_review"].includes(p.status)).length,
      verifiedCerts: sc.filter(c => c.status === "verified").length,
      totalCerts: sc.length,
      avgScore: (() => {
        const scored = sp.filter(p => p.verification?.score);
        return scored.length ? Math.round(scored.reduce((s, p) => s + p.verification.score, 0) / scored.length) : null;
      })(),
    };
  };

  const handleExport = () => {
    const rows = [
      ["Name", "Email", "Institution", "Total Projects", "Verified Projects", "Pending", "Verified Certs", "Total Certs", "Avg Score"],
      ...students.map(s => {
        const st = getStudentStats(s._id);
        return [s.name, s.email, s.institution || "", st.total, st.verified, st.pending, st.verifiedCerts, st.totalCerts, st.avgScore || "N/A"];
      })
    ];
    const csv = rows.map(r => r.map(v => `"${v}"`).join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `spvs-report-${new Date().toISOString().split("T")[0]}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    setExported(true);
    setAlert({ type: "success", msg: "Report exported as CSV!" });
    setTimeout(() => { setExported(false); setAlert(null); }, 3000);
  };

  if (loading) return <Spinner />;

  const totalVerified = projects.filter(p => p.status === "verified").length;
  const totalPending = projects.filter(p => ["pending", "under_review"].includes(p.status)).length;

  return (
    <div>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 20 }}>
        <div>
          <h2 style={{ margin: "0 0 4px", fontSize: 20, fontWeight: 800 }}>Reports</h2>
          <p style={{ margin: 0, fontSize: 13, color: C.slate }}>
            {students.length} students · {totalVerified} verified projects · {totalPending} pending
          </p>
        </div>
        <Button onClick={handleExport} variant={exported ? "success" : "primary"}>
          {exported ? "✅ Exported!" : "📥 Export CSV"}
        </Button>
      </div>

      {alert && <Alert type={alert.type}>{alert.msg}</Alert>}

      {/* Summary cards */}
      <div style={{ display: "flex", gap: 14, marginBottom: 20, flexWrap: "wrap" }}>
        {[
          { label: "Total Students", value: students.length, icon: "🎓", color: C.accent },
          { label: "Verified Projects", value: totalVerified, icon: "✅", color: C.green },
          { label: "Pending Review", value: totalPending, icon: "⏳", color: C.amber },
          { label: "Total Certificates", value: certs.filter(c => c.status === "verified").length, icon: "🏅", color: C.purple },
        ].map(s => (
          <div key={s.label} style={{ flex: 1, minWidth: 120, background: C.white, border: `1px solid ${C.slateXL}`, borderRadius: 10, padding: "14px 16px" }}>
            <div style={{ display: "flex", justifyContent: "space-between" }}>
              <div>
                <p style={{ margin: "0 0 3px", fontSize: 11, color: C.slate, fontWeight: 600, textTransform: "uppercase" }}>{s.label}</p>
                <p style={{ margin: 0, fontSize: 26, fontWeight: 800, color: s.color }}>{s.value}</p>
              </div>
              <span style={{ fontSize: 24 }}>{s.icon}</span>
            </div>
          </div>
        ))}
      </div>

      {/* Students table */}
      <div style={{ background: C.white, border: `1px solid ${C.slateXL}`, borderRadius: 12, overflow: "hidden" }}>
        <table style={{ width: "100%", borderCollapse: "collapse" }}>
          <thead>
            <tr style={{ background: C.muted }}>
              {["Student", "Institution", "Verified / Total Projects", "Certifications", "Avg Score", "Status"].map(h => (
                <th key={h} style={{ padding: "10px 16px", textAlign: "left", fontSize: 12, fontWeight: 700, color: C.slate, textTransform: "uppercase", letterSpacing: 0.4 }}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {students.map(s => {
              const st = getStudentStats(s._id);
              return (
                <tr key={s._id} style={{ borderTop: `1px solid ${C.slateXL}` }}>
                  <td style={{ padding: "12px 16px" }}>
                    <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                      <Avatar name={s.name} size={32} role="student" />
                      <div>
                        <p style={{ margin: 0, fontSize: 14, fontWeight: 600, color: C.navy }}>{s.name}</p>
                        <p style={{ margin: 0, fontSize: 12, color: C.slate }}>{s.email}</p>
                      </div>
                    </div>
                  </td>
                  <td style={{ padding: "12px 16px", fontSize: 13, color: C.slate }}>{s.institution || "—"}</td>
                  <td style={{ padding: "12px 16px" }}>
                    <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                      <span style={{ fontSize: 16, fontWeight: 700, color: C.green }}>{st.verified}</span>
                      <span style={{ color: C.slateLight, fontSize: 13 }}>/ {st.total}</span>
                      {st.pending > 0 && (
                        <span style={{ background: C.amberLight, color: C.amberDark, padding: "1px 8px", borderRadius: 10, fontSize: 11 }}>
                          {st.pending} pending
                        </span>
                      )}
                    </div>
                  </td>
                  <td style={{ padding: "12px 16px" }}>
                    <span style={{ fontWeight: 700, color: C.amber }}>{st.verifiedCerts}</span>
                    <span style={{ color: C.slateLight, fontSize: 13 }}> / {st.totalCerts}</span>
                  </td>
                  <td style={{ padding: "12px 16px" }}>
                    {st.avgScore
                      ? <span style={{ fontWeight: 700, color: st.avgScore >= 80 ? C.green : C.amber }}>{st.avgScore}%</span>
                      : <span style={{ color: C.slateLight, fontSize: 13 }}>—</span>}
                  </td>
                  <td style={{ padding: "12px 16px" }}><StatusBadge status={s.status} /></td>
                </tr>
              );
            })}
          </tbody>
        </table>
        {students.length === 0 && (
          <div style={{ padding: "32px", textAlign: "center", color: C.slateLight, fontSize: 14 }}>
            No student data available
          </div>
        )}
      </div>
    </div>
  );
}
