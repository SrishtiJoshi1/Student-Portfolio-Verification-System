const mongoose = require("mongoose");

const ProjectSchema = new mongoose.Schema({
  owner: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  title: { type: String, required: true, trim: true },
  description: { type: String, required: true },
  techStack: [{ type: String }],
  repoUrl: { type: String, default: "" },
  demoUrl: { type: String, default: "" },
  status: { type: String, enum: ["draft", "pending", "under_review", "verified", "rejected"], default: "draft" },
  verification: { type: mongoose.Schema.Types.ObjectId, ref: "Verification", default: null },
  submittedAt: { type: Date, default: null },
  verifiedAt: { type: Date, default: null },
  aiAnalysis: {
    completenessScore: Number,
    strengths: [String],
    gaps: [String],
    recommendation: String,
    analyzedAt: Date,
  },
}, { timestamps: true });

ProjectSchema.index({ owner: 1, status: 1 });
ProjectSchema.index({ status: 1 });
ProjectSchema.index({ techStack: 1 });

module.exports = mongoose.model("Project", ProjectSchema);
