#!/usr/bin/env python3

import sys
import json
import base64
import os
import re
from pathlib import Path

# ── Load .env manually (no pydantic, pure stdlib + python-dotenv) ─────────────
try:
    from dotenv import load_dotenv
    env_path = Path(__file__).parent / ".env"
    load_dotenv(dotenv_path=env_path)
except ImportError:
    # Fallback: parse .env manually
    env_path = Path(__file__).parent / ".env"
    if env_path.exists():
        for line in env_path.read_text().splitlines():
            line = line.strip()
            if line and not line.startswith("#") and "=" in line:
                k, v = line.split("=", 1)
                os.environ.setdefault(k.strip(), v.strip())

from groq import Groq

# ── Constants ─────────────────────────────────────────────────────────────────

SYSTEM_PROMPT = """You are an expert ATS (Applicant Tracking System) and senior technical recruiter with 15+ years of experience at top tech companies.
Your task is to deeply analyze a resume against a job description and provide a precise, realistic assessment.

CORE RULES:
- Be strict and realistic. Do NOT inflate scores to make candidates feel good.
- Use SEMANTIC understanding — match concepts, not just keywords:
  * "Node.js" = "NodeJS" = "Node" (same technology)
  * "Machine Learning" = "ML" = "deep learning experience" (related domain)
  * "REST APIs" matches "RESTful services", "API development"
  * "Agile" matches "Scrum", "Kanban", "sprint-based development"
  * "B.E. CS" = "B.Tech CSE" = "BS Computer Science" (equivalent degrees)
  * "React" experience implies some "JavaScript" knowledge
- PROFICIENCY LEVELS matter:
  * "Familiar with X" or "exposure to X" is NOT the same as "proficient in X" or "3+ years of X"
  * Penalize claims that seem unsubstantiated (no projects, no experience backing them up)
- EXPERIENCE GAPS are serious:
  * JD requires 3+ years, candidate has 1 year → 10-15 point penalty
  * JD requires senior-level, resume shows junior patterns → significant penalty
- NUMERICAL THRESHOLDS are strict:
  * JD requires CGPA > 9.0, candidate has 8.3 → mismatch, penalty
  * JD requires 5+ years, candidate has 3 → mismatch, penalty
- MISSING must-have skills: each costs 7-10 points
- Score > 90 ONLY if ALL must-have skills are genuinely present and well-demonstrated

SCORING FORMULA (follow exactly):
  - Must-have skills score = (matched_must_have / total_must_have) * 70
  - Nice-to-have score = (matched_nice_to_have / total_nice_to_have) * 30
  - Apply penalties for experience gaps, proficiency mismatches, CGPA/GPA requirements
  - Final score = must-have score + nice-to-have score - penalties (clamped 0-100)

Always respond with ONLY valid JSON — no markdown, no code fences, no extra text."""

MAX_INPUT_CHARS = 8000  # Increased to avoid truncating important resume/JD content


def preprocess(text: str, label: str) -> str:
    """Clean and truncate text before sending to LLM."""
    # Collapse excessive whitespace / blank lines
    text = re.sub(r'\n{3,}', '\n\n', text).strip()
    if len(text) > MAX_INPUT_CHARS:
        print(f"[analyzer] {label} truncated from {len(text)} to {MAX_INPUT_CHARS} chars", file=sys.stderr)
        text = text[:MAX_INPUT_CHARS] + "\n...[truncated]"
    return text


def build_user_prompt(resume_text: str, jd_text: str) -> str:
    # Preprocess both inputs before injecting into prompt
    resume_clean = preprocess(resume_text, "Resume")
    jd_clean     = preprocess(jd_text, "JD")

    return f"""Perform a deep ATS analysis of the resume against the job description.

=== JOB DESCRIPTION ===
{jd_clean}

=== RESUME ===
{resume_clean}

=== ANALYSIS STEPS ===

STEP 1 — EXTRACT JD REQUIREMENTS:
  a) List every MUST-HAVE requirement (required/mandatory skills, tools, experience, education)
  b) List every NICE-TO-HAVE requirement (preferred/bonus/plus items)
  c) Note any numerical thresholds (years of experience, GPA/CGPA cutoffs, etc.)

STEP 2 — DEEP SEMANTIC MATCHING (do NOT just match keywords):
  - Match concepts and equivalents:
    * Technology aliases: "Node.js" = "NodeJS", "Postgres" = "PostgreSQL", "K8s" = "Kubernetes"
    * Domain equivalents: "ML" = "Machine Learning" = "AI/ML experience"
    * Degree variants: "B.E." = "B.Tech" = "BS" = "Bachelor's" (all equivalent)
    * Framework families: React experience implies JavaScript proficiency
  - Check PROFICIENCY DEPTH — "worked with X once" ≠ "3 years of X"
  - Check EXPERIENCE LEVEL — does resume seniority match JD seniority?
  - Check NUMERICAL REQUIREMENTS strictly (GPA, years, team size, etc.)

STEP 3 — COMPUTE SCORE:
  must_have_score = (count of matched must-haves / total must-haves) * 70
  nice_score = (count of matched nice-to-haves / total nice-to-haves) * 30
  penalties:
    - Each experience level mismatch (e.g., junior applying for senior): -10 to -15
    - Each failed numerical threshold (e.g., GPA 8.3 when 9.0 required): -8 to -12
    - Skills claimed without evidence in resume: -3 to -5 per skill
  final_score = must_have_score + nice_score - sum(penalties), clamped to [0, 100]

SCORING CALIBRATION EXAMPLES:
  - 9/10 must-have matched, 4/5 nice-to-have, no penalties → ≈87
  - 6/10 must-have matched, 2/5 nice-to-have → ≈54
  - 10/10 must-have, 5/5 nice-to-have, all evidence present → ≈97
  - 3/10 must-have, 0/5 nice-to-have → ≈21

STEP 4 — NARRATIVE:
  Write 3 sentences: (1) overall fit summary, (2) strongest matches, (3) critical gaps

STEP 5 — SUGGESTIONS (3-5 specific, actionable):
  Focus on highest-impact changes to improve ATS score — what to ADD, REPHRASE, or QUANTIFY

Return ONLY this JSON object (no markdown fences, no extra text):
{{
  "score": <integer 0-100>,
  "grade": "<A+|A|A-|B+|B|B-|C+|C|C-|D|F>",
  "score_breakdown": {{
    "must_have_score": <float, max 70>,
    "nice_to_have_score": <float, max 30>,
    "penalties": <float, negative number or 0>,
    "total_must_have": <int>,
    "matched_must_have": <int>,
    "total_nice_to_have": <int>,
    "matched_nice_to_have": <int>
  }},
  "matched_skills": ["skill1", "skill2"],
  "missing_skills": ["skill1", "skill2"],
  "nice_to_have_present": ["skill1"],
  "nice_to_have_missing": ["skill1"],
  "experience_match": "<Strong|Moderate|Weak|Mismatch>",
  "narrative": "<3 sentence explanation — overall fit, top matches, critical gaps>",
  "suggestions": ["Specific actionable suggestion 1", "Specific actionable suggestion 2"]
}}"""


def analyze(resume_text: str, jd_text: str) -> dict:
    """Call Groq LLM and return structured analysis as a dict."""
    api_key = os.environ.get("GROQ_API_KEY", "")
    if not api_key or api_key == "your_groq_api_key_here":
        raise ValueError(
            "GROQ_API_KEY is not configured. "
            "Please add it to backend/.env"
        )

    client = Groq(api_key=api_key)

    completion = client.chat.completions.create(
        model="llama-3.3-70b-versatile",
        messages=[
            {"role": "system", "content": SYSTEM_PROMPT},
            {"role": "user",   "content": build_user_prompt(resume_text, jd_text)},
        ],
        temperature=0.2,   # lower = more consistent, deterministic scoring
        max_tokens=1500,
        response_format={"type": "json_object"},
    )

    raw = completion.choices[0].message.content or ""
    if not raw.strip():
        raise ValueError("Empty response from Groq API")

    raw_clean = re.sub(r"```(?:json)?", "", raw).strip()
    try:
        result = json.loads(raw_clean)
    except json.JSONDecodeError:
        m = re.search(r"\{[\s\S]*\}", raw_clean)
        if m:
            result = json.loads(m.group())
        else:
            raise ValueError(f"Could not parse Groq response as JSON.\nRaw: {raw[:300]}")

    # Clamp score 0-100
    result["score"] = max(0, min(100, round(result.get("score", 0))))

    result.setdefault("score_breakdown", {})
    result.setdefault("matched_skills", [])
    result.setdefault("missing_skills", [])
    result.setdefault("nice_to_have_present", [])
    result.setdefault("nice_to_have_missing", [])
    result.setdefault("experience_match", "Unknown")
    result.setdefault("narrative", "")
    result.setdefault("suggestions", [])

    return result

def main():
    if len(sys.argv) < 3:
        error = {"error": "Usage: python analyzer.py <resume_b64> <jd_b64>"}
        print(json.dumps(error))
        sys.exit(1)

    try:
        resume_text = base64.b64decode(sys.argv[1]).decode("utf-8")
        jd_text     = base64.b64decode(sys.argv[2]).decode("utf-8")
    except Exception as e:
        error = {"error": f"Failed to decode arguments: {e}"}
        print(json.dumps(error))
        sys.exit(1)

    try:
        result = analyze(resume_text, jd_text)
        print(json.dumps(result))           
        sys.exit(0)
    except Exception as e:
        error = {"error": str(e)}
        print(json.dumps(error))
        sys.exit(1)


if __name__ == "__main__":
    main()
