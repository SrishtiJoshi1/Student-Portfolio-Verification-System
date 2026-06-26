import { useState, useEffect } from "react";
import { usersAPI, projectsAPI } from "../api";
import { Card, Button, Input, Modal, StatusBadge, EmptyState, Spinner, TechBadge, Avatar, C, fmtDate } from "../components/UI";

export default function SearchPage() {
  const [students, setStudents] = useState([]);
  const [allProjects, setAllProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState("");
  const [techFilter, setTechFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("verified");
  const [selected, setSelected] = useState(null);
  const [profile, setProfile] = useState(null);
  const [profileLoading, setProfileLoading] = useState(false);
  const [shortlist, setShortlist] = useState([]);

  useEffect(() => {
    Promise.all([
      usersAPI.list({ role: "student" }),
      projectsAPI.list({ limit: 100 }),
    ]).then(([uRes, pRes]) => {
      setStudents(uRes.data || []);
      setAllProjects(pRes.data?.projects || []);
    }).finally(() => setLoading(false));
  }, []);

  const openProfile = async (student) => {
    setSelected(student);
    setProfileLoading(true);
    try {
      const res = await usersAPI.getProfile(student._id);
      setProfile(res.data);
    } catch { setProfile(null); }
    setProfileLoading(false);
  };

  const toggleShortlist = (id) => {
    setShortlist(sl => sl.includes(id) ? sl.filter(x => x !== id) : [...sl, id]);
  };

  const allTechs = [...new Set(allProjects.flatMap(p => p.techStack || []))].sort();

  const filtered = students.filter(s => {
    const sProjects = allProjects.filter(p => p.owner?._id === s._id || p.owner === s._id);
    const matchName = !query || s.name.toLowerCase().includes(query.toLowerCase()) || s.institution?.toLowerCase().includes(query.toLowerCase());
    const matchTech = !techFilter || sProjects.some(p => (p.techStack || []).some(t => t.toLowerCase().includes(techFilter.toLowerCase())));
    const matchStatus = !statusFilter || sProjects.some(p => p.status === statusFilter);
    return matchName && matchTech && matchStatus;
  });

  if (loading) return <Spinner />;

  return (
    <div>
      <div style={{ marginBottom: 20 }}>
        <h2 style={{ margin: "0 0 4px", fontSize: 20, fontWeight: 800 }}>Student Search</h2>
        <p style={{ margin: 0, fontSize: 13, color: C.slate }}>Find and explore verified student portfolios</p>
      </div>

      <Card style={{ marginBottom: 20 }}>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 12 }}>
          <Input label="Search name / institution" value={query} onChange={setQuery} placeholder="e.g. Arjun, IIT Delhi..." />
          <Input label="Filter by technology" value={techFilter} onChange={setTechFilter} placeholder="e.g. React, Python..." />
          <Input label="Project status" value={statusFilter} onChange={setStatusFilter} as="select"
            options={[{ value: "", label: "All statuses" }, { value: "verified", label: "Verified only" }, { value: "pending", label: "Pending" }, { value: "under_review", label: "Under Review" }]} />
        </div>
        {allTechs.length > 0 && (
          <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginTop: 8 }}>
            {allTechs.slice(0, 12).map(t => (
              <button key={t} onClick={() => setTechFilter(techFilter === t ? "" : t)}
                style={{ padding: "2px 10px", borderRadius: 12, border: `1px solid ${techFilter === t ? C.accent : C.slateXL}`, background: techFilter === t ? C.accentLight : "transparent", color: techFilter === t ? C.accentDark : C.slate, fontSize: 11, cursor: "pointer" }}>
                {t}
              </button>
            ))}
          </div>
        )}
      </Card>

      <p style={{ fontSize: 13, color: C.slate, marginBottom: 14 }}>
        {filtered.length} student{filtered.length !== 1 ? "s" : ""} found
        {shortlist.length > 0 && <span style={{ marginLeft: 12, color: C.accent, fontWeight: 600 }}>⭐ {shortlist.length} shortlisted</span>}
      </p>

      {filtered.length === 0
        ? <EmptyState icon="🔍" title="No students found" subtitle="Try adjusting your search filters" />
        : (
          <div style={{ display: "grid", gap: 16 }}>
            {filtered.map(stu => {
              const sProjects = allProjects.filter(p => p.owner?._id === stu._id || p.owner === stu._id);
              const verifiedProjects = sProjects.filter(p => p.status === "verified");
              const techStack = [...new Set(sProjects.flatMap(p => p.techStack || []))];
              const isShortlisted = shortlist.includes(stu._id);

              return (
                <Card key={stu._id}>
                  <div style={{ display: "flex", alignItems: "flex-start", gap: 16 }}>
                    <Avatar name={stu.name} size={50} role="student" />
                    <div style={{ flex: 1 }}>
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 6 }}>
                        <div>
                          <h3 style={{ margin: "0 0 2px", fontSize: 16, fontWeight: 700 }}>{stu.name}</h3>
                          <p style={{ margin: 0, fontSize: 13, color: C.slate }}>{stu.institution} · {stu.email}</p>
                        </div>
                        <div style={{ display: "flex", gap: 8 }}>
                          <Button onClick={() => toggleShortlist(stu._id)} variant={isShortlisted ? "success" : "secondary"} size="sm">
                            {isShortlisted ? "⭐ Shortlisted" : "☆ Shortlist"}
                          </Button>
                          <Button onClick={() => openProfile(stu)} variant="ghost" size="sm">View Profile</Button>
                        </div>
                      </div>

                      <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginBottom: 10 }}>
                        {techStack.slice(0, 8).map(t => <TechBadge key={t} tech={t} />)}
                      </div>

                      <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 10, marginBottom: 10 }}>
                        <div style={{ background: C.muted, borderRadius: 6, padding: "6px 10px", textAlign: "center" }}>
                          <p style={{ margin: 0, fontSize: 18, fontWeight: 700, color: C.accent }}>{sProjects.length}</p>
                          <p style={{ margin: 0, fontSize: 11, color: C.slate }}>Total Projects</p>
                        </div>
                        <div style={{ background: C.greenLight, borderRadius: 6, padding: "6px 10px", textAlign: "center" }}>
                          <p style={{ margin: 0, fontSize: 18, fontWeight: 700, color: C.greenDark }}>{verifiedProjects.length}</p>
                          <p style={{ margin: 0, fontSize: 11, color: C.greenDark }}>Verified</p>
                        </div>
                        <div style={{ background: C.accentLight, borderRadius: 6, padding: "6px 10px", textAlign: "center" }}>
                          <p style={{ margin: 0, fontSize: 18, fontWeight: 700, color: C.accentDark }}>{techStack.length}</p>
                          <p style={{ margin: 0, fontSize: 11, color: C.accentDark }}>Technologies</p>
                        </div>
                      </div>

                      {verifiedProjects.length > 0 && (
                        <div>
                          <p style={{ margin: "0 0 4px", fontSize: 12, fontWeight: 600, color: C.navy }}>Verified Projects:</p>
                          {verifiedProjects.map(p => (
                            <p key={p._id} style={{ margin: "2px 0", fontSize: 12, color: C.slate }}>
                              ✅ {p.title} — <span style={{ color: C.slateLight }}>{(p.techStack || []).slice(0, 3).join(", ")}</span>
                            </p>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                </Card>
              );
            })}
          </div>
        )}

      {selected && (
        <Modal title="Student Profile" onClose={() => { setSelected(null); setProfile(null); }} width={600}>
          {profileLoading ? <Spinner /> : profile ? (
            <>
              <div style={{ display: "flex", gap: 14, marginBottom: 20 }}>
                <Avatar name={profile.user.name} size={64} role="student" />
                <div>
                  <h3 style={{ margin: "0 0 2px", fontSize: 18, fontWeight: 700 }}>{profile.user.name}</h3>
                  <p style={{ margin: "0 0 4px", fontSize: 13, color: C.slate }}>{profile.user.institution}</p>
                  <p style={{ margin: 0, fontSize: 12, color: C.slateLight }}>{profile.user.email}</p>
                </div>
              </div>
              {profile.user.bio && (
                <div style={{ background: C.offWhite, borderRadius: 8, padding: 12, marginBottom: 16 }}>
                  <p style={{ margin: 0, fontSize: 13, color: C.slate, lineHeight: 1.6 }}>{profile.user.bio}</p>
                </div>
              )}
              {profile.user.skills?.length > 0 && (
                <div style={{ marginBottom: 16 }}>
                  <p style={{ margin: "0 0 8px", fontSize: 13, fontWeight: 700 }}>Skills</p>
                  <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                    {profile.user.skills.map(s => <TechBadge key={s} tech={s} />)}
                  </div>
                </div>
              )}
              {profile.projects?.length > 0 && (
                <div style={{ marginBottom: 16 }}>
                  <p style={{ margin: "0 0 10px", fontSize: 13, fontWeight: 700 }}>✅ Verified Projects ({profile.projects.length})</p>
                  {profile.projects.map(p => (
                    <div key={p._id} style={{ padding: "8px 0", borderBottom: `1px solid ${C.muted}` }}>
                      <p style={{ margin: "0 0 4px", fontSize: 14, fontWeight: 600 }}>{p.title}</p>
                      <p style={{ margin: "0 0 6px", fontSize: 12, color: C.slate }}>{p.description?.slice(0, 100)}...</p>
                      <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                        {(p.techStack || []).map(t => <TechBadge key={t} tech={t} />)}
                      </div>
                    </div>
                  ))}
                </div>
              )}
              {profile.certificates?.length > 0 && (
                <div>
                  <p style={{ margin: "0 0 10px", fontSize: 13, fontWeight: 700 }}>🏅 Certifications ({profile.certificates.length})</p>
                  {profile.certificates.map(c => (
                    <div key={c._id} style={{ display: "flex", justifyContent: "space-between", padding: "6px 0", borderBottom: `1px solid ${C.muted}`, fontSize: 13 }}>
                      <span style={{ fontWeight: 600 }}>{c.title}</span>
                      <span style={{ color: C.slate }}>{c.issuer}</span>
                    </div>
                  ))}
                </div>
              )}
              <div style={{ display: "flex", gap: 10, marginTop: 16 }}>
                {profile.user.linkedin && <a href={profile.user.linkedin} target="_blank" rel="noreferrer"><Button variant="secondary" size="sm">💼 LinkedIn</Button></a>}
                {profile.user.github && <a href={profile.user.github} target="_blank" rel="noreferrer"><Button variant="secondary" size="sm">👨‍💻 GitHub</Button></a>}
              </div>
            </>
          ) : <p style={{ color: C.slateLight }}>Could not load profile.</p>}
        </Modal>
      )}
    </div>
  );
}
