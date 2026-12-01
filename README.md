# FITADAPT — Your Fitness Era. Your Rules. 💪

**Fitness that adapts to your life, not the other way around.**

FITADAPT is an AI-powered fitness companion designed for students and young professionals who want to build healthier habits but struggle with busy schedules, limited equipment, motivation, or gym anxiety.

Instead of following rigid workout plans, FITADAPT helps users discover routines that fit their goals, fitness levels, available time, and daily readiness.

## ✨ Key Features

- **Personalised Onboarding:** Collects fitness goals, experience level, available workout time, equipment, and limitations.
- **AI-Powered Workout Generation:** Uses Google's Gemini API to generate workouts based on individual user preferences.
- **Smart Fallback System:** Provides locally generated workouts when the AI service is unavailable.
- **Personalised Dashboard:** Displays activity, weekly workout plans, streaks, XP, and progress.
- **Interactive Workout Player:** Provides exercise instructions, timers, and workout controls.
- **Exercise Demonstrations:** Includes visual demonstrations for bodyweight squats and push-ups.
- **Live Camera Preview:** Allows users to view themselves while following exercise demonstrations.
- **Gamified Experience:** Uses XP, levels, streaks, and achievements to encourage consistency.

## 🛠️ Tech Stack

| Category | Technologies |
|---|---|
| Frontend | React, TypeScript, Vite |
| Styling | Tailwind CSS |
| Backend | Node.js, Express.js |
| AI Integration | Google Gemini API |
| Icons | Lucide React |
| Development Tools | VS Code, Git, GitHub |

## 🏗️ Project Structure

```text
FITADAPT/
│
├── backend/
│   ├── app/
│   ├── tests/
│   ├── server.js
│   └── package.json
│
├── public/
│   └── exercises/
│       ├── squat.gif
│       └── pushup.gif
│
├── src/
│   ├── components/
│   ├── context/
│   ├── lib/
│   ├── pages/
│   └── types/
│
├── .gitignore
├── index.html
├── package.json
└── README.md
```

*The structure above highlights the main project directories; individual files may vary.*

## 🚀 Getting Started

### 1. Clone the repository

```bash
git clone https://github.com/sahnianushka1-a11y/fitadaptfinal.git
```

### 2. Navigate to the project

```bash
cd fitadaptfinal
```

### 3. Install frontend dependencies

```bash
npm install
```

### 4. Configure environment variables

Create a `.env` file inside the `backend` folder:

```env
GEMINI_API_KEY=your_gemini_api_key
OPENAI_API_KEY=optional_openai_api_key
GROQ_API_KEY=optional_groq_api_key
ELEVENLABS_API_KEY=optional_elevenlabs_api_key
PORT=8787
```

Optional model overrides: `GEMINI_MODEL`, `OPENAI_MODEL`, `GROQ_MODEL`, `ELEVENLABS_VOICE_ID`.
All AI keys are backend-only. Do not upload `.env` files to GitHub.

### 5. Install backend dependencies

```bash
cd backend
npm install
```

### 6. Start the backend

```bash
node server.js
```

### 7. Start the frontend

Open another terminal, navigate to the project root, and run:

```bash
npm run dev
```

Open the local URL displayed by Vite in your browser.

## 🔐 Privacy & Security

- API keys are stored in `backend/.env` and never exposed to the frontend.
- Real-time MediaPipe pose detection runs locally in your browser; raw webcam video is never uploaded to external AI APIs.
- Voice coaching uses ElevenLabs when configured on the backend and falls back seamlessly to browser `SpeechSynthesis`.

## 🌱 Future Improvements

- Real-time AI-based exercise posture analysis.
- Apple Health integration.
- Expanded exercise demonstration library.
- More advanced activity and recovery insights.
- Personalised long-term fitness recommendations.

## 🎯 Our Vision

We believe fitness shouldn't feel like another assignment on an already packed schedule.

FITADAPT makes fitness more accessible, flexible, and enjoyable by adapting workouts to real people and their real lives.

**Your fitness era. Your rules.**

---

**Built with ❤️ by Anushka Sahni**

## wHACKiest Commit Assistant

wHACKiest is a local, rule-based helper for classifying staged changes. It reads the staged diff and changed paths, suggests one of the supported commit prefixes, and asks you to choose when the evidence is ambiguous. It does not send repository data to an external service.

Enable the Git hooks once after cloning:

```bash
npm run whackiest:install-hooks
```

Stage changes and run `git commit` without `-m` to open your configured editor with an editable suggestion. Messages supplied with `-m` are left untouched, but the commit-msg hook still validates their prefix. To request a suggestion without committing, run `npm run whackiest:suggest`. The supported prefixes are `whack`, `unbreak`, `polish`, `brainwave`, `experiment`, `blueprint`, `scribble`, `tune`, and `checkpoint`.

Run the focused checks with `npm run test:whackiest`.

## Personalized README Generator

The local, rule-based README tool inspects repository manifests, documentation, relevant source files, and directory structure. It does not execute repository scripts or use an external AI service. Add verified project details to [docs/project-context.md](./docs/project-context.md) to guide its output.

```bash
npm run whackiest:analyze
npm run whackiest:readme:preview
npm run whackiest:readme
npm run test:whackiest:readme
```

The preview command does not write files. A normal generation adds or refreshes only the content between the `WHACKIEST:GENERATED` markers in this README; manually maintained content is preserved.

<!-- WHACKIEST:GENERATED:START -->

## Usage

- `npm --prefix backend run dev`
- `npm run dev`
- `npm run build`
- `npm run lint`
- `npm run preview`
- `npm run typecheck`
- `npm run whackiest:suggest`
- `npm run whackiest:install-hooks`
- `npm run test:whackiest`
- `npm run whackiest:analyze`
- `npm run whackiest:readme`
- `npm run whackiest:readme:preview`
- `npm run test:whackiest:readme`

<!-- WHACKIEST:GENERATED:END -->
