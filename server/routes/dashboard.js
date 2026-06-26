const User = require("../models/User");
const Project = require("../models/Project");
const Certificate = require("../models/Certificate");
const Verification = require("../models/Verification");
const { Notification } = require("../models/index");
const { protect, respond, respondError } = require("../middleware/auth");
const router = require("express").Router();
router.get("/", protect, async (req, res) => {
  try {
    const uid = req.user._id;
    const role = req.user.role;
    if (role === "student") {
      const [projects, certs, notifs] = await Promise.all([
        Project.find({ owner: uid }).populate("verification"),
        Certificate.find({ owner: uid }),
        Notification.find({ user: uid, read: false }).limit(5).sort({ createdAt: -1 })
      ]);
      respond(res, { totalProjects: projects.length, verifiedProjects: projects.filter(p=>p.status==="verified").length, pendingProjects: projects.filter(p=>["pending","under_review"].includes(p.status)).length, totalCerts: certs.length, verifiedCerts: certs.filter(c=>c.status==="verified").length, recentProjects: projects.slice(0,5), recentNotifications: notifs });
    } else if (role === "faculty_verifier") {
      const [pending, total, myReviewed, notifs] = await Promise.all([
        Verification.find({ status: "pending" }).populate("project","title").populate("student","name institution").sort({ requestedAt: -1 }).limit(5),
        Verification.countDocuments({}),
        Verification.countDocuments({ reviewer: uid }),
        Notification.find({ user: uid, read: false }).limit(5)
      ]);
      respond(res, { pendingVerifications: pending.length, totalVerifications: total, myReviewed, recentQueue: pending, recentNotifications: notifs });
    } else if (role === "recruiter") {
      const [students, vProjects, tProjects] = await Promise.all([
        User.countDocuments({ role: "student" }),
        Project.countDocuments({ status: "verified" }),
        Project.countDocuments({})
      ]);
      respond(res, { totalStudents: students, verifiedProjects: vProjects, totalProjects: tProjects });
    } else {
      const [users, projects, verifs, certs] = await Promise.all([
        User.countDocuments({}), Project.countDocuments({}),
        Verification.find({}).select("status score"),
        Certificate.countDocuments({})
      ]);
      const approved = verifs.filter(v=>v.status==="approved");
      const avgScore = approved.length ? Math.round(approved.reduce((s,v)=>s+(v.score||0),0)/approved.length) : 0;
      const [byRole, byStatus, topTech] = await Promise.all([
        User.aggregate([{ $group: { _id: "$role", count: { $sum: 1 } } }]),
        Project.aggregate([{ $group: { _id: "$status", count: { $sum: 1 } } }]),
        Project.aggregate([{ $unwind: "$techStack" }, { $group: { _id: "$techStack", count: { $sum: 1 } } }, { $sort: { count: -1 } }, { $limit: 8 }])
      ]);
      respond(res, { totalUsers: users, totalProjects: projects, totalCerts: certs, avgScore, approvalRate: verifs.length ? Math.round(approved.length/verifs.length*100) : 0, pendingVerifications: verifs.filter(v=>v.status==="pending").length, byRole, byStatus, topTech });
    }
  } catch (err) { respondError(res, err.message, 500); }
});
module.exports = router;
