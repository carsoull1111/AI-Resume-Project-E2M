import express from 'express';
import cors from 'cors';
import multer from 'multer';
import dotenv from 'dotenv';
import { spawn } from 'child_process';
import { createRequire } from 'module';
import path from 'path';
import { fileURLToPath } from 'url';
import { extractTextFromPdf } from './pdfParser.js';

dotenv.config();

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors({ origin: 'http://localhost:5173' })); //Middleware
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));


const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    if (file.mimetype === 'application/pdf') cb(null, true);
    else cb(new Error('Only PDF files are accepted'), false);
  },
});
console.log(multer,"the file uploader")
// ── Python subprocess helper ───────────────────────────────────────────────────
/**
 * Call analyzer.py with base64-encoded resume + JD text.
 * Python reads them from argv, calls Groq, and prints JSON to stdout.
 * Node captures stdout and parses it.
 *
 * @param {string} resumeText
 * @param {string} jdText
 * @returns {Promise<Object>} Parsed JSON result from Python
 */
function runPythonAnalyzer(resumeText, jdText) {
  return new Promise((resolve, reject) => {
    // Encode as base64 to safely pass multiline strings via argv
    const resumeB64 = Buffer.from(resumeText, 'utf8').toString('base64');
    const jdB64     = Buffer.from(jdText,     'utf8').toString('base64');

    const scriptPath = path.join(__dirname, 'analyzer.py');

    // Use the same Python executable that's on PATH
    const pythonCmd = process.platform === 'win32' ? 'python' : 'python3';

    console.log(`[Python] Spawning: ${pythonCmd} analyzer.py`);

    const child = spawn(pythonCmd, [scriptPath, resumeB64, jdB64], {
      cwd: __dirname,
      env: { ...process.env },   // pass GROQ_API_KEY through
    });

    let stdout = '';
    let stderr = '';

    child.stdout.on('data', (chunk) => { stdout += chunk.toString(); });
    child.stderr.on('data', (chunk) => { stderr += chunk.toString(); });

    child.on('close', (code) => {
      if (stderr) console.error('[Python stderr]', stderr);

      const raw = stdout.trim();
      if (!raw) {
        return reject(new Error(`Python analyzer produced no output. Exit code: ${code}`));
      }

      let parsed;
      try {
        parsed = JSON.parse(raw);
      } catch {
        return reject(new Error(`Python analyzer output is not valid JSON: ${raw.slice(0, 200)}`));
      }

      // If Python signalled an error via {"error": "..."}
      if (parsed.error) {
        return reject(new Error(parsed.error));
      }

      resolve(parsed);
    });

    child.on('error', (err) => {
      reject(new Error(`Failed to start Python process: ${err.message}`));
    });
  });
}

app.get('/api/health', (req, res) => {
  res.json({
    status: 'ok',
    model:  'llama-3.3-70b-versatile',
    engine: 'Python (Groq SDK) via Node.js subprocess',
  });
  console.log("req",req)

});

// Main analysis endpoint
app.post(
  '/api/analyze',
  upload.fields([
    { name: 'resume_file', maxCount: 1 },
    { name: 'jd_file',     maxCount: 1 },
  ]),
  async (req, res) => {
    try {
      console.log('--- Incoming Request ---');
      console.log('req.body:', req.body);
      console.log('req.files:', req.files ? Object.keys(req.files) : 'none');
      
      let resumeText = req.body.resume_text?.trim() || '';
      let jdText     = req.body.jd_text?.trim()     || '';

      // ── PDF text extraction (stays in Node with pdf-parse) ─────────────────
      if (req.files?.resume_file?.[0]) {
        console.log('[Node] Extracting text from resume PDF…');
        resumeText = await extractTextFromPdf(req.files.resume_file[0].buffer);
      }
      if (req.files?.jd_file?.[0]) {
        console.log('[Node] Extracting text from JD PDF…');
        jdText = await extractTextFromPdf(req.files.jd_file[0].buffer);
      }

      // ── Validation
      if (req.files?.resume_file && !resumeText) return res.status(400).json({ error: 'Could not extract text from the Resume PDF. It might be an image-based scan.' });
      if (req.files?.jd_file && !jdText)         return res.status(400).json({ error: 'Could not extract text from the JD PDF. It might be an image-based scan.' });
      
      if (!resumeText)          return res.status(400).json({ error: 'Resume text or PDF is required.' });
      if (!jdText)              return res.status(400).json({ error: 'Job description text or PDF is required.' });
      if (resumeText.length < 50) return res.status(400).json({ error: 'Resume is too short. Please provide a complete resume.' });
      if (jdText.length < 30)   return res.status(400).json({ error: 'Job description is too short.' });

      // ── Hand off to Python for LLM analysis ────────────────────────────────
      console.log('[Node] Handing off to Python analyzer (Groq)…');
      const result = await runPythonAnalyzer(resumeText, jdText);
      console.log(`[Node] Python returned score: ${result.score}`);

      res.json(result);
    } catch (err) {
      console.error('[/api/analyze] Error:', err.message);
      const status = err.message.includes('GROQ_API_KEY') ? 503 : 500;
      res.status(status).json({ error: err.message });
    }
  }
);

// ── Global error handler ───────────────────────────────────────────────────────
app.use((err, req, res, next) => {
  console.error('[Global Error]', err.message);
  res.status(500).json({ error: err.message });
});

app.listen(PORT, () => {
  console.log(`\n🚀 ResumeAI backend (Node → Python) at http://localhost:${PORT}`);
  console.log(`🐍 LLM analysis: Python analyzer.py using Groq SDK`);
  console.log(`📋 Health: http://localhost:${PORT}/api/health\n`);
});
