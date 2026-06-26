const { protect, authorize, respond, respondError } = require("../middleware/auth");
const router = require("express").Router();
router.get("/stats", protect, authorize("portfolio_admin"), async (req, res) => {
  respond(res, { message: "Admin stats endpoint" });
});
module.exports = router;
