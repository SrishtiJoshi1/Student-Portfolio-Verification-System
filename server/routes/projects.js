const router = require("express").Router();
const Project = require("../models/Project");
const Verification = require("../models/Verification");
const { Notification, AuditEvent } = require("../models/index");
const { protect, authorize, respond, respondError } = require("../middleware/auth");

// GET /api/projects — list with filters
router.get("/", protect, async (req, res) => {
  try {
    const { status, tech, search, page = 1, limit = 20 } = req.query;
    let query = {};
    if (req.user.role === "student") query.owner = req.user._id;
    if (status) query.status = status;
    if (tech) query.techStack = { $in: tech.split(",") };
    if (search) query.title = { $regex: search, $options: "i" };
    const skip = (page - 1) * limit;
    const [projects, total] = await Promise.all([
      Project.find(query).populate("owner", "name email institution").populate("verification").sort({ createdAt: -1 }).skip(skip).limit(Number(limit)),
      Project.countDocuments(query)
    ]);
    respond(res, { projects, total, page: Number(page), pages: Math.ceil(total / limit) });
  } catch (err) { respondError(res, err.message, 500); }
});

// POST /api/projects
router.post("/", protect, authorize("student"), async (req, res) => {
  try {
    const { title, description, techStack, repoUrl, demoUrl } = req.body;
    if (!title || !description) return respondError(res, "Title and description are required", 400, "VALIDATION_ERROR");
    const project = await Project.create({ owner: req.user._id, title, description, techStack: techStack || [], repoUrl: repoUrl || "", demoUrl: demoUrl || "" });
    await AuditEvent.create({ actor: req.user._id, action: "project_created", targetType: "Project", targetId: project._id, details: `Project '${title}' created` });
    respond(res, project, 201);
  } catch (err) { respondError(res, err.message, 500); }
});

// GET /api/projects/:id
router.get("/:id", protect, async (req, res) => {
  try {
    const project = await Project.findById(req.params.id).populate("owner", "name email institution").populate({ path: "verification", populate: { path: "reviewer", select: "name email" } });
    if (!project) return respondError(res, "Project not found", 404);
    if (req.user.role === "student" && project.owner._id.toString() !== req.user._id.toString()) return respondError(res, "Not authorized", 403, "FORBIDDEN");
    respond(res, project);
  } catch (err) { respondError(res, err.message, 500); }
});

// PATCH /api/projects/:id
router.patch("/:id", protect, authorize("student"), async (req, res) => {
  try {
    const project = await Project.findById(req.params.id);
    if (!project) return respondError(res, "Project not found", 404);
    if (project.owner.toString() !== req.user._id.toString()) return respondError(res, "Not authorized", 403, "FORBIDDEN");
    if (!["draft", "rejected"].includes(project.status)) return respondError(res, "Only draft or rejected projects can be edited", 400);
    const allowed = ["title", "description", "techStack", "repoUrl", "demoUrl"];
    allowed.forEach(k => { if (req.body[k] !== undefined) project[k] = req.body[k]; });
    await project.save();
    await AuditEvent.create({ actor: req.user._id, action: "project_updated", targetType: "Project", targetId: project._id, details: `Project '${project.title}' updated` });
    respond(res, project);
  } catch (err) { respondError(res, err.message, 500); }
});

// POST /api/projects/:id/submit
router.post("/:id/submit", protect, authorize("student"), async (req, res) => {
  try {
    const project = await Project.findById(req.params.id);
    if (!project) return respondError(res, "Project not found", 404);
    if (project.owner.toString() !== req.user._id.toString()) return respondError(res, "Not authorized", 403, "FORBIDDEN");
    if (!["draft", "rejected"].includes(project.status)) return respondError(res, "Project already submitted", 400);
    const verification = await Verification.create({ project: project._id, student: req.user._id, status: "pending", requestedAt: new Date() });
    project.status = "pending";
    project.submittedAt = new Date();
    project.verification = verification._id;
    await project.save();
    await Notification.create({ user: req.user._id, type: "submission_received", message: `Your project '${project.title}' has been submitted for verification`, link: "/projects" });
    await AuditEvent.create({ actor: req.user._id, action: "project_submitted", targetType: "Project", targetId: project._id, details: `Project '${project.title}' submitted for verification` });
    respond(res, { project, verification });
  } catch (err) { respondError(res, err.message, 500); }
});

// DELETE /api/projects/:id
router.delete("/:id", protect, authorize("student"), async (req, res) => {
  try {
    const project = await Project.findById(req.params.id);
    if (!project) return respondError(res, "Not found", 404);
    if (project.owner.toString() !== req.user._id.toString()) return respondError(res, "Not authorized", 403, "FORBIDDEN");
    if (project.status === "verified") return respondError(res, "Verified projects cannot be deleted", 400);
    await project.deleteOne();
    await AuditEvent.create({ actor: req.user._id, action: "project_deleted", targetType: "Project", targetId: project._id, details: `Project '${project.title}' deleted` });
    respond(res, { message: "Project deleted" });
  } catch (err) { respondError(res, err.message, 500); }
});

module.exports = router;
