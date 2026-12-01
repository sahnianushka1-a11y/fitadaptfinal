
import path from "node:path";
import { fileURLToPath } from "node:url";
import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import { generateStructuredJson, getProviderStatus } from "./aiOrchestrator.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.join(__dirname, ".env") });
dotenv.config();

const app = express();
const PORT = process.env.PORT || 8787;

app.use(cors());
app.use(express.json({ limit: "64kb" }));

// Simple per-IP rate limiter for /api/* routes (60 req/min)
const rateBuckets = new Map();
app.use("/api", (req, res, next) => {
  const ip = req.ip || "local";
  const now = Date.now();
  const bucket = rateBuckets.get(ip) || { count: 0, resetAt: now + 60000 };
  if (now > bucket.resetAt) {
    bucket.count = 0;
    bucket.resetAt = now + 60000;
  }
  bucket.count += 1;
  rateBuckets.set(ip, bucket);
  if (bucket.count > 60) {
    return res.status(429).json({ error: "Too many requests. Please slow down and try again." });
  }
  return next();
});

app.get("/health", (req, res) => {
  const providers = getProviderStatus();
  res.json({
    status: "FITADAPT backend is running!",
    geminiConfigured: providers.gemini,
    configuredModel: process.env.GEMINI_MODEL || "gemini-3.8-flash",
    providers,
  });
});

// -----------------------------------------
// 1. GEMINI WORKOUT GENERATION
// -----------------------------------------

async function generateWithGemini(prompt) {
  if (!process.env.GEMINI_API_KEY) {
    throw new Error("Gemini API key is missing.");
  }

  const ai = new GoogleGenAI({
    apiKey: process.env.GEMINI_API_KEY,
  });

  const candidates = [
    process.env.GEMINI_MODEL,
    "gemini-2.5-flash",
    "gemini-2.0-flash",
    "gemini-2.5-flash-lite",
  ].filter(Boolean);
  const models = [...new Set(candidates)];

  for (const model of models) {
    try {
      console.log(`Trying Gemini model: ${model}`);

      const response = await ai.models.generateContent({
        model,
        contents: prompt,
        config: {
          responseMimeType: "application/json",
        },
      });

      if (!response.text) {
        throw new Error("Gemini returned an empty response.");
      }

      console.log(`Gemini succeeded: ${model}`);

      return { text: response.text, model };

    } catch (error) {
      const status = error?.status || error?.code || "unknown";
      const msg = error instanceof Error ? error.message : String(error);
      console.error(`${model} failed (${status}):`, msg);

      // Do not waste requests retrying daily quota errors.
      // Try the next model once, then use local fallback.
    }
  }

  throw new Error("Gemini models unavailable. Switching to local workout.");
}

// -----------------------------------------
// 2. WORKOUT PARSING & NORMALIZATION
// -----------------------------------------

function extractJsonObject(rawText) {
  if (typeof rawText !== "string") {
    throw new Error("Gemini returned non-text response.");
  }

  const trimmed = rawText.trim();
  const fenceMatch = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const candidate = fenceMatch ? fenceMatch[1].trim() : trimmed;

  try {
    return JSON.parse(candidate);
  } catch {
    const start = candidate.indexOf("{");
    const end = candidate.lastIndexOf("}");
    if (start >= 0 && end > start) {
      return JSON.parse(candidate.slice(start, end + 1));
    }
    throw new Error("Could not parse JSON from Gemini response.");
  }
}

function normalizeWorkoutResponse(workout) {
  if (!workout || typeof workout !== "object" || !Array.isArray(workout.exercises) || workout.exercises.length === 0) {
    throw new Error("Invalid workout structure.");
  }

  const exercises = workout.exercises.map((ex, idx) => {
    const o = ex && typeof ex === "object" ? ex : {};
    const name = String(o.exerciseName || o.name || `Exercise ${idx + 1}`).trim();
    const sets = Math.max(1, Math.min(10, Number(o.sets) || 2));
    const reps = String(o.reps || "10").trim();
    const restSeconds = Math.max(0, Math.min(180, Number(o.restSeconds ?? o.restDuration) || 30));

    return {
      ...o,
      name,
      exerciseName: name,
      sets,
      reps,
      instructions: String(o.instructions || "Perform the movement smoothly with controlled breathing.").trim(),
      restSeconds,
      restDuration: restSeconds,
    };
  });

  return {
    title: String(workout.title || "Your FITADAPT Workout").trim(),
    estimatedMinutes: Math.max(5, Math.min(90, Number(workout.estimatedMinutes) || 20)),
    intensity: String(workout.intensity || "Moderate").trim(),
    whySelected: String(workout.whySelected || "Personalized to your current energy, recovery, and goals.").trim(),
    exercises,
    safetyNote: String(
      workout.safetyNote ||
        "Work within a comfortable range and stop if you experience pain, dizziness, or unusual discomfort."
    ).trim(),
  };
}

// -----------------------------------------
// 3. LOCAL FITADAPT FALLBACK GENERATOR
// -----------------------------------------

function generateFallbackWorkout(profile) {
  console.log("Creating personalised local FITADAPT workout...");

  const goal = String(profile.goal || "General fitness").toLowerCase();
  const level = String(profile.level || "Beginner").toLowerCase();
  const energy = String(profile.energy || "Normal").toLowerCase();
  const soreness = String(profile.soreness || "None").toLowerCase();

  const limitations = String(profile.limitations || "").toLowerCase();
  const avoid = String(profile.avoidMovements || "").toLowerCase();

  const minutes = Number(
    profile.minutes || profile.workoutDuration || 20
  );

  const safeMinutes = Math.min(
    45,
    Math.max(10, Number.isFinite(minutes) ? minutes : 20)
  );

  const language = String(
    profile.coachLanguage || "English"
  ).toLowerCase();

  const personality = String(
    profile.coachPersonality || "Supportive bestie"
  );

  const gentleMode =
    energy.includes("low") ||
    soreness.includes("high") ||
    soreness.includes("severe");

  const beginner = level.includes("beginner");

  const lowerBodyRestricted =
    limitations.includes("knee") ||
    limitations.includes("leg") ||
    limitations.includes("ankle") ||
    limitations.includes("hip") ||
    avoid.includes("squat");

  const upperBodyRestricted =
    limitations.includes("shoulder") ||
    limitations.includes("wrist") ||
    limitations.includes("elbow") ||
    limitations.includes("chest") ||
    avoid.includes("push");

  const hasLimitations = limitations.trim().length > 0;

  const exercises = [];

  // Warm-up
  exercises.push({
    name: "Standing March",
    sets: 1,
    reps: "60 seconds",
    instructions:
      "Stand tall and gently march in place. Move comfortably and prepare your body for exercise.",
    restSeconds: 15,
  });

  // Squats
  if (
    !lowerBodyRestricted &&
    !avoid.includes("squat") &&
    !soreness.includes("severe")
  ) {
    exercises.push({
      name: "Bodyweight Squats",
      sets: gentleMode ? 2 : beginner ? 2 : 3,
      reps: gentleMode ? "8" : beginner ? "10" : "12",
      instructions:
        "Stand with feet shoulder-width apart. Push your hips back, bend your knees comfortably, and return to standing. Keep your back neutral. Stop if you feel pain.",
      restSeconds: gentleMode ? 45 : 30,
    });
  }

  // Push-ups
  if (
    !upperBodyRestricted &&
    !avoid.includes("push") &&
    !soreness.includes("severe")
  ) {
    exercises.push({
      name: "Push-ups",
      sets: gentleMode ? 1 : beginner ? 2 : 3,
      reps: gentleMode ? "5" : beginner ? "6" : "10",
      instructions:
        "Place your hands slightly wider than shoulder-width apart. Keep your body aligned and lower yourself with control. Use a comfortable variation and stop if you feel pain.",
      restSeconds: gentleMode ? 60 : 45,
    });
  }

  // Mobility alternative when limitations are present
  if (hasLimitations || gentleMode) {
    exercises.push({
      name: "Gentle Standing Mobility",
      sets: 1,
      reps: "60 seconds",
      instructions:
        "Move your shoulders and arms gently through a comfortable range of motion. Avoid any movement that causes pain or discomfort.",
      restSeconds: 20,
    });
  }

  // Cooldown
  exercises.push({
    name: "Gentle Standing Stretch",
    sets: 1,
    reps: "60 seconds",
    instructions:
      "Breathe slowly and gently stretch within your comfortable range. Do not bounce or force a stretch.",
    restSeconds: 0,
  });

  // Coach messages
  let coachingMessage =
    "This workout is adapted to your current profile and available time.";

  if (language.includes("hinglish")) {
    coachingMessage =
      "Aaj ka plan tumhari energy aur fitness level ke hisaab se hai. Slow and steady, bestie!";
  } else if (language.includes("hindi")) {
    coachingMessage =
      "आज का वर्कआउट आपकी ऊर्जा और फिटनेस स्तर के अनुसार तैयार किया गया है। आराम से करें!";
  } else if (language.includes("kannada")) {
    coachingMessage =
      "ಈಗಿನ ನಿಮ್ಮ ಶಕ್ತಿ ಮತ್ತು ಫಿಟ್ನೆಸ್ ಮಟ್ಟಕ್ಕೆ ತಕ್ಕಂತೆ ಈ ವ್ಯಾಯಾಮವನ್ನು ಆಯ್ಕೆ ಮಾಡಲಾಗಿದೆ.";
  }

  if (personality.toLowerCase().includes("savage")) {
    coachingMessage +=
      " No excuses, but no ignoring pain either.";
  } else if (personality.toLowerCase().includes("calm")) {
    coachingMessage +=
      " Take your time. Consistency matters more than intensity.";
  }

  let intensity = "Moderate";

  if (gentleMode || hasLimitations) {
    intensity = "Low";
  } else if (level.includes("advanced")) {
    intensity = "High";
  }

  let title = "Your FITADAPT Quick Session";

  if (goal.includes("strength")) {
    title = "Strength Without the Gym";
  } else if (goal.includes("stamina")) {
    title = "Build Your Stamina";
  } else if (goal.includes("mobility")) {
    title = "Move Better Session";
  } else if (goal.includes("weight")) {
    title = "Your Active Reset";
  } else if (gentleMode) {
    title = "Gentle Energy Reset";
  }

  return {
    title,
    estimatedMinutes: safeMinutes,
    intensity,
    whySelected: coachingMessage,
    exercises,
    safetyNote:
      "This is a general fitness routine, not medical advice. Work within your comfortable range, maintain proper form, and stop if you experience pain, dizziness, or unusual discomfort. Skip any movement that conflicts with your physical limitations.",
  };
}

// -----------------------------------------
// 4. WORKOUT GENERATION ENDPOINT
// -----------------------------------------

app.post("/api/workout", async (req, res) => {
  const profile = req.body.profile;

  if (!profile) {
    return res.status(400).json({
      error: "Workout profile is required.",
    });
  }

  const prompt = `
You are FITADAPT, a personalised AI fitness coach.

USER PROFILE:
${JSON.stringify(profile, null, 2)}

COACH PERSONALITY:
${profile.coachPersonality || "Supportive bestie"}

COACH LANGUAGE:
${profile.coachLanguage || "English"}

Create a personalised workout based on:
- Fitness goal
- Fitness level
- Available time
- Available equipment
- Current energy
- Muscle soreness
- Physical limitations
- Movements the user wants to avoid

Return ONLY valid JSON in this exact structure:

{
  "title": "Workout title",
  "estimatedMinutes": 20,
  "intensity": "Moderate",
  "whySelected": "Why this workout suits the user",
  "exercises": [
    {
      "name": "Exercise name",
      "exerciseName": "Exercise name",
      "sets": 3,
      "reps": "12",
      "duration": 40,
      "instructions": "Clear exercise instructions",
      "restSeconds": 30,
      "restDuration": 30,
      "equipment": "Bodyweight",
      "difficulty": "Beginner",
      "movementCategory": "squat | hinge | push | pull | lunge | core | cardio | mobility | isolation | isometric",
      "startingPosition": "Clear starting posture",
      "bodyOrientation": "side | front | floor-side | floor-front",
      "movementPhases": [
        { "name": "Phase name", "cue": "Short coaching cue" }
      ],
      "movementDirection": "Direction of movement",
      "movementTempo": "2-1-1",
      "targetJoints": ["knees", "hips"],
      "alignmentRequirements": ["Keep back neutral"],
      "safetyInstructions": "Relevant safety guidance",
      "cameraPositionInstructions": "Where to place the camera for best view",
      "setupInstructions": "How to set up before starting",
      "commonMistakes": ["Common mistake to avoid"],
      "coachingCues": ["Short encouraging form cue"]
    }
  ],
  "safetyNote": "Relevant safety guidance"
}

IMPORTANT RULES:
1. Follow the selected coach personality.
2. Respond in the selected coach language.
3. Use natural Hinglish if Hinglish is selected.
4. Respect the user's fitness level.
5. Never use unavailable equipment.
6. Avoid movements conflicting with limitations.
7. Adapt intensity to energy and soreness.
8. Include warm-up and cooldown exercises.
9. Stay close to the requested workout duration.
10. Never recommend pushing through pain.
11. Give clear instructions for every exercise.
12. Return valid JSON only. No markdown.
`;

  console.log("Generating personalised FITADAPT workout...");

  try {
    // Orchestrate Gemini -> OpenAI -> Groq
    const aiResult = await generateStructuredJson(prompt, normalizeWorkoutResponse);

    console.log(`AI workout generated via ${aiResult.source} (${aiResult.model})!`);

    return res.json({
      workout: aiResult.data,
      source: aiResult.source,
      model: aiResult.model,
      providerErrors: aiResult.providerErrors,
    });

  } catch (error) {
    const reason = error instanceof Error ? error.message : "AI providers unavailable";
    console.log("AI providers unavailable. Activating FITADAPT local fallback.");
    console.error("Orchestrator error:", reason);

    try {
      const workout = generateFallbackWorkout(profile);

      console.log("Local fallback workout successfully generated!");

      return res.json({
        workout,
        source: "local-fallback",
        fallbackReason: reason,
        providerErrors: error?.providerErrors ?? [],
      });

    } catch (fallbackError) {
      console.error("Fallback error:", fallbackError);

      return res.status(500).json({
        error: "Could not generate a workout. Please try again.",
      });
    }
  }
});

// -----------------------------------------
// 4b. ELEVENLABS VOICE ENDPOINT (OPTIONAL)
// -----------------------------------------

app.post("/api/voice", async (req, res) => {
  const text = typeof req.body?.text === "string" ? req.body.text.trim() : "";
  if (!text) {
    return res.status(400).json({ error: "Text is required." });
  }

  const apiKey = process.env.ELEVENLABS_API_KEY;
  if (!apiKey) {
    return res.status(503).json({ fallback: true, reason: "ELEVENLABS_API_KEY not configured." });
  }

  const voiceId = process.env.ELEVENLABS_VOICE_ID || "EXAVITQu4vr4xnSDxMaL";
  try {
    const upstream = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${voiceId}`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "xi-api-key": apiKey,
        Accept: "audio/mpeg",
      },
      body: JSON.stringify({
        text: text.slice(0, 400),
        model_id: "eleven_multilingual_v2",
        voice_settings: { stability: 0.5, similarity_boost: 0.75 },
      }),
      signal: AbortSignal.timeout(12000),
    });

    if (!upstream.ok) {
      return res.status(502).json({ fallback: true, reason: `ElevenLabs HTTP ${upstream.status}` });
    }

    const buffer = Buffer.from(await upstream.arrayBuffer());
    res.setHeader("Content-Type", "audio/mpeg");
    return res.send(buffer);
  } catch {
    return res.status(502).json({ fallback: true, reason: "ElevenLabs request failed." });
  }
});

// -----------------------------------------
// 4c. CONVERSATIONAL AI COACH & FORM FEEDBACK
// -----------------------------------------

function buildLocalChatFallback(message, context) {
  const lower = message.toLowerCase();
  const lang = String(context?.language || "English");
  const equipment = Array.isArray(context?.equipment) ? context.equipment : [];
  const hasDumbbells = equipment.some((e) => String(e).toLowerCase().includes("dumbbell"));

  if (lower.includes("push") && (lower.includes("can't") || lower.includes("cannot") || lower.includes("alternative") || lower.includes("replace"))) {
    return {
      reply:
        lang === "Hindi"
          ? "कोई बात नहीं! पुश-अप्स की जगह आप ग्लूट ब्रिज या वॉल सिट कर सकते हैं ताकि शरीर पर सुरक्षित लोड आए।"
          : "No problem at all! Let's swap Push-ups for Glute Bridge (or Wall Push-ups) so you build strength safely without wrist or shoulder strain.",
      action: "substitute_exercise",
      substituteExercise: {
        name: "Glute Bridge",
        sets: 3,
        reps: "12",
        instructions: "Lie on your back with knees bent, press through heels to lift hips, squeeze glutes, and lower slowly.",
        restSeconds: 30,
      },
    };
  }

  if (lower.includes("15 min") || lower.includes("short") || lower.includes("exam") || lower.includes("busy")) {
    return {
      reply:
        lang === "Hindi"
          ? "समझ गया! मैंने आपके समय और रिकवरी के अनुसार 15 मिनट का छोटा, असरदार सेशन तैयार करने का सुझाव दिया है।"
          : "Got it! Let's keep it focused and sustainable with a 15-minute adaptive session tailored to your current schedule.",
      action: "generate_workout",
      suggestedWorkoutParams: {
        minutes: 15,
        energy: lower.includes("exam") || lower.includes("tired") ? "low" : "moderate",
        soreness: lower.includes("sore") ? "moderate" : "none",
      },
    };
  }

  if (lower.includes("sore") || lower.includes("pain") || lower.includes("tired")) {
    return {
      reply:
        "Recovery matters just as much as training. If you're feeling sore, let's switch to a low-intensity mobility and recovery session—never push through sharp pain.",
      action: "generate_workout",
      suggestedWorkoutParams: {
        minutes: 15,
        energy: "low",
        soreness: "heavy",
      },
    };
  }

  return {
    reply: `I'm here with you! Based on your ${context?.goal || "fitness"} goal and ${
      hasDumbbells ? "dumbbells + bodyweight" : "bodyweight-only"
    } setup, focus on controlled reps and steady breathing. Ask me to adjust workout duration, swap an exercise, or explain your progress anytime.`,
    action: "none",
  };
}

app.post("/api/coach/chat", async (req, res) => {
  const message = typeof req.body?.message === "string" ? req.body.message.trim() : "";
  if (!message) {
    return res.status(400).json({ error: "Message is required." });
  }

  const context = req.body?.context && typeof req.body.context === "object" ? req.body.context : {};
  const history = Array.isArray(req.body?.history) ? req.body.history.slice(-6) : [];

  const prompt = `
You are FITADAPT's conversational AI fitness companion.
COACH PERSONALITY: ${context.personality || "Supportive bestie"}
COACH LANGUAGE: ${context.language || "English"} (Respond naturally in this language! Use natural Hinglish if Hinglish is selected.)

USER CONTEXT (verified backend/app data — do NOT invent stats):
${JSON.stringify(context, null, 2)}

RECENT CHAT:
${JSON.stringify(history)}

USER MESSAGE:
"${message}"

SAFETY & GROUNDING RULES:
- Never diagnose injuries or diseases, and never claim BMI is a medical diagnosis.
- Never recommend exercising through sharp pain.
- Never recommend equipment not listed in context.equipment (empty = bodyweight only).
- Never invent workout statistics not present in context.

Return ONLY valid JSON:
{
  "reply": "Natural, concise, encouraging response in the selected language and personality",
  "action": "none | generate_workout | substitute_exercise",
  "suggestedWorkoutParams": { "minutes": 15, "energy": "low|moderate|high", "soreness": "none|light|moderate|heavy" },
  "substituteExercise": { "name": "Exercise name", "sets": 3, "reps": "10", "instructions": "Clear instructions", "restSeconds": 30 }
}
`;

  try {
    const aiResult = await generateStructuredJson(prompt, (obj) => {
      if (!obj || typeof obj.reply !== "string" || !obj.reply.trim()) {
        throw new Error("Invalid coach chat response.");
      }
      return obj;
    });

    return res.json({
      ...aiResult.data,
      source: aiResult.source,
      model: aiResult.model,
    });
  } catch {
    const fallback = buildLocalChatFallback(message, context);
    return res.json({
      ...fallback,
      source: "local-fallback",
    });
  }
});

app.post("/api/coach/form-feedback", async (req, res) => {
  const event = req.body;
  if (!event || typeof event.exerciseName !== "string" || typeof event.detectedIssue !== "string") {
    return res.status(400).json({ error: "exerciseName and detectedIssue are required." });
  }

  const language = String(event.language || "English");
  const personality = String(event.personality || "Supportive bestie");

  const prompt = `
You are FITADAPT's real-time AI workout coach.
COACH PERSONALITY: ${personality}
COACH LANGUAGE: ${language} (Write naturally in this language!)

A local MediaPipe computer-vision check detected ONLY this validated observation:
- Exercise: ${event.exerciseName}
- Movement phase: ${event.movementPhase || "active"}
- Detected issue: ${event.detectedIssue}
- Severity: ${event.issueSeverity || "form"}
- Reps completed: ${Number(event.reps) || 0}

RULES:
- Rewrite the detected issue into ONE short, natural, spoken coaching cue (max 18 words) matching the personality and language.
- Do NOT invent any other posture error that was not detected.
- Preserve safety first. No body-shaming.

Return ONLY valid JSON:
{ "cue": "Short spoken coaching message" }
`;

  try {
    const aiResult = await generateStructuredJson(prompt, (obj) => {
      if (!obj || typeof obj.cue !== "string" || !obj.cue.trim()) {
        throw new Error("Invalid form-feedback response.");
      }
      return obj;
    });
    return res.json({ cue: aiResult.data.cue.trim(), source: aiResult.source });
  } catch {
    return res.json({ cue: event.detectedIssue, source: "local-fallback" });
  }
});

app.post("/api/coach/weekly-report", async (req, res) => {
  const stats = req.body?.stats;
  if (!stats || typeof stats !== "object") {
    return res.status(400).json({ error: "stats object is required." });
  }

  const language = String(req.body?.language || "English");
  const personality = String(req.body?.personality || "Supportive bestie");

  const prompt = `
You are FITADAPT's AI fitness coach writing a concise weekly report.
COACH PERSONALITY: ${personality}
COACH LANGUAGE: ${language}

ACTUAL RECORDED STATS (use ONLY these numbers, never invent calories or extra workouts):
${JSON.stringify(stats, null, 2)}

Return ONLY valid JSON:
{
  "summary": "2-3 sentence encouraging summary grounded in the actual numbers",
  "nextWeekGoal": "1 realistic, specific goal for next week"
}
`;

  try {
    const aiResult = await generateStructuredJson(prompt, (obj) => {
      if (!obj || typeof obj.summary !== "string") {
        throw new Error("Invalid weekly report response.");
      }
      return obj;
    });
    return res.json({ ...aiResult.data, source: aiResult.source });
  } catch {
    return res.json({
      summary: `You completed ${stats.completedCount ?? 0} workouts totaling ${
        stats.totalMinutes ?? 0
      } active minutes (${stats.completionRate ?? 0}% consistency). Keep building steady momentum!`,
      nextWeekGoal: "Aim for consistent, form-focused sessions on your scheduled days.",
      source: "local-fallback",
    });
  }
});

// -----------------------------------------
// 5. START SERVER
// -----------------------------------------

app.listen(PORT, () => {
  console.log(
    `FITADAPT backend running at http://localhost:${PORT}`
  );
});
