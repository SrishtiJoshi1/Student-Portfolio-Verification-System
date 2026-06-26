import { useState, useEffect } from "react";
import { projectsAPI, aiAPI } from "../api";
import { Card, Button, Input, Modal, StatusBadge, EmptyState, Spinner, Alert, TechBadge, C, fmtDate } from "../components/UI";

export default function ProjectsPage() {
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editProject, setEditProject] = useState(null);
  const [selectedProject, setSelectedProject] = useState(null);
  const [filter, setFilter] = useState("all");
  const [aiLoading, setAiLoading] = useState(false);
  const [aiResult, setAiResult] = useState(null);
  const [aiImproveLoading, setAiImproveLoading] = useState(false);
  const [form, setForm] = useState({ title: "", description: "", techStack: "", repoUrl: "", demoUrl: "" });
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [alert, setAlert] = useState(null);
  const set = (k) => (v) => setForm(f => ({ ...f, [k]: v }));

  const load = () => {
    setLoading(true);
    projectsAPI.list().then(r => setProjects(r.data?.projects || [])).finally(() => setLoading(false));
  };
  useEffect(load, []);

  const openCreate = () => { setForm({ title: "", description: "", techStack: "", repoUrl: "", demoUrl: "" }); setEditProject(null); setAiResult(null); setShowModal(true); };
  const openEdit = (p) => { setForm({ title: p.title, description: p.description, techStack: p.techStack.join(", "), repoUrl: p.repoUrl, demoUrl: p.demoUrl }); setEditProject(p); setAiResult(null); setShowModal(true); };

  const validate = () => {
    const e = {};
    if (!form.title.trim()) e.title = "Title is required";
    if (!form.description.trim()) e.description = "Description is required";
    if (!form.techStack.trim()) e.techStack = "Tech stack is required";
    setErrors(e); return Object.keys(e).length === 0;
  };

  const handleAICheck = async () => {
    if (!validate()) return;
    setAiLoading(true); setAiResult(null);
    try {
      const res = await aiAPI.analyzeProject({ title: form.title, description: form.description, techStack: form.techStack.split(",").map(s => s.trim()), repoUrl: form.repoUrl, demoUrl: form.demoUrl });
      setAiResult(res.data);
    } catch { setAiResult({ completenessScore: 65, strengths: ["Submission received"], gaps: ["AI unavailable"], recommendation: "Proceed manually.", readyForReview: true, fallback: true }); }
    setAiLoading(false);
  };

  const handleImprove = async () => {
    if (!form.description.trim()) return;
    setAiImproveLoading(true);
    try {
      const res = await aiAPI.improveDescription({ title: form.title, description: form.description, techStack: form.techStack.split(",").map(s => s.trim()) });
      setForm(f => ({ ...f, description: res.data?.improved || f.description }));
    } catch {}
    setAiImproveLoading(false);
  };

  const handleSave = async () => {
    if (!validate()) return;
    setSaving(true);
    try {
      const data = { title: form.title, description: form.description, techStack: form.techStack.split(",").map(s => s.trim()).filter(Boolean), repoUrl: form.repoUrl, demoUrl: form.demoUrl };
      if (editProject) await projectsAPI.update(editProject._id, data);
      else await projectsAPI.create(data);
      setShowModal(false); load();
      setAlert({ type: "success", msg: editProject ? "Project updated!" : "Project created!" });
      setTimeout(() => setAlert(null), 3000);
    } catch (err) { setErrors({ submit: err?.message || "Save failed" }); }
    setSaving(false);
  };

  const handleSubmit = async (project) => {
    try {
      await projectsAPI.submit(project._id);
      load();
      setAlert({ type: "success", msg: "Project submitted for verification!" });
      setTimeout(() => setAlert(null), 3000);
    } catch (err) { setAlert({ type: "error", msg: err?.message || "Submit failed" }); }
  };

  const handleDelete = async (project) => {
    if (!confirm(`Delete "${project.title}"?`)) return;
    try { await projectsAPI.delete(project._id); load(); } catch (err) { setAlert({ type: "error", msg: err?.message || "Delete failed" }); }
  };

  const filtered = projects.filter(p => filter === "all" || p.status === filter);

  if (loading) return <Spinner />;

  return (
    <div>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 20 }}>
        <div><h2 style={{ margin: "0 0 4px", fontSize: 20, fontWeight: 800 }}>My Projects</h2><p style={{ margin: 0, fontSize: 13, color: C.slate }}>{projects.length} project{projects.length !== 1 ? "s" : ""}</p></div>
        <Button onClick={openCreate}>+ Add Project</Button>
      </div>
      {alert && <Alert type={alert.type}>{alert.msg}</Alert>}
      <div style={{ display: "flex", gap: 8, marginBottom: 20, flexWrap: "wrap" }}>
        {["all", "draft", "pending", "under_review", "verified", "rejected"].map(f => (
          <button key={f} onClick={() => setFilter(f)} style={{ padding: "5px 14px", borderRadius: 20, border: `1px solid ${filter === f ? C.accent : C.slateXL}`, background: filter === f ? C.accentLight : "transparent", color: filter === f ? C.accentDark : C.slate, fontSize: 13, fontWeight: filter === f ? 600 : 400, cursor: "pointer" }}>{f.replace("_", " ")}</button>
        ))}
      </div>
      {filtered.length === 0 ? <EmptyState icon="💻" title="No projects" subtitle="Add your first project to get started" action={<Button onClick={openCreate}>Add Project</Button>} /> :
        <div style={{ display: "grid", gap: 16 }}>
          {filtered.map(p => {
            const vr = p.verification;
            return (
              <Card key={p._id}>
                <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: 16 }}>
                  <div style={{ flex: 1 }}>
                    <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 6 }}>
                      <h3 style={{ margin: 0, fontSize: 16, fontWeight: 700 }}>{p.title}</h3>
                      <StatusBadge status={p.status} />
                    </div>
                    <p style={{ margin: "0 0 10px", fontSize: 13, color: C.slate, lineHeight: 1.5 }}>{p.description}</p>
                    <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginBottom: 10 }}>{p.techStack?.map(t => <TechBadge key={t} tech={t} />)}</div>
                    <div style={{ display: "flex", gap: 16, fontSize: 12, color: C.slateLight }}>
                      {p.repoUrl && <a href={p.repoUrl} target="_blank" rel="noreferrer" style={{ color: C.accent }}>📁 Repository</a>}
                      {p.demoUrl && <a href={p.demoUrl} target="_blank" rel="noreferrer" style={{ color: C.accent }}>🚀 Demo</a>}
                      {p.submittedAt && <span>Submitted {fmtDate(p.submittedAt)}</span>}
                      {p.verifiedAt && <span style={{ color: C.green }}>✅ Verified {fmtDate(p.verifiedAt)}</span>}
                    </div>
                    {vr?.score && <div style={{ marginTop: 8 }}><span style={{ fontSize: 12, fontWeight: 600, color: C.green }}>Score: {vr.score}/100</span></div>}
                    {vr?.notes && <div style={{ marginTop: 8, padding: "8px 12px", background: C.greenLight, borderRadius: 6, fontSize: 12, color: C.greenDark }}><strong>Reviewer Notes:</strong> {vr.notes}</div>}
                    {p.aiAnalysis && <div style={{ marginTop: 8, padding: "8px 12px", background: C.blueLight, borderRadius: 6, fontSize: 12, color: C.blueDark }}><strong>🤖 AI Score:</strong> {p.aiAnalysis.completenessScore}% — {p.aiAnalysis.recommendation}</div>}
                  </div>
                  <div style={{ display: "flex", gap: 8, flexShrink: 0, flexDirection: "column", alignItems: "flex-end" }}>
                    {["draft", "rejected"].includes(p.status) && <Button onClick={() => openEdit(p)} variant="ghost" size="sm">Edit</Button>}
                    {["draft", "rejected"].includes(p.status) && <Button onClick={() => handleSubmit(p)} size="sm">Submit</Button>}
                    {p.status === "draft" && <Button onClick={() => handleDelete(p)} variant="danger" size="sm">Delete</Button>}
                    <Button onClick={() => setSelectedProject(p)} variant="ghost" size="sm">Details</Button>
                  </div>
                </div>
              </Card>
            );
          })}
        </div>}

      {showModal && (
        <Modal title={editProject ? "Edit Project" : "Add New Project"} onClose={() => setShowModal(false)} width={620}>
          {errors.submit && <Alert type="error">{errors.submit}</Alert>}
          <Input label="Project Title" value={form.title} onChange={set("title")} placeholder="e.g. AI-Powered Resume Analyzer" required error={errors.title} />
          <div style={{ position: "relative" }}>
            <Input label="Description" value={form.description} onChange={set("description")} as="textarea" rows={3} placeholder="Describe the project, problem solved, and your role" required error={errors.description} />
            <button onClick={handleImprove} disabled={aiImproveLoading} style={{ position: "absolute", top: 28, right: 8, background: C.accentLight, border: "none", borderRadius: 6, padding: "3px 10px", fontSize: 11, color: C.accentDark, fontWeight: 600, cursor: "pointer" }}>{aiImproveLoading ? "..." : "🤖 Improve"}</button>
          </div>
          <Input label="Tech Stack (comma-separated)" value={form.techStack} onChange={set("techStack")} placeholder="React, Node.js, PostgreSQL, Redis" required error={errors.techStack} />
          <Input label="Repository URL" value={form.repoUrl} onChange={set("repoUrl")} placeholder="https://github.com/you/project" type="url" />
          <Input label="Live Demo URL" value={form.demoUrl} onChange={set("demoUrl")} placeholder="https://your-project.vercel.app" type="url" />
          {aiLoading && <Alert type="info">🤖 AI is analyzing your submission...</Alert>}
          {aiResult && (
            <div style={{ background: C.offWhite, border: `1px solid ${C.slateXL}`, borderRadius: 8, padding: 14, marginBottom: 16 }}>
              <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 10 }}>
                <strong style={{ fontSize: 14 }}>🤖 AI Completeness Analysis</strong>
                <span style={{ fontSize: 20, fontWeight: 700, color: aiResult.completenessScore >= 80 ? C.green : C.amber }}>{aiResult.completenessScore}%</span>
              </div>
              {aiResult.strengths?.length > 0 && <div style={{ marginBottom: 8 }}><p style={{ fontSize: 12, fontWeight: 600, color: C.greenDark, margin: "0 0 3px" }}>✓ Strengths</p>{aiResult.strengths.map((s, i) => <p key={i} style={{ margin: "2px 0", fontSize: 12, color: C.slate }}>• {s}</p>)}</div>}
              {aiResult.gaps?.length > 0 && <div style={{ marginBottom: 8 }}><p style={{ fontSize: 12, fontWeight: 600, color: C.amberDark, margin: "0 0 3px" }}>⚠ Gaps</p>{aiResult.gaps.map((g, i) => <p key={i} style={{ margin: "2px 0", fontSize: 12, color: C.slate }}>• {g}</p>)}</div>}
              <p style={{ margin: 0, fontSize: 12, color: C.navyLight, fontStyle: "italic" }}>{aiResult.recommendation}</p>
              {aiResult.fallback && <p style={{ margin: "6px 0 0", fontSize: 11, color: C.slateLight }}>⚠ Using fallback — AI service may be unavailable.</p>}
            </div>
          )}
          <div style={{ display: "flex", gap: 10, justifyContent: "flex-end" }}>
            <Button onClick={() => setShowModal(false)} variant="ghost">Cancel</Button>
            <Button onClick={handleAICheck} variant="secondary" disabled={aiLoading}>🤖 AI Check</Button>
            <Button onClick={handleSave} disabled={saving}>{saving ? "Saving..." : "Save Project"}</Button>
          </div>
        </Modal>
      )}

      {selectedProject && (
        <Modal title="Project Details" onClose={() => setSelectedProject(null)} width={560}>
          <div style={{ marginBottom: 14 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 8 }}><h3 style={{ margin: 0, fontSize: 17, fontWeight: 700 }}>{selectedProject.title}</h3><StatusBadge status={selectedProject.status} /></div>
            <p style={{ color: C.slate, fontSize: 14, lineHeight: 1.6 }}>{selectedProject.description}</p>
          </div>
          <div style={{ marginBottom: 12 }}><strong style={{ fontSize: 13 }}>Tech Stack:</strong><div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginTop: 6 }}>{selectedProject.techStack?.map(t => <TechBadge key={t} tech={t} />)}</div></div>
          {selectedProject.repoUrl && <p style={{ fontSize: 13 }}><strong>Repo:</strong> <a href={selectedProject.repoUrl} target="_blank" rel="noreferrer" style={{ color: C.accent }}>{selectedProject.repoUrl}</a></p>}
          {selectedProject.demoUrl && <p style={{ fontSize: 13 }}><strong>Demo:</strong> <a href={selectedProject.demoUrl} target="_blank" rel="noreferrer" style={{ color: C.accent }}>{selectedProject.demoUrl}</a></p>}
          <p style={{ fontSize: 13 }}><strong>Created:</strong> {fmtDate(selectedProject.createdAt)}</p>
          {selectedProject.submittedAt && <p style={{ fontSize: 13 }}><strong>Submitted:</strong> {fmtDate(selectedProject.submittedAt)}</p>}
          {selectedProject.verifiedAt && <p style={{ fontSize: 13, color: C.green }}><strong>✅ Verified:</strong> {fmtDate(selectedProject.verifiedAt)}</p>}
          {selectedProject.verification?.aiSummary && <div style={{ background: C.blueLight, borderRadius: 8, padding: 12, marginTop: 8 }}><p style={{ fontSize: 12, fontWeight: 600, color: C.blueDark, margin: "0 0 4px" }}>🤖 AI Summary</p><p style={{ fontSize: 13, margin: 0 }}>{selectedProject.verification.aiSummary}</p></div>}
          {selectedProject.verification?.notes && <div style={{ background: C.greenLight, borderRadius: 8, padding: 12, marginTop: 8 }}><p style={{ fontSize: 12, fontWeight: 600, color: C.greenDark, margin: "0 0 4px" }}>Reviewer Notes</p><p style={{ fontSize: 13, margin: 0 }}>{selectedProject.verification.notes}</p></div>}
        </Modal>
      )}
    </div>
  );
}
