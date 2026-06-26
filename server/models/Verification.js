const mongoose = require("mongoose");

const VerificationSchema = new mongoose.Schema({
  project: { type: mongoose.Schema.Types.ObjectId, ref: "Project", required: true },
  student: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  reviewer: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
  status: { type: String, enum: ["pending", "under_review", "approved", "rejected"], default: "pending" },
  requestedAt: { type: Date, default: Date.now },
  reviewedAt: { type: Date, default: null },
  notes: { type: String, default: "" },
  score: { type: Number, min: 0, max: 100, default: null },
  aiSummary: { type: String, default: "" },
}, { timestamps: true });

VerificationSchema.index({ status: 1 });
VerificationSchema.index({ student: 1 });
VerificationSchema.index({ reviewer: 1 });

module.exports = mongoose.model("Verification", VerificationSchema);
