import { useState, useEffect } from "react";
import { useAuth } from "../context/AuthContext";
import { usersAPI } from "../api";
import { Button, Input, Modal, StatusBadge, EmptyState, Spinner, Alert, Avatar, C, fmtDate } from "../components/UI";

export default function UsersPage() {
  const { user: currentUser } = useAuth();
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState("");
  const [form, setForm] = useState({ name: "", email: "", password: "", role: "student", institution: "" });
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [alert, setAlert] = useState(null);
  const set = (k) => (v) => setForm(f => ({ ...f, [k]: v }));

  const load = () => {
    setLoading(true);
    usersAPI.list({ search, role: roleFilter }).then(r => setUsers(r.data || [])).finally(() => setLoading(false));
  };
  useEffect(load, [search, roleFilter]);

  const validate = () => {
    const e = {};
    if (!form.name.trim()) e.name = "Name required";
    if (!form.email.trim() || !form.email.includes("@")) e.email = "Valid email required";
    if (!form.password || form.password.length < 6) e.password = "Min 6 characters";
    if (!form.institution.trim()) e.institution = "Institution required";
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleCreate = async () => {
    if (!validate()) return;
    setSaving(true);
    try {
      await usersAPI.create(form);
      setShowModal(false);
      setForm({ name: "", email: "", password: "", role: "student", institution: "" });
      load();
      setAlert({ type: "success", msg: "User created successfully!" });
      setTimeout(() => setAlert(null), 3000);
    } catch (err) {
      setErrors({ submit: err?.message || "Create failed" });
    }
    setSaving(false);
  };

  const handleToggleStatus = async (u) => {
    const newStatus = u.status === "active" ? "suspended" : "active";
    if (!confirm(`${newStatus === "suspended" ? "Suspend" : "Activate"} ${u.name}?`)) return;
    try {
      await usersAPI.setStatus(u._id, newStatus);
      load();
      setAlert({ type: "success", msg: `User ${newStatus === "suspended" ? "suspended" : "activated"}` });
      setTimeout(() => setAlert(null), 2000);
    } catch (err) {
      setAlert({ type: "error", msg: err?.message || "Update failed" });
    }
  };

  const roleColors = {
    student: { bg: C.accentLight, color: C.accentDark },
    faculty_verifier: { bg: C.greenLight, color: C.greenDark },
    recruiter: { bg: C.purpleLight, color: C.purple },
    portfolio_admin: { bg: C.amberLight, color: C.amberDark },
  };

  if (loading) return <Spinner />;

  return (
    <div>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 20 }}>
        <div>
          <h2 style={{ margin: "0 0 4px", fontSize: 20, fontWeight: 800 }}>User Management</h2>
          <p style={{ margin: 0, fontSize: 13, color: C.slate }}>{users.length} users</p>
        </div>
        <Button onClick={() => setShowModal(true)}>+ Add User</Button>
      </div>

      {alert && <Alert type={alert.type}>{alert.msg}</Alert>}

      <div style={{ display: "flex", gap: 12, marginBottom: 16, flexWrap: "wrap" }}>
        <div style={{ flex: 1, minWidth: 200 }}>
          <Input label="" value={search} onChange={setSearch} placeholder="Search by name or email..." />
        </div>
        <div style={{ minWidth: 180 }}>
          <Input label="" value={roleFilter} onChange={setRoleFilter} as="select"
            options={[
              { value: "", label: "All Roles" },
              { value: "student", label: "Students" },
              { value: "faculty_verifier", label: "Faculty Verifiers" },
              { value: "recruiter", label: "Recruiters" },
              { value: "portfolio_admin", label: "Admins" },
            ]} />
        </div>
      </div>

      {users.length === 0
        ? <EmptyState icon="👥" title="No users found" subtitle="Try adjusting your filters" action={<Button onClick={() => setShowModal(true)}>Add User</Button>} />
        : (
          <div style={{ background: C.white, border: `1px solid ${C.slateXL}`, borderRadius: 12, overflow: "hidden" }}>
            <table style={{ width: "100%", borderCollapse: "collapse" }}>
              <thead>
                <tr style={{ background: C.muted }}>
                  {["User", "Role", "Institution", "Status", "Joined", "Actions"].map(h => (
                    <th key={h} style={{ padding: "10px 16px", textAlign: "left", fontSize: 12, fontWeight: 700, color: C.slate, textTransform: "uppercase", letterSpacing: 0.5 }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {users.map(u => {
                  const rc = roleColors[u.role] || { bg: C.muted, color: C.slate };
                  return (
                    <tr key={u._id} style={{ borderTop: `1px solid ${C.slateXL}` }}>
                      <td style={{ padding: "12px 16px" }}>
                        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                          <Avatar name={u.name} size={34} role={u.role} />
                          <div>
                            <p style={{ margin: 0, fontSize: 14, fontWeight: 600, color: C.navy }}>{u.name}</p>
                            <p style={{ margin: 0, fontSize: 12, color: C.slate }}>{u.email}</p>
                          </div>
                        </div>
                      </td>
                      <td style={{ padding: "12px 16px" }}>
                        <span style={{ background: rc.bg, color: rc.color, padding: "2px 10px", borderRadius: 12, fontSize: 12, fontWeight: 600, textTransform: "capitalize" }}>
                          {u.role?.replace(/_/g, " ")}
                        </span>
                      </td>
                      <td style={{ padding: "12px 16px", fontSize: 13, color: C.slate }}>{u.institution || "—"}</td>
                      <td style={{ padding: "12px 16px" }}><StatusBadge status={u.status} /></td>
                      <td style={{ padding: "12px 16px", fontSize: 13, color: C.slateLight }}>{fmtDate(u.createdAt)}</td>
                      <td style={{ padding: "12px 16px" }}>
                        {u._id !== currentUser._id && (
                          <Button
                            onClick={() => handleToggleStatus(u)}
                            variant={u.status === "active" ? "ghost" : "success"}
                            size="sm"
                          >
                            {u.status === "active" ? "Suspend" : "Activate"}
                          </Button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

      {showModal && (
        <Modal title="Add New User" onClose={() => { setShowModal(false); setErrors({}); }}>
          {errors.submit && <Alert type="error">{errors.submit}</Alert>}
          <Input label="Full Name" value={form.name} onChange={set("name")} required error={errors.name} placeholder="Jane Doe" />
          <Input label="Email Address" value={form.email} onChange={set("email")} type="email" required error={errors.email} placeholder="jane@institution.edu" />
          <Input label="Password" value={form.password} onChange={set("password")} type="password" required error={errors.password} placeholder="Min 6 characters" />
          <Input label="Role" value={form.role} onChange={set("role")} as="select"
            options={[
              { value: "student", label: "Student" },
              { value: "faculty_verifier", label: "Faculty Verifier" },
              { value: "recruiter", label: "Recruiter" },
              { value: "portfolio_admin", label: "Portfolio Admin" },
            ]} />
          <Input label="Institution" value={form.institution} onChange={set("institution")} required error={errors.institution} placeholder="University / Organization" />
          <div style={{ display: "flex", gap: 10, justifyContent: "flex-end" }}>
            <Button onClick={() => setShowModal(false)} variant="ghost">Cancel</Button>
            <Button onClick={handleCreate} disabled={saving}>{saving ? "Creating..." : "Create User"}</Button>
          </div>
        </Modal>
      )}
    </div>
  );
}
