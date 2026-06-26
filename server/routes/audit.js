const { AuditEvent } = require("../models/index");
const { protect, authorize, respond, respondError } = require("../middleware/auth");
const router = require("express").Router();
router.get("/", protect, authorize("portfolio_admin", "faculty_verifier"), async (req, res) => {
  try {
    const { search, page = 1, limit = 50 } = req.query;
    const query = search ? { details: { $regex: search, $options: "i" } } : {};
    const [events, total] = await Promise.all([
      AuditEvent.find(query).populate("actor", "name email role").sort({ createdAt: -1 }).skip((page-1)*limit).limit(Number(limit)),
      AuditEvent.countDocuments(query)
    ]);
    respond(res, { events, total });
  } catch (err) { respondError(res, err.message, 500); }
});
module.exports = router;
