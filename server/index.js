const path = require("path");

require("dotenv").config({
  path: path.join(__dirname, ".env"),
});
console.log("MONGO_URI =", process.env.MONGO_URI);
const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
const rateLimit = require("express-rate-limit");
const connectDB = require("./config/db");

const app = express();

// Connect Database
connectDB();

// Security middleware
app.use(helmet());
app.use(cors({ origin: process.env.CLIENT_URL || "http://localhost:5173", credentials: true }));
app.use(express.json({ limit: "10mb" }));
app.use(express.urlencoded({ extended: true }));

// Rate limiting
const limiter = rateLimit({ windowMs: 15 * 60 * 1000, max: 200, message: { error: "Too many requests, please try again later." } });
app.use("/api/", limiter);

// Routes
app.use("/api/auth", require("./routes/auth"));
app.use("/api/users", require("./routes/users"));
app.use("/api/projects", require("./routes/projects"));
app.use("/api/certificates", require("./routes/certificates"));
app.use("/api/verifications", require("./routes/verifications"));
app.use("/api/notifications", require("./routes/notifications"));
app.use("/api/audit", require("./routes/audit"));

app.use("/api/ai", require("./routes/ai"));
app.use("/api/dashboard", require("./routes/dashboard"));
app.use("/api/admin", require("./routes/admin"));

// Health check
app.get("/api/health", (req, res) => res.json({ status: "ok", timestamp: new Date().toISOString() }));

// Global error handler
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(err.status || 500).json({
    data: null,
    error: { code: err.code || "SERVER_ERROR", message: err.message || "Internal server error" },
    meta: { requestId: req.id, timestamp: new Date().toISOString() }
  });
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log(`🚀 SPVS Server running on port ${PORT}`));
