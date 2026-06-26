const router = require("express").Router();
const { AuditEvent, Appeal } = require("../models/index");
const User = require("../models/User");
const Project = require("../models/Project");
const Certificate = require("../models/Certificate");
const Verification = require("../models/Verification");
const { Notification } = require("../models/index");
const { protect, authorize, respond, respondError } = require("../middleware/auth");

// ─── AUDIT ────────────────────────────────────────────────────────────────────
const auditRouter = require("express").Router();
auditRouter.get("/", protect, authorize("portfolio_admin", "faculty_verifier"), async (req, res) => {
  try {
    const { search, page = 1, limit = 50 } = req.query;
    const query = search ? { details: { $regex: search, $options: "i" } } : {};
    const [events, total] = await Promise.all([
      AuditEvent.find(query).populate("actor", "name email role").sort({ createdAt: -1 }).skip((page - 1) * limit).limit(Number(limit)),
      AuditEvent.countDocuments(query)
    ]);
    respond(res, { events, total });
  } catch (err) { respondError(res, err.message, 500); }
});
module.exports.auditRouter = auditRouter;

// ─── APPEALS ─────────────────────────────────────────────────────────────────
const appealRouter = require("express").Router();
appealRouter.get("/", protect, async (req, res) => {
  try {
    const query = req.user.role === "student" ? { student: req.user._id } : {};
    const appeals = await Appeal.find(query).populate("student", "name email").populate("verification").populate("resolvedBy", "name").sort({ createdAt: -1 });
    respond(res, appeals);
  } catch (err) { respondError(res, err.message, 500); }
});
appealRouter.post("/", protect, authorize("student"), async (req, res) => {
  try {
    const { verificationId, reason } = req.body;
    if (!verificationId || !reason?.trim()) return respondError(res, "Verification ID and reason required", 400, "VALIDATION_ERROR");
    const existing = await Appeal.findOne({ student: req.user._id, verification: verificationId, status: { $ne: "resolved" } });
    if (existing) return respondError(res, "Appeal already pending for this verification", 409);
    const appeal = await Appeal.create({ student: req.user._id, verification: verificationId, reason });
    await AuditEvent.create({ actor: req.user._id, action: "appeal_submitted", targetType: "Appeal", targetId: appeal._id, details: `Appeal submitted` });
    respond(res, appeal, 201);
  } catch (err) { respondError(res, err.message, 500); }
});
appealRouter.patch("/:id/resolve", protect, authorize("portfolio_admin", "faculty_verifier"), async (req, res) => {
  try {
    const appeal = await Appeal.findByIdAndUpdate(req.params.id, { status: "resolved", resolvedBy: req.user._id, resolvedAt: new Date(), resolution: req.body.resolution || "" }, { new: true });
    respond(res, appeal);
  } catch (err) { respondError(res, err.message, 500); }
});
module.exports.appealRouter = appealRouter;

// ─── USERS ────────────────────────────────────────────────────────────────────
const userRouter = require("express").Router();
userRouter.get("/", protect, authorize("portfolio_admin", "faculty_verifier", "recruiter"), async (req, res) => {
  try {
    const { role, status, search } = req.query;
    const query = {};
    if (role) query.role = role;
    if (status) query.status = status;
    if (search) query.$or = [{ name: { $regex: search, $options: "i" } }, { email: { $regex: search, $options: "i" } }];
    const users = await User.find(query).sort({ createdAt: -1 });
    respond(res, users.map(u => u.toPublicProfile()));
  } catch (err) { respondError(res, err.message, 500); }
});
userRouter.post("/", protect, authorize("portfolio_admin"), async (req, res) => {
  try {
    const { name, email, password, role, institution } = req.body;
    if (!name || !email || !password) return respondError(res, "Name, email, password required", 400, "VALIDATION_ERROR");
    if (await User.findOne({ email })) return respondError(res, "Email already exists", 409);
    const user = await User.create({ name, email, password, role: role || "student", institution: institution || "" });
    await AuditEvent.create({ actor: req.user._id, action: "user_created", targetType: "User", targetId: user._id, details: `User '${name}' created with role '${role}'` });
    respond(res, user.toPublicProfile(), 201);
  } catch (err) { respondError(res, err.message, 500); }
});
userRouter.patch("/:id/status", protect, authorize("portfolio_admin"), async (req, res) => {
  try {
    const { status } = req.body;
    if (!["active", "suspended"].includes(status)) return respondError(res, "Invalid status", 400);
    const user = await User.findByIdAndUpdate(req.params.id, { status }, { new: true });
    await AuditEvent.create({ actor: req.user._id, action: "user_status_changed", targetType: "User", targetId: user._id, details: `User '${user.name}' status changed to ${status}` });
    respond(res, user.toPublicProfile());
  } catch (err) { respondError(res, err.message, 500); }
});
userRouter.get("/:id/profile", protect, async (req, res) => {
  try {
    const user = await User.findById(req.params.id);
    if (!user) return respondError(res, "Not found", 404);
    const [projects, certificates] = await Promise.all([
      Project.find({ owner: user._id, status: "verified" }).select("title description techStack repoUrl demoUrl verifiedAt"),
      Certificate.find({ owner: user._id, status: "verified" }).select("title issuer issueDate credentialId")
    ]);
    respond(res, { user: user.toPublicProfile(), projects, certificates });
  } catch (err) { respondError(res, err.message, 500); }
});
module.exports.userRouter = userRouter;

// ─── DASHBOARD ────────────────────────────────────────────────────────────────
const dashRouter = require("express").Router();
dashRouter.get("/", protect, async (req, res) => {
  try {
    const userId = req.user._id;
    const role = req.user.role;
    if (role === "student") {
      const [projects, certificates, notifications] = await Promise.all([
        Project.find({ owner: userId }),
        Certificate.find({ owner: userId }),
        Notification.find({ user: userId, read: false }).limit(5).sort({ createdAt: -1 })
      ]);
      respond(res, {
        totalProjects: projects.length,
        verifiedProjects: projects.filter(p => p.status === "verified").length,
        pendingProjects: projects.filter(p => ["pending", "under_review"].includes(p.status)).length,
        totalCerts: certificates.length,
        verifiedCerts: certificates.filter(c => c.status === "verified").length,
        unreadNotifications: notifications.length,
        recentProjects: projects.slice(0, 5),
        recentNotifications: notifications,
      });
    } else if (role === "faculty_verifier") {
      const [pending, total, myReviewed] = await Promise.all([
        Verification.countDocuments({ status: "pending" }),
        Verification.countDocuments({}),
        Verification.countDocuments({ reviewer: userId }),
      ]);
      respond(res, { pendingVerifications: pending, totalVerifications: total, myReviewed });
    } else if (role === "recruiter") {
      const [students, verifiedProjects, totalProjects] = await Promise.all([
        User.countDocuments({ role: "student" }),
        Project.countDocuments({ status: "verified" }),
        Project.countDocuments({}),
      ]);
      respond(res, { totalStudents: students, verifiedProjects, totalProjects });
    } else {
      const [users, projects, verifications, certs] = await Promise.all([
        User.countDocuments({}),
        Project.countDocuments({}),
        Verification.find({}).select("status score"),
        Certificate.countDocuments({}),
      ]);
      const approved = verifications.filter(v => v.status === "approved");
      const avgScore = approved.length ? Math.round(approved.reduce((s, v) => s + (v.score || 0), 0) / approved.length) : 0;
      const byRole = await User.aggregate([{ $group: { _id: "$role", count: { $sum: 1 } } }]);
      const byStatus = await Project.aggregate([{ $group: { _id: "$status", count: { $sum: 1 } } }]);
      const topTech = await Project.aggregate([{ $unwind: "$techStack" }, { $group: { _id: "$techStack", count: { $sum: 1 } } }, { $sort: { count: -1 } }, { $limit: 8 }]);
      respond(res, { totalUsers: users, totalProjects: projects, verifiedProjects: projects, totalCerts: certs, avgScore, approvalRate: verifications.length ? Math.round((approved.length / verifications.length) * 100) : 0, pendingVerifications: verifications.filter(v => v.status === "pending").length, byRole, byStatus, topTech });
    }
  } catch (err) { respondError(res, err.message, 500); }
});
module.exports.dashRouter = dashRouter;

// ─── ADMIN ────────────────────────────────────────────────────────────────────
const adminRouter = require("express").Router();
adminRouter.get("/stats", protect, authorize("portfolio_admin"), async (req, res) => {
  try {
    const [users, projects, verifications, certs, appeals] = await Promise.all([
      User.countDocuments({}), Project.countDocuments({}),
      Verification.countDocuments({}), Certificate.countDocuments({}),
      Appeal.countDocuments({})
    ]);
    respond(res, { users, projects, verifications, certs, appeals });
  } catch (err) { respondError(res, err.message, 500); }
});
module.exports.adminRouter = adminRouter;
