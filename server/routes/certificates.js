// certificates.js
const router = require("express").Router();
const Certificate = require("../models/Certificate");
const { AuditEvent, Notification } = require("../models/index");
const { protect, authorize, respond, respondError } = require("../middleware/auth");

router.get("/", protect, async (req, res) => {
  try {
    const query = req.user.role === "student" ? { owner: req.user._id } : {};
    if (req.query.status) query.status = req.query.status;
    const certs = await Certificate.find(query).populate("owner", "name email").sort({ createdAt: -1 });
    respond(res, certs);
  } catch (err) { respondError(res, err.message, 500); }
});

router.post("/", protect, authorize("student"), async (req, res) => {
  try {
    const { title, issuer, issueDate, expiryDate, credentialId, verifyUrl } = req.body;
    if (!title || !issuer || !issueDate || !credentialId) return respondError(res, "Required fields missing", 400, "VALIDATION_ERROR");
    const cert = await Certificate.create({ owner: req.user._id, title, issuer, issueDate, expiryDate: expiryDate || null, credentialId, verifyUrl: verifyUrl || "" });
    await AuditEvent.create({ actor: req.user._id, action: "certificate_submitted", targetType: "Certificate", targetId: cert._id, details: `Certificate '${title}' submitted` });
    respond(res, cert, 201);
  } catch (err) { respondError(res, err.message, 500); }
});

router.patch("/:id/verify", protect, authorize("faculty_verifier", "portfolio_admin"), async (req, res) => {
  try {
    const { decision, notes } = req.body;
    const cert = await Certificate.findByIdAndUpdate(req.params.id, { status: decision === "approve" ? "verified" : "rejected", reviewedBy: req.user._id, reviewedAt: new Date(), notes: notes || "" }, { new: true }).populate("owner", "name");
    await Notification.create({ user: cert.owner._id, type: "certificate_verified", message: `Your certificate '${cert.title}' has been ${cert.status}`, link: "/certificates" });
    respond(res, cert);
  } catch (err) { respondError(res, err.message, 500); }
});

router.delete("/:id", protect, authorize("student"), async (req, res) => {
  try {
    const cert = await Certificate.findById(req.params.id);
    if (!cert) return respondError(res, "Not found", 404);
    if (cert.owner.toString() !== req.user._id.toString()) return respondError(res, "Forbidden", 403);
    await cert.deleteOne();
    respond(res, { message: "Deleted" });
  } catch (err) { respondError(res, err.message, 500); }
});

module.exports = router;
