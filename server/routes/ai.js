const router = require("express").Router();
const Project = require("../models/Project");
const { AuditEvent } = require("../models/index");
const { protect, authorize, respond, respondError } = require("../middleware/auth");

// POST /api/ai/analyze-project
router.post("/analyze-project", protect, async (req, res) => {
  try {
    const { projectId, title, description, techStack, repoUrl, demoUrl } = req.body;

    const projectData = { title, description, techStack, repoUrl, demoUrl };

    // Call Anthropic API
    const aiResponse = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-api-key": process.env.ANTHROPIC_API_KEY,
        "anthropic-version": "2023-06-01"
      },
      body: JSON.stringify({
        model: "claude-sonnet-4-20250514",
        max_tokens: 1000,
        messages: [{
          role: "user",
          content: `Analyze this student project submission for completeness and quality. Return ONLY a valid JSON object, no markdown, no explanation:
{
  "completenessScore": <integer 0-100>,
  "strengths": [<3 short strings max 10 words each>],
  "gaps": [<up to 3 short strings, or empty array>],
  "recommendation": "<one sentence under 20 words>",
  "readyForReview": <true or false>,
  "estimatedComplexity": "<low|medium|high>"
}

Project Title: ${projectData.title}
Description: ${projectData.description}
Tech Stack: ${(projectData.techStack || []).join(", ")}
Repository URL: ${projectData.repoUrl || "not provided"}
Demo URL: ${projectData.demoUrl || "not provided"}`
        }]
      })
    });

    if (!aiResponse.ok) {
      const errText = await aiResponse.text();
      console.error("AI API error:", errText);
      return respond(res, {
        completenessScore: 70,
        strengths: ["Submission received"],
        gaps: ["AI analysis temporarily unavailable"],
        recommendation: "Please proceed with manual review.",
        readyForReview: true,
        estimatedComplexity: "medium",
        fallback: true
      });
    }

    const aiData = await aiResponse.json();
    const rawText = aiData.content?.find(b => b.type === "text")?.text || "{}";

    let analysis;
    try {
      analysis = JSON.parse(rawText.replace(/```json|```/g, "").trim());
    } catch {
      analysis = { completenessScore: 70, strengths: ["Received"], gaps: [], recommendation: "Review manually.", readyForReview: true, estimatedComplexity: "medium" };
    }

    // Save to project if projectId provided
    if (projectId) {
      await Project.findByIdAndUpdate(projectId, {
        aiAnalysis: { ...analysis, analyzedAt: new Date() }
      });
    }

    await AuditEvent.create({
      actor: req.user._id, action: "ai_analysis_run", targetType: "Project",
      targetId: projectId || null, details: `AI analysis run — score: ${analysis.completenessScore}`
    });

    respond(res, analysis);
  } catch (err) {
    console.error("AI route error:", err.message);
    respond(res, {
      completenessScore: 65,
      strengths: ["Submission received"],
      gaps: ["AI service unavailable"],
      recommendation: "Proceed with manual review.",
      readyForReview: true,
      estimatedComplexity: "medium",
      fallback: true
    });
  }
});

// POST /api/ai/reviewer-assist
router.post("/reviewer-assist", protect, authorize("faculty_verifier", "portfolio_admin"), async (req, res) => {
  try {
    const { title, description, techStack, repoUrl, demoUrl, existingNotes } = req.body;

    const aiResponse = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-api-key": process.env.ANTHROPIC_API_KEY,
        "anthropic-version": "2023-06-01"
      },
      body: JSON.stringify({
        model: "claude-sonnet-4-20250514",
        max_tokens: 800,
        messages: [{
          role: "user",
          content: `You are assisting a faculty reviewer evaluating a student project. Provide a structured review summary. Return ONLY valid JSON:
{
  "summary": "<2-3 sentence overall assessment>",
  "technicalStrength": "<assessment of tech stack choice and complexity>",
  "suggestedScore": <integer 0-100>,
  "redFlags": [<list of concerns, or empty array>],
  "verificationChecklist": [<list of things reviewer should manually verify>]
}

Project: ${title}
Description: ${description}
Tech Stack: ${(techStack || []).join(", ")}
Repo: ${repoUrl || "none"}
Demo: ${demoUrl || "none"}
${existingNotes ? "Reviewer notes so far: " + existingNotes : ""}`
        }]
      })
    });

    const aiData = await aiResponse.json();
    const rawText = aiData.content?.find(b => b.type === "text")?.text || "{}";
    let analysis;
    try { analysis = JSON.parse(rawText.replace(/```json|```/g, "").trim()); }
    catch { analysis = { summary: "Unable to analyze. Please review manually.", technicalStrength: "Unknown", suggestedScore: 75, redFlags: [], verificationChecklist: ["Check repository activity", "Verify demo works", "Confirm authorship"] }; }

    respond(res, analysis);
  } catch (err) {
    respond(res, { summary: "AI assistant unavailable.", technicalStrength: "N/A", suggestedScore: 75, redFlags: [], verificationChecklist: ["Manual review required"], fallback: true });
  }
});

// POST /api/ai/improve-description
router.post("/improve-description", protect, authorize("student"), async (req, res) => {
  try {
    const { title, description, techStack } = req.body;
    const aiResponse = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-api-key": process.env.ANTHROPIC_API_KEY, "anthropic-version": "2023-06-01" },
      body: JSON.stringify({
        model: "claude-sonnet-4-20250514", max_tokens: 500,
        messages: [{ role: "user", content: `Improve this student project description to be more professional and compelling for recruiters. Keep it under 100 words. Return ONLY the improved description text, nothing else.\n\nTitle: ${title}\nCurrent description: ${description}\nTech stack: ${(techStack||[]).join(", ")}` }]
      })
    });
    const aiData = await aiResponse.json();
    const improved = aiData.content?.find(b => b.type === "text")?.text || description;
    respond(res, { improved });
  } catch (err) {
    respond(res, { improved: req.body.description, fallback: true });
  }
});

module.exports = router;
