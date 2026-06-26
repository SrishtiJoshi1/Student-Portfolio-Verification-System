const User = require("../models/User");
const Project = require("../models/Project");
const Certificate = require("../models/Certificate");
const { AuditEvent } = require("../models/index");
const { protect, authorize, respond, respondError } = require("../middleware/auth");
const router = require("express").Router();
router.get("/", protect, authorize("portfolio_admin","faculty_verifier","recruiter"), async (req, res) => {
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
router.post("/", protect, authorize("portfolio_admin"), async (req, res) => {
  try {
    const { name, email, password, role, institution } = req.body;
    if (!name || !email || !password) return respondError(res, "Required fields missing", 400, "VALIDATION_ERROR");
    if (await User.findOne({ email })) return respondError(res, "Email exists", 409);
    const user = await User.create({ name, email, password, role: role||"student", institution: institution||"" });
    await AuditEvent.create({ actor: req.user._id, action: "user_created", targetType: "User", targetId: user._id, details: `User '${name}' created` });
    respond(res, user.toPublicProfile(), 201);
  } catch (err) { respondError(res, err.message, 500); }
});
router.patch("/:id/status", protect, authorize("portfolio_admin"), async (req, res) => {
  try {
    const user = await User.findByIdAndUpdate(req.params.id, { status: req.body.status }, { new: true });
    await AuditEvent.create({ actor: req.user._id, action: "user_status_changed", targetType: "User", targetId: user._id, details: `User '${user.name}' set to ${req.body.status}` });
    respond(res, user.toPublicProfile());
  } catch (err) { respondError(res, err.message, 500); }
});
router.get("/:id/profile", protect, async (req, res) => {
  try {
    const user = await User.findById(req.params.id);
    if (!user) return respondError(res, "Not found", 404);
    const [projects, certificates] = await Promise.all([
      Project.find({ owner: user._id, status: "verified" }),
      Certificate.find({ owner: user._id, status: "verified" })
    ]);
    respond(res, { user: user.toPublicProfile(), projects, certificates });
  } catch (err) { respondError(res, err.message, 500); }
});
module.exports = router;
