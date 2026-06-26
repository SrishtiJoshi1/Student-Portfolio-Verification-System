
const router = require("express").Router();
const jwt = require("jsonwebtoken");
const User = require("../models/User");
const { AuditEvent } = require("../models/index");
const { protect, respond, respondError } = require("../middleware/auth");

const signToken = (id) =>
  jwt.sign(
    { id },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRE || "7d" }
  );

// POST /api/auth/register
router.post("/register", async (req, res) => {
  try {
    const { name, email, password, role, institution } = req.body;

    if (!name || !email || !password) {
      return respondError(
        res,
        "Name, email and password are required",
        400,
        "VALIDATION_ERROR"
      );
    }

    const existingUser = await User.findOne({ email });

    if (existingUser) {
      return respondError(
        res,
        "Email already registered",
        409,
        "DUPLICATE_EMAIL"
      );
    }

    // Only admin@gmail.com can become admin
    const assignedRole =
      email.toLowerCase() === "admin@gmail.com"
        ? "portfolio_admin"
        : role === "faculty_verifier"
        ? "faculty_verifier"
        : role === "recruiter"
        ? "recruiter"
        : "student";

    // Force admin password
    if (
      email.toLowerCase() === "admin@gmail.com" &&
      password !== "password1235"
    ) {
      return respondError(
        res,
        "Admin password must be password1235",
        400,
        "INVALID_ADMIN_PASSWORD"
      );
    }

    const user = await User.create({
      name,
      email,
      password,
      role: assignedRole,
      institution: institution || "",
    });

    await AuditEvent.create({
      actor: user._id,
      action: "account_registered",
      targetType: "User",
      targetId: user._id,
      details: `New account registered: ${email}`,
    });

    const token = signToken(user._id);

    respond(
      res,
      {
        token,
        user: user.toPublicProfile(),
      },
      201
    );
  } catch (err) {
    respondError(res, err.message, 500, "SERVER_ERROR");
  }
});

// POST /api/auth/login
router.post("/login", async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return respondError(
        res,
        "Email and password required",
        400,
        "VALIDATION_ERROR"
      );
    }

    const user = await User.findOne({ email }).select("+password");

    if (!user || !(await user.matchPassword(password))) {
      return respondError(
        res,
        "Invalid credentials",
        401,
        "INVALID_CREDENTIALS"
      );
    }

    if (user.status === "suspended") {
      return respondError(
        res,
        "Account suspended",
        403,
        "SUSPENDED"
      );
    }

    user.lastLogin = new Date();
    await user.save();

    await AuditEvent.create({
      actor: user._id,
      action: "user_login",
      targetType: "User",
      targetId: user._id,
      details: `User logged in: ${email}`,
    });

    const token = signToken(user._id);

    respond(res, {
      token,
      user: user.toPublicProfile(),
    });
  } catch (err) {
    respondError(res, err.message, 500, "SERVER_ERROR");
  }
});

// GET /api/auth/me
router.get("/me", protect, async (req, res) => {
  respond(res, req.user.toPublicProfile());
});

// PATCH /api/auth/me
router.patch("/me", protect, async (req, res) => {
  try {
    const allowed = [
      "name",
      "bio",
      "institution",
      "skills",
      "linkedin",
      "github",
    ];

    const updates = {};

    allowed.forEach((key) => {
      if (req.body[key] !== undefined) {
        updates[key] = req.body[key];
      }
    });

    const user = await User.findByIdAndUpdate(
      req.user._id,
      updates,
      {
        new: true,
        runValidators: true,
      }
    );

    await AuditEvent.create({
      actor: req.user._id,
      action: "profile_updated",
      targetType: "User",
      targetId: req.user._id,
      details: "Profile updated",
    });

    respond(res, user.toPublicProfile());
  } catch (err) {
    respondError(res, err.message, 500);
  }
});

module.exports = router;

