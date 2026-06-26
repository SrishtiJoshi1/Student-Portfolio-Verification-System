const router = require("express").Router();
const Verification = require("../models/Verification");
const Project = require("../models/Project");
const { Notification, AuditEvent } = require("../models/index");
const { protect, authorize, respond, respondError } = require("../middleware/auth");

// GET /api/verifications — queue for faculty/admin
router.get("/", protect, authorize("faculty_verifier", "portfolio_admin"), async (req, res) => {
  try {
    const { status = "pending", page = 1, limit = 20 } = req.query;
    const query = status !== "all" ? { status } : {};
    const skip = (page - 1) * limit;
    const [verifications, total] = await Promise.all([
      Verification.find(query)
        .populate("project", "title description techStack repoUrl demoUrl")
        .populate("student", "name email institution")
        .populate("reviewer", "name email")
        .sort({ requestedAt: -1 }).skip(skip).limit(Number(limit)),
      Verification.countDocuments(query)
    ]);
    respond(res, { verifications, total, page: Number(page) });
  } catch (err) { respondError(res, err.message, 500); }
});

// GET /api/verifications/:id
router.get("/:id", protect, async (req, res) => {
  try {
    const vr = await Verification.findById(req.params.id)
      .populate("project").populate("student", "name email institution").populate("reviewer", "name email");
    if (!vr) return respondError(res, "Not found", 404);
    respond(res, vr);
  } catch (err) { respondError(res, err.message, 500); }
});

// PATCH /api/verifications/:id/decide
router.patch("/:id/decide", protect, authorize("faculty_verifier", "portfolio_admin"), async (req, res) => {
  try {
    const { decision, notes, score } = req.body;
    if (!["approved", "rejected"].includes(decision)) return respondError(res, "Decision must be approved or rejected", 400, "VALIDATION_ERROR");
    if (!notes?.trim()) return respondError(res, "Reviewer notes are required", 400, "VALIDATION_ERROR");

    const vr = await Verification.findById(req.params.id).populate("project student");
    if (!vr) return respondError(res, "Not found", 404);
    if (vr.status !== "pending" && vr.status !== "under_review") return respondError(res, "Already decided", 400);

    vr.status = decision;
    vr.reviewer = req.user._id;
    vr.notes = notes;
    vr.score = score ? Number(score) : null;
    vr.reviewedAt = new Date();
    await vr.save();

    const project = await Project.findById(vr.project._id);
    project.status = decision === "approved" ? "verified" : "rejected";
    if (decision === "approved") project.verifiedAt = new Date();
    await project.save();

    await Notification.create({
      user: vr.student._id,
      type: decision === "approved" ? "verification_approved" : "verification_rejected",
      message: `Your project '${project.title}' has been ${decision === "approved" ? "verified ✅" : "sent back for revision"}`,
      link: "/projects"
    });

    await AuditEvent.create({
      actor: req.user._id, action: `verification_${decision}`, targetType: "Verification", targetId: vr._id,
      details: `${decision === "approved" ? "Approved" : "Rejected"} verification for '${project.title}' — Score: ${score || "N/A"}`
    });

    respond(res, vr);
  } catch (err) { respondError(res, err.message, 500); }
});

// PATCH /api/verifications/:id/start-review
router.patch("/:id/start-review", protect, authorize("faculty_verifier", "portfolio_admin"), async (req, res) => {
  try {
    const vr = await Verification.findByIdAndUpdate(req.params.id, { status: "under_review", reviewer: req.user._id }, { new: true });
    const project = await Project.findByIdAndUpdate(vr.project, { status: "under_review" }, { new: true });
    await Notification.create({ user: vr.student, type: "review_started", message: `A reviewer has started reviewing '${project.title}'`, link: "/projects" });
    respond(res, vr);
  } catch (err) { respondError(res, err.message, 500); }
});

module.exports = router;
