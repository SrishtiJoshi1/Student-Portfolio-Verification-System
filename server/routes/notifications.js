const router = require("express").Router();
const { Notification } = require("../models/index");
const { protect, respond, respondError } = require("../middleware/auth");

router.get("/", protect, async (req, res) => {
  try {
    const { page = 1, limit = 30 } = req.query;
    const skip = (page - 1) * limit;
    const [notifications, unreadCount] = await Promise.all([
      Notification.find({ user: req.user._id }).sort({ createdAt: -1 }).skip(skip).limit(Number(limit)),
      Notification.countDocuments({ user: req.user._id, read: false })
    ]);
    respond(res, { notifications, unreadCount });
  } catch (err) { respondError(res, err.message, 500); }
});

router.patch("/:id/read", protect, async (req, res) => {
  try {
    await Notification.findOneAndUpdate({ _id: req.params.id, user: req.user._id }, { read: true });
    respond(res, { message: "Marked read" });
  } catch (err) { respondError(res, err.message, 500); }
});

router.patch("/read-all", protect, async (req, res) => {
  try {
    await Notification.updateMany({ user: req.user._id, read: false }, { read: true });
    respond(res, { message: "All marked read" });
  } catch (err) { respondError(res, err.message, 500); }
});

module.exports = router;
