const mongoose = require("mongoose");

const CertificateSchema = new mongoose.Schema({
  owner: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  title: { type: String, required: true },
  issuer: { type: String, required: true },
  issueDate: { type: Date, required: true },
  expiryDate: { type: Date, default: null },
  credentialId: { type: String, required: true },
  verifyUrl: { type: String, default: "" },
  status: { type: String, enum: ["pending", "verified", "rejected"], default: "pending" },
  reviewedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
  reviewedAt: { type: Date, default: null },
  notes: { type: String, default: "" },
}, { timestamps: true });

CertificateSchema.index({ owner: 1, status: 1 });

module.exports = mongoose.model("Certificate", CertificateSchema);
