# ⚡ ResumeAI — AI Resume Scorer

An AI-powered tool that compares your resume against any job description using **Groq LLM** (llama-3.3-70b) and gives you:
- 📊 Match score (0–100) with animated ring
- ✅ / ❌ Matched & missing skills breakdown
- 🤖 AI narrative explanation
- 💡 Actionable improvement suggestions

**Stack**: React 18 + Vite · Node.js + Express · Groq API · pdf-parse

---

## 🚀 Quick Start

### 1. Get a Groq API Key (Free)
Go to [console.groq.com](https://console.groq.com), sign in, and create an API key.

### 2. Setup Backend
```bash
cd backend
npm install
cp .env.example .env
# Edit .env and paste your GROQ_API_KEY
npm run dev
```
Backend runs at: `http://localhost:5000`

### 3. Setup Frontend
```bash
cd frontend
npm install
npm run dev
```
Frontend runs at: `http://localhost:5173`

---

## 📁 Project Structure

```
Ai Resume/
├── backend/
│   ├── server.js        # Express app + routes
│   ├── analyzer.js      # Groq API integration
│   ├── pdfParser.js     # PDF → text extraction
│   ├── package.json
│   └── .env             # GROQ_API_KEY (create from .env.example)
└── frontend/
    ├── src/
    │   ├── App.jsx      # Main app
    │   ├── components/
    │   │   ├── InputPanel.jsx    # Resume + JD input
    │   │   ├── ScoreRing.jsx     # Animated score circle
    │   │   ├── SkillChips.jsx    # Skill badges
    │   │   ├── Narrative.jsx     # AI explanation
    │   │   └── Suggestions.jsx   # Improvement cards
    └── package.json
```

---

## 🔑 Environment Variables

| Variable | Description |
|----------|-------------|
| `GROQ_API_KEY` | Your Groq API key from console.groq.com |
| `PORT` | Backend port (default: 5000) |

---

## 📡 API

### `POST /api/analyze`
Accepts `multipart/form-data`:
| Field | Type | Description |
|-------|------|-------------|
| `resume_text` | string | Resume as plain text |
| `resume_file` | PDF | Resume as PDF upload |
| `jd_text` | string | Job description as plain text |
| `jd_file` | PDF | JD as PDF upload |

**Response:**
```json
{
  "score": 78,
  "grade": "B+",
  "matched_skills": ["Python", "REST APIs"],
  "missing_skills": ["Kubernetes", "Spark"],
  "nice_to_have_present": ["Docker"],
  "nice_to_have_missing": ["Redis"],
  "narrative": "Your resume aligns well with...",
  "suggestions": ["Add Kubernetes experience to your resume"]
}
```
