const jwt = require("jsonwebtoken");
const User = require("../models/User");

const protect = async (req, res, next) => {
  let token;
  if (req.headers.authorization?.startsWith("Bearer ")) {
    token = req.headers.authorization.split(" ")[1];
  }
  if (!token) return res.status(401).json({ data: null, error: { code: "UNAUTHORIZED", message: "Not authorized, no token" } });
  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.user = await User.findById(decoded.id).select("-password");
    if (!req.user) return res.status(401).json({ data: null, error: { code: "UNAUTHORIZED", message: "User not found" } });
    if (req.user.status === "suspended") return res.status(403).json({ data: null, error: { code: "SUSPENDED", message: "Account suspended" } });
    next();
  } catch {
    res.status(401).json({ data: null, error: { code: "INVALID_TOKEN", message: "Token invalid or expired" } });
  }
};

const authorize = (...roles) => (req, res, next) => {
  if (!roles.includes(req.user.role)) {
    return res.status(403).json({ data: null, error: { code: "FORBIDDEN", message: `Role '${req.user.role}' is not authorized for this action` } });
  }
  next();
};

const respond = (res, data, status = 200) => res.status(status).json({ data, error: null, meta: { timestamp: new Date().toISOString() } });
const respondError = (res, message, status = 400, code = "ERROR") => res.status(status).json({ data: null, error: { code, message }, meta: { timestamp: new Date().toISOString() } });

module.exports = { protect, authorize, respond, respondError };
