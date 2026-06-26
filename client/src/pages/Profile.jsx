import { useState, useEffect } from "react";
import { useAuth } from "../context/AuthContext";
import { projectsAPI, certificatesAPI } from "../api";
import { Card, Button, Input, StatusBadge, Spinner, Alert, TechBadge, Avatar, C, fmtDate } from "../components/UI";

export default function ProfilePage() {
  const { user, updateUser } = useAuth();
  const [projects, setProjects] = useState([]);
  const [certs, setCerts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isEditing, setIsEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [alert, setAlert] = useState(null);
  const [form, setForm] = useState({
    name: user?.name || "",
    bio: user?.bio || "",
    institution: user?.institution || "",
    skills: (user?.skills || []).join(", "),
    linkedin: user?.linkedin || "",
    github: user?.github || "",
  });
  const set = (k) => (v) => setForm(f => ({ ...f, [k]: v }));

  useEffect(() => {
    Promise.all([
      projectsAPI.list({ status: "verified" }),
      certificatesAPI.list({ status: "verified" }),
    ]).then(([pRes, cRes]) => {
      setProjects(pRes.data?.projects || []);
      setCerts(cRes.data || []);
    }).finally(() => setLoading(false));
  }, []);

  const handleSave = async () => {
    setSaving(true);
    try {
      await updateUser({
        ...form,
        skills: form.skills.split(",").map(s => s.trim()).filter(Boolean),
      });
      setIsEditing(false);
      setAlert({ type: "success", msg: "Profile updated!" });
      setTimeout(() => setAlert(null), 3000);
    } catch (err) {
      setAlert({ type: "error", msg: err?.message || "Update failed" });
    }
    setSaving(false);
  };

  if (loading) return <Spinner />;

  const verifiedProjects = projects.filter(p => p.status === "verified");
  const verifiedCerts = certs.filter(c => c.status === "verified");
  const profileUrl = `spvs.edu/u/${user._id}`;

  return (
    <div>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 20 }}>
        <h2 style={{ margin: 0, fontSize: 20, fontWeight: 800 }}>Public Profile</h2>
        <div style={{ display: "flex", gap: 10 }}>
          {isEditing ? (
            <>
              <Button onClick={() => { setIsEditing(false); setForm({ name: user.name, bio: user.bio || "", institution: user.institution || "", skills: (user.skills || []).join(", "), linkedin: user.linkedin || "", github: user.github || "" }); }} variant="ghost" size="sm">Cancel</Button>
              <Button onClick={handleSave} disabled={saving} size="sm">{saving ? "Saving..." : "Save Changes"}</Button>
            </>
          ) : (
            <Button onClick={() => setIsEditing(true)} variant="secondary" size="sm">✏️ Edit Profile</Button>
          )}
        </div>
      </div>

      {alert && <Alert type={alert.type}>{alert.msg}</Alert>}

      <div style={{ display: "grid", gridTemplateColumns: "280px 1fr", gap: 20 }}>
        {/* Left panel */}
        <div>
          <Card>
            <div style={{ textAlign: "center", marginBottom: 16 }}>
              <div style={{ display: "flex", justifyContent: "center", marginBottom: 10 }}>
                <Avatar name={user.name} size={72} role={user.role} />
              </div>
              {isEditing ? (
                <Input label="" value={form.name} onChange={set("name")} placeholder="Your name" />
              ) : (
                <>
                  <h3 style={{ margin: "0 0 4px", fontSize: 17, fontWeight: 700 }}>{user.name}</h3>
                  <p style={{ margin: 0, fontSize: 13, color: C.slate }}>{user.institution}</p>
                </>
              )}
            </div>

            <div style={{ borderTop: `1px solid ${C.slateXL}`, paddingTop: 12, marginBottom: 12 }}>
              {isEditing ? (
                <>
                  <Input label="Institution" value={form.institution} onChange={set("institution")} placeholder="Your university" />
                  <Input label="LinkedIn URL" value={form.linkedin} onChange={set("linkedin")} placeholder="https://linkedin.com/in/..." />
                  <Input label="GitHub URL" value={form.github} onChange={set("github")} placeholder="https://github.com/..." />
                </>
              ) : (
                <div style={{ fontSize: 13, color: C.slate }}>
                  {user.linkedin && <p style={{ margin: "5px 0" }}>💼 <a href={user.linkedin} target="_blank" rel="noreferrer" style={{ color: C.accent }}>LinkedIn</a></p>}
                  {user.github && <p style={{ margin: "5px 0" }}>👨‍💻 <a href={user.github} target="_blank" rel="noreferrer" style={{ color: C.accent }}>GitHub</a></p>}
                  <p style={{ margin: "5px 0", fontSize: 11, color: C.slateLight }}>🔗 {profileUrl}</p>
                </div>
              )}
            </div>

            <div style={{ borderTop: `1px solid ${C.slateXL}`, paddingTop: 12 }}>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
                <div style={{ background: C.greenLight, borderRadius: 8, padding: "8px", textAlign: "center" }}>
                  <p style={{ margin: 0, fontSize: 22, fontWeight: 800, color: C.greenDark }}>{verifiedProjects.length}</p>
                  <p style={{ margin: 0, fontSize: 11, color: C.greenDark }}>Verified Projects</p>
                </div>
                <div style={{ background: C.amberLight, borderRadius: 8, padding: "8px", textAlign: "center" }}>
                  <p style={{ margin: 0, fontSize: 22, fontWeight: 800, color: C.amberDark }}>{verifiedCerts.length}</p>
                  <p style={{ margin: 0, fontSize: 11, color: C.amberDark }}>Certifications</p>
                </div>
              </div>
            </div>
          </Card>
        </div>

        {/* Right panel */}
        <div style={{ display: "grid", gap: 16 }}>
          <Card>
            <h3 style={{ margin: "0 0 10px", fontSize: 15, fontWeight: 700 }}>About</h3>
            {isEditing
              ? <Input label="" value={form.bio} onChange={set("bio")} as="textarea" rows={4} placeholder="Tell recruiters about yourself..." />
              : <p style={{ margin: 0, fontSize: 14, color: C.slate, lineHeight: 1.6 }}>{user.bio || "No bio added yet."}</p>}
          </Card>

          <Card>
            <h3 style={{ margin: "0 0 10px", fontSize: 15, fontWeight: 700 }}>Skills</h3>
            {isEditing
              ? <Input label="" value={form.skills} onChange={set("skills")} placeholder="React, Node.js, Python, AWS..." />
              : (
                <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                  {(user.skills || []).length === 0
                    ? <p style={{ fontSize: 13, color: C.slateLight }}>No skills added yet.</p>
                    : (user.skills || []).map(s => <TechBadge key={s} tech={s} />)}
                </div>
              )}
          </Card>

          <Card>
            <h3 style={{ margin: "0 0 14px", fontSize: 15, fontWeight: 700 }}>
              Verified Projects ({verifiedProjects.length})
            </h3>
            {verifiedProjects.length === 0
              ? <p style={{ fontSize: 13, color: C.slateLight }}>No verified projects yet. Submit projects for verification.</p>
              : verifiedProjects.map(p => (
                <div key={p._id} style={{ padding: "12px 0", borderBottom: `1px solid ${C.muted}` }}>
                  <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 4 }}>
                    <strong style={{ fontSize: 14 }}>{p.title}</strong>
                    <StatusBadge status={p.status} />
                  </div>
                  <p style={{ margin: "0 0 8px", fontSize: 13, color: C.slate, lineHeight: 1.5 }}>
                    {p.description?.slice(0, 120)}{p.description?.length > 120 ? "..." : ""}
                  </p>
                  <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginBottom: 6 }}>
                    {(p.techStack || []).map(t => <TechBadge key={t} tech={t} />)}
                  </div>
                  <div style={{ display: "flex", gap: 12, fontSize: 12 }}>
                    {p.repoUrl && <a href={p.repoUrl} target="_blank" rel="noreferrer" style={{ color: C.accent }}>📁 Repository</a>}
                    {p.demoUrl && <a href={p.demoUrl} target="_blank" rel="noreferrer" style={{ color: C.accent }}>🚀 Demo</a>}
                    <span style={{ color: C.slateLight }}>Verified {fmtDate(p.verifiedAt)}</span>
                  </div>
                </div>
              ))}
          </Card>

          <Card>
            <h3 style={{ margin: "0 0 14px", fontSize: 15, fontWeight: 700 }}>
              Certifications ({verifiedCerts.length})
            </h3>
            {verifiedCerts.length === 0
              ? <p style={{ fontSize: 13, color: C.slateLight }}>No verified certifications yet.</p>
              : verifiedCerts.map(c => (
                <div key={c._id} style={{ display: "flex", alignItems: "center", gap: 12, padding: "8px 0", borderBottom: `1px solid ${C.muted}` }}>
                  <span style={{ fontSize: 24 }}>🏅</span>
                  <div style={{ flex: 1 }}>
                    <p style={{ margin: 0, fontSize: 13, fontWeight: 700 }}>{c.title}</p>
                    <p style={{ margin: 0, fontSize: 12, color: C.slate }}>{c.issuer} · {fmtDate(c.issueDate)}</p>
                  </div>
                  <StatusBadge status={c.status} />
                </div>
              ))}
          </Card>
        </div>
      </div>
    </div>
  );
}
