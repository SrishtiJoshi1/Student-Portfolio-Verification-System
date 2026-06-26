import { useState, useEffect } from "react";
import { useAuth } from "../context/AuthContext";
import { certificatesAPI } from "../api";
import { Card, Button, Input, Modal, StatusBadge, EmptyState, Spinner, Alert, C, fmtDate } from "../components/UI";

export default function CertificatesPage() {
  const { user } = useAuth();
  const [certs, setCerts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [decideModal, setDecideModal] = useState(null);
  const [form, setForm] = useState({ title: "", issuer: "", issueDate: "", expiryDate: "", credentialId: "", verifyUrl: "" });
  const [decideForm, setDecideForm] = useState({ decision: "approve", notes: "" });
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [alert, setAlert] = useState(null);
  const set = (k) => (v) => setForm(f => ({ ...f, [k]: v }));

  const load = () => {
    setLoading(true);
    certificatesAPI.list().then(r => setCerts(r.data || [])).finally(() => setLoading(false));
  };
  useEffect(load, []);

  const validate = () => {
    const e = {};
    if (!form.title.trim()) e.title = "Title required";
    if (!form.issuer.trim()) e.issuer = "Issuer required";
    if (!form.issueDate) e.issueDate = "Issue date required";
    if (!form.credentialId.trim()) e.credentialId = "Credential ID required";
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleSave = async () => {
    if (!validate()) return;
    setSaving(true);
    try {
      await certificatesAPI.create({ ...form, expiryDate: form.expiryDate || undefined });
      setShowModal(false);
      setForm({ title: "", issuer: "", issueDate: "", expiryDate: "", credentialId: "", verifyUrl: "" });
      load();
      setAlert({ type: "success", msg: "Certificate submitted for verification!" });
      setTimeout(() => setAlert(null), 3000);
    } catch (err) {
      setErrors({ submit: err?.message || "Save failed" });
    }
    setSaving(false);
  };

  const handleDecide = async () => {
    setSaving(true);
    try {
      await certificatesAPI.verify(decideModal._id, decideForm);
      setDecideModal(null);
      load();
      setAlert({ type: "success", msg: "Decision saved!" });
      setTimeout(() => setAlert(null), 3000);
    } catch (err) {
      setAlert({ type: "error", msg: err?.message || "Decision failed" });
    }
    setSaving(false);
  };

  const handleDelete = async (cert) => {
    if (!confirm(`Delete "${cert.title}"?`)) return;
    try { await certificatesAPI.delete(cert._id); load(); }
    catch (err) { setAlert({ type: "error", msg: err?.message }); }
  };

  if (loading) return <Spinner />;

  const canVerify = ["faculty_verifier", "portfolio_admin"].includes(user.role);
  const myCerts = user.role === "student" ? certs : certs;

  return (
    <div>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 20 }}>
        <div>
          <h2 style={{ margin: "0 0 4px", fontSize: 20, fontWeight: 800 }}>Certificates</h2>
          <p style={{ margin: 0, fontSize: 13, color: C.slate }}>
            {user.role === "student"
              ? `${myCerts.filter(c => c.status === "verified").length} verified of ${myCerts.length} total`
              : `${myCerts.length} total certificates`}
          </p>
        </div>
        {user.role === "student" && <Button onClick={() => setShowModal(true)}>+ Add Certificate</Button>}
      </div>

      {alert && <Alert type={alert.type}>{alert.msg}</Alert>}

      {myCerts.length === 0
        ? <EmptyState icon="🏅" title="No certificates" subtitle={user.role === "student" ? "Add your professional certifications" : "No certificates to review"} action={user.role === "student" ? <Button onClick={() => setShowModal(true)}>Add Certificate</Button> : null} />
        : (
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(300px, 1fr))", gap: 16 }}>
            {myCerts.map(c => (
              <Card key={c._id}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 10 }}>
                  <span style={{ fontSize: 36 }}>🏅</span>
                  <StatusBadge status={c.status} />
                </div>
                <h3 style={{ margin: "0 0 4px", fontSize: 14, fontWeight: 700, color: C.navy }}>{c.title}</h3>
                <p style={{ margin: "0 0 10px", fontSize: 13, color: C.slate }}>{c.issuer}</p>
                {canVerify && c.owner && (
                  <p style={{ margin: "0 0 8px", fontSize: 12, color: C.slate, fontWeight: 600 }}>
                    Student: {c.owner.name || c.owner.email}
                  </p>
                )}
                <div style={{ fontSize: 12, color: C.slateLight }}>
                  <p style={{ margin: "2px 0" }}>📅 Issued: {fmtDate(c.issueDate)}</p>
                  {c.expiryDate && <p style={{ margin: "2px 0" }}>⏱ Expires: {fmtDate(c.expiryDate)}</p>}
                  <p style={{ margin: "2px 0" }}>🆔 {c.credentialId}</p>
                </div>
                {c.verifyUrl && (
                  <a href={c.verifyUrl} target="_blank" rel="noreferrer" style={{ display: "block", marginTop: 8, fontSize: 12, color: C.accent }}>
                    🔗 Verify Online
                  </a>
                )}
                {c.notes && (
                  <div style={{ marginTop: 8, padding: "6px 10px", background: C.muted, borderRadius: 6, fontSize: 12 }}>
                    <strong>Notes:</strong> {c.notes}
                  </div>
                )}
                <div style={{ display: "flex", gap: 8, marginTop: 12 }}>
                  {canVerify && c.status === "pending" && (
                    <Button onClick={() => { setDecideModal(c); setDecideForm({ decision: "approve", notes: "" }); }} size="sm">Review</Button>
                  )}
                  {user.role === "student" && c.status !== "verified" && (
                    <Button onClick={() => handleDelete(c)} variant="danger" size="sm">Delete</Button>
                  )}
                </div>
              </Card>
            ))}
          </div>
        )}

      {showModal && (
        <Modal title="Add Certificate" onClose={() => setShowModal(false)}>
          {errors.submit && <Alert type="error">{errors.submit}</Alert>}
          <Input label="Certificate Name" value={form.title} onChange={set("title")} placeholder="e.g. AWS Certified Solutions Architect" required error={errors.title} />
          <Input label="Issuing Organization" value={form.issuer} onChange={set("issuer")} placeholder="e.g. Amazon Web Services" required error={errors.issuer} />
          <Input label="Credential ID" value={form.credentialId} onChange={set("credentialId")} placeholder="e.g. AWS-SAA-C03-12345" required error={errors.credentialId} />
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
            <Input label="Issue Date" value={form.issueDate} onChange={set("issueDate")} type="date" required error={errors.issueDate} />
            <Input label="Expiry Date (optional)" value={form.expiryDate} onChange={set("expiryDate")} type="date" />
          </div>
          <Input label="Verification URL" value={form.verifyUrl} onChange={set("verifyUrl")} placeholder="https://issuer.com/verify" type="url" />
          <Alert type="warning">
            📎 In production, you would upload your certificate PDF here for verification.
          </Alert>
          <div style={{ display: "flex", gap: 10, justifyContent: "flex-end" }}>
            <Button onClick={() => setShowModal(false)} variant="ghost">Cancel</Button>
            <Button onClick={handleSave} disabled={saving}>{saving ? "Submitting..." : "Submit Certificate"}</Button>
          </div>
        </Modal>
      )}

      {decideModal && (
        <Modal title="Verify Certificate" onClose={() => setDecideModal(null)}>
          <div style={{ background: C.offWhite, borderRadius: 8, padding: 14, marginBottom: 16 }}>
            <h3 style={{ margin: "0 0 4px", fontSize: 15, fontWeight: 700 }}>{decideModal.title}</h3>
            <p style={{ margin: "0 0 8px", fontSize: 13, color: C.slate }}>{decideModal.issuer}</p>
            <p style={{ fontSize: 12, color: C.slateLight }}>Credential ID: {decideModal.credentialId}</p>
            {decideModal.verifyUrl && <a href={decideModal.verifyUrl} target="_blank" rel="noreferrer" style={{ fontSize: 12, color: C.accent }}>🔗 Verify Online</a>}
          </div>
          <Input label="Decision" value={decideForm.decision} onChange={v => setDecideForm(d => ({ ...d, decision: v }))} as="select"
            options={[{ value: "approve", label: "✅ Approve" }, { value: "reject", label: "❌ Reject" }]} />
          <Input label="Notes" value={decideForm.notes} onChange={v => setDecideForm(d => ({ ...d, notes: v }))} as="textarea" rows={3} placeholder="Optional notes for the student..." />
          <div style={{ display: "flex", gap: 10, justifyContent: "flex-end" }}>
            <Button onClick={() => setDecideModal(null)} variant="ghost">Cancel</Button>
            <Button onClick={handleDecide} variant={decideForm.decision === "approve" ? "success" : "danger"} disabled={saving}>
              {saving ? "Saving..." : decideForm.decision === "approve" ? "Approve" : "Reject"}
            </Button>
          </div>
        </Modal>
      )}
    </div>
  );
}
