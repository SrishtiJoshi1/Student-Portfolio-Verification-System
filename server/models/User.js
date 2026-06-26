const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");

const UserSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  password: { type: String, required: true, minlength: 6, select: false },
  role: { type: String, enum: ["student", "faculty_verifier", "recruiter", "portfolio_admin"], default: "student" },
  institution: { type: String, default: "" },
  bio: { type: String, default: "" },
  skills: [{ type: String }],
  linkedin: { type: String, default: "" },
  github: { type: String, default: "" },
  avatar: { type: String, default: "" },
  status: { type: String, enum: ["active", "suspended"], default: "active" },
  lastLogin: { type: Date },
}, { timestamps: true });

UserSchema.pre("save", async function (next) {
  if (!this.isModified("password")) return next();
  this.password = await bcrypt.hash(this.password, 10);
  next();
});

UserSchema.methods.matchPassword = async function (entered) {
  return bcrypt.compare(entered, this.password);
};

UserSchema.methods.toPublicProfile = function () {
  return { _id: this._id, name: this.name, email: this.email, role: this.role, institution: this.institution, bio: this.bio, skills: this.skills, linkedin: this.linkedin, github: this.github, status: this.status, createdAt: this.createdAt };
};

module.exports = mongoose.model("User", UserSchema);
