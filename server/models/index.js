const mongoose = require("mongoose");

const NotificationSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  type: { type: String, required: true },
  message: { type: String, required: true },
  link: { type: String, default: "/" },
  read: { type: Boolean, default: false },
}, { timestamps: true });

NotificationSchema.index({ user: 1, read: 1 });

const AuditEventSchema = new mongoose.Schema({
  actor: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  action: { type: String, required: true },
  targetType: { type: String, default: "" },
  targetId: { type: mongoose.Schema.Types.ObjectId, default: null },
  details: { type: String, required: true },
  ipAddress: { type: String, default: "" },
}, { timestamps: true });

AuditEventSchema.index({ actor: 1 });
AuditEventSchema.index({ createdAt: -1 });

const AppealSchema = new mongoose.Schema({
  student: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  verification: { type: mongoose.Schema.Types.ObjectId, ref: "Verification", required: true },
  reason: { type: String, required: true },
  status: { type: String, enum: ["pending", "under_review", "resolved"], default: "pending" },
  resolvedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
  resolvedAt: { type: Date, default: null },
  resolution: { type: String, default: "" },
}, { timestamps: true });

module.exports = {
  Notification: mongoose.model("Notification", NotificationSchema),
  AuditEvent: mongoose.model("AuditEvent", AuditEventSchema),
  Appeal: mongoose.model("Appeal", AppealSchema),
};
