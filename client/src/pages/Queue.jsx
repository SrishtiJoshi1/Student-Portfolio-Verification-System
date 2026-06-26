// Queue.jsx
import { useState, useEffect } from "react";
import { verificationsAPI, aiAPI } from "../api";
import { Card, Button, Input, Modal, StatusBadge, EmptyState, Spinner, Alert, TechBadge, Avatar, C, fmtDate } from "../components/UI";

export function QueuePage() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState(null);
  const [filter, setFilter] = useState("pending");
  const [decision, setDecision] = useState({ notes: "", score: "" });
  const [aiLoading, setAiLoading] = useState(false);
  const [aiAssist, setAiAssist] = useState(null);
  const [deciding, setDeciding] = useState(false);
  const [alert, setAlert] = useState(null);

  const load = () => {
    setLoading(true);
    verificationsAPI.list({ status: filter }).then(r => setItems(r.data?.verifications || [])).finally(() => setLoading(false));
  };
  useEffect(load, [filter]);

  const handleAIAssist = async (vr) => {
    setAiLoading(true); setAiAssist(null);
    try {
      const res = await aiAPI.reviewerAssist({ title: vr.project?.title, description: vr.project?.description, techStack: vr.project?.techStack, repoUrl: vr.project?.repoUrl, demoUrl: vr.project?.demoUrl, existingNotes: decision.notes });
      setAiAssist(res.data);
      if (res.data?.suggestedScore && !decision.score) setDecision(d => ({ ...d, score: String(res.data.suggestedScore) }));
    } catch { setAiAssist({ summary: "AI unavailable.", suggestedScore: null, redFlags: [], verificationChecklist: [], fallback: true }); }
    setAiLoading(false);
  };

  const handleStartReview = async (vr) => {
    try { await verificationsAPI.startReview(vr._id); load(); } catch {}
  };

  const handleDecide = async (decision_type) => {
    if (!decision.notes.trim()) { setAlert({ type: "error", msg: "Reviewer notes are required" }); return; }
    setDeciding(true);
    try {
      await verificationsAPI.decide(selected._id, { decision: decision_type, notes: decision.notes, score: decision.score ? parseInt(decision.score) : undefined });
      setSelected(null); setDecision({ notes: "", score: "" }); setAiAssist(null); load();
      setAlert({ type: "success", msg: `Verification ${decision_type}!` });
      setTimeout(() => setAlert(null), 3000);
    } catch (err) { setAlert({ type: "error", msg: err?.message || "Decision failed" }); }
    setDeciding(false);
  };

  if (loading) return <Spinner />;

  return (
    <div>
      <div style={{ marginBottom: 20 }}>
        <h2 style={{ margin: "0 0 4px", fontSize: 20, fontWeight: 800 }}>Verification Queue</h2>
        <p style={{ margin: 0, fontSize: 13, color: C.slate }}>{items.filter(v => v.status === "pending").length} pending</p>
      </div>
      {alert && <Alert type={alert.type}>{alert.msg}</Alert>}
      <div style={{ display: "flex", gap: 8, marginBottom: 20 }}>
        {["pending", "under_review", "approved", "rejected", "all"].map(f => (
          <button key={f} onClick={() => setFilter(f)} style={{ padding: "5px 14px", borderRadius: 20, border: `1px solid ${filter === f ? C.accent : C.slateXL}`, background: filter === f ? C.accentLight : "transparent", color: filter === f ? C.accentDark : C.slate, fontSize: 13, fontWeight: filter === f ? 600 : 400, cursor: "pointer" }}>{f.replace("_", " ")}</button>
        ))}
      </div>
      {items.length === 0 ? <EmptyState icon="📋" title="Queue empty" subtitle={`No ${filter === "all" ? "" : filter} items`} /> :
        <div style={{ display: "grid", gap: 12 }}>
          {items.map(vr => (
            <Card key={vr._id}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                  <Avatar name={vr.student?.name || "?"} size={42} role="student" />
                  <div>
                    <h3 style={{ margin: "0 0 2px", fontSize: 15, fontWeight: 700 }}>{vr.project?.title}</h3>
                    <p style={{ margin: 0, fontSize: 12, color: C.slate }}>{vr.student?.name} · {vr.student?.institution}</p>
                    <p style={{ margin: "3px 0 0", fontSize: 12, color: C.slateLight }}>{fmtDate(vr.requestedAt)}</p>
                    {vr.score && <p style={{ margin: "3px 0 0", fontSize: 12, fontWeight: 600, color: C.green }}>Score: {vr.score}/100</p>}
                  </div>
                </div>
                <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
                  <StatusBadge status={vr.status} />
                  {vr.status === "pending" && <Button onClick={() => handleStartReview(vr)} variant="ghost" size="sm">Start Review</Button>}
                  {["pending", "under_review"].includes(vr.status) && <Button onClick={() => { setSelected(vr); setDecision({ notes: "", score: "" }); setAiAssist(null); }} size="sm">Decide</Button>}
                </div>
              </div>
              {vr.notes && <div style={{ marginTop: 10, padding: "8px 12px", background: C.muted, borderRadius: 6, fontSize: 12 }}><strong>Notes:</strong> {vr.notes}</div>}
            </Card>
          ))}
        </div>}

      {selected && (
        <Modal title="Review Decision" onClose={() => { setSelected(null); setAiAssist(null); }} width={620}>
          <div style={{ background: C.offWhite, borderRadius: 8, padding: 14, marginBottom: 16 }}>
            <div style={{ display: "flex", gap: 10, marginBottom: 10 }}>
              <Avatar name={selected.student?.name || "?"} size={36} role="student" />
              <div><p style={{ margin: 0, fontWeight: 700 }}>{selected.project?.title}</p><p style={{ margin: 0, fontSize: 12, color: C.slate }}>{selected.student?.name} · {selected.student?.institution}</p></div>
            </div>
            <p style={{ margin: "0 0 8px", fontSize: 13, color: C.slate }}>{selected.project?.description}</p>
            <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginBottom: 8 }}>{selected.project?.techStack?.map(t => <TechBadge key={t} tech={t} />)}</div>
            <div style={{ fontSize: 12, display: "flex", gap: 12 }}>
              {selected.project?.repoUrl && <a href={selected.project.repoUrl} target="_blank" rel="noreferrer" style={{ color: C.accent }}>📁 Repository</a>}
              {selected.project?.demoUrl && <a href={selected.project.demoUrl} target="_blank" rel="noreferrer" style={{ color: C.accent }}>🚀 Demo</a>}
            </div>
          </div>
          <div style={{ marginBottom: 16 }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}>
              <strong style={{ fontSize: 13 }}>🤖 AI Reviewer Assistant</strong>
              <Button onClick={() => handleAIAssist(selected)} variant="secondary" size="sm" disabled={aiLoading}>{aiLoading ? "Analyzing..." : "Get AI Help"}</Button>
            </div>
            {aiAssist && (
              <div style={{ background: C.blueLight, borderRadius: 8, padding: 12, fontSize: 13 }}>
                <p style={{ margin: "0 0 6px", fontWeight: 600, color: C.blueDark }}>Summary: {aiAssist.summary}</p>
                {aiAssist.suggestedScore && <p style={{ margin: "0 0 6px", color: C.navy }}>Suggested score: <strong>{aiAssist.suggestedScore}/100</strong></p>}
                {aiAssist.redFlags?.length > 0 && <div style={{ marginBottom: 6 }}><p style={{ margin: "0 0 3px", fontWeight: 600, color: C.redDark, fontSize: 12 }}>⚠ Red Flags</p>{aiAssist.redFlags.map((f, i) => <p key={i} style={{ margin: "2px 0", fontSize: 12, color: C.slate }}>• {f}</p>)}</div>}
                {aiAssist.verificationChecklist?.length > 0 && <div><p style={{ margin: "0 0 3px", fontWeight: 600, color: C.navyLight, fontSize: 12 }}>✓ Check</p>{aiAssist.verificationChecklist.map((c, i) => <p key={i} style={{ margin: "2px 0", fontSize: 12, color: C.slate }}>• {c}</p>)}</div>}
              </div>
            )}
            {!aiAssist && !aiLoading && <div style={{ background: C.muted, borderRadius: 8, padding: 12, fontSize: 13, color: C.slateLight, textAlign: "center" }}>Click "Get AI Help" for AI-assisted review guidance</div>}
          </div>
          <Input label="Reviewer Notes *" value={decision.notes} onChange={v => setDecision(d => ({ ...d, notes: v }))} as="textarea" rows={3} placeholder="Provide detailed feedback for the student..." />
          <Input label="Score (0–100)" value={decision.score} onChange={v => setDecision(d => ({ ...d, score: v }))} type="number" placeholder="e.g. 88" />
          <div style={{ display: "flex", gap: 10, justifyContent: "flex-end" }}>
            <Button onClick={() => { setSelected(null); setAiAssist(null); }} variant="ghost">Cancel</Button>
            <Button onClick={() => handleDecide("rejected")} variant="danger" disabled={deciding}>Reject</Button>
            <Button onClick={() => handleDecide("approved")} variant="success" disabled={deciding}>{deciding ? "..." : "Approve ✅"}</Button>
          </div>
        </Modal>
      )}
    </div>
  );
}
export default QueuePage;
