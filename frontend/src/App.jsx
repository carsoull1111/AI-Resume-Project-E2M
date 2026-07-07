import React, { useState } from 'react';
import axios from 'axios';
import InputPanel from './components/InputPanel';
import ScoreRing from './components/ScoreRing';
import SkillChips from './components/SkillChips';
import Narrative from './components/Narrative';
import Suggestions from './components/Suggestions';
import ProgressBar, { useProgressBar } from './components/ProgressBar';
import './App.css';

export default function App() {
  const [resumeText, setResumeText] = useState('');
  const [jdText, setJdText]         = useState('');
  const [resumeFile, setResumeFile] = useState(null);
  const [jdFile, setJdFile]         = useState(null);
  const [result, setResult]         = useState(null);
  const [loading, setLoading]       = useState(false);
  const [error, setError]           = useState('');

  const progressBar = useProgressBar();

  const handleAnalyze = async () => {
    if (!resumeText && !resumeFile) {
      setError('Please provide your resume (text or PDF).');
      return;
    }
    if (!jdText && !jdFile) {
      setError('Please provide the job description (text or PDF).');
      return;
    }

    setError('');
    setResult(null);
    setLoading(true);
    progressBar.start();       // ← kick off progress animation

    try {
      const formData = new FormData();
      if (resumeFile) formData.append('resume_file', resumeFile);
      else            formData.append('resume_text', resumeText);
      if (jdFile)     formData.append('jd_file', jdFile);
      else            formData.append('jd_text', jdText);

      const { data } = await axios.post('/api/analyze', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
       console.log("result==>>", data) 

      progressBar.complete();  
      setResult(data);

      setTimeout(() => {
        document.getElementById('results')?.scrollIntoView({ behavior: 'smooth' });
      }, 150);
    } catch (err) {
      console.log("error==>>", err)
      progressBar.reset();
      const msg = err.response?.data?.error || err.message || 'Something went wrong.';
      setError(msg);
    } finally {
      setLoading(false);
    }
  };

  const handleReset = () => {
    setResult(null);
    setError('');
    setResumeText('');
    setJdText('');
    setResumeFile(null);
    setJdFile(null);
    progressBar.reset();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="app">
      {/* Header */}
      <header className="header">
        <div className="header-inner">
          <div className="logo">
            <span className="logo-icon">📄</span>
            ResumeAI
          </div>
          <div className="header-badge">
            <span className="badge-dot" />
            Groq · llama-3.3-70b
          </div>
        </div>
      </header>

      <main className="main">
        <section className="hero">
          <h1 className="hero-title">
            Resume <span>Match Scorer</span>
          </h1>
          <p className="hero-subtitle">
            Paste your resume and job description — AI will score the match,
            highlight skill gaps, and suggest improvements.
          </p>
        </section>

        <section className="input-section">
          <InputPanel
            resumeText={resumeText} setResumeText={setResumeText}
            resumeFile={resumeFile} setResumeFile={setResumeFile}
            jdText={jdText}         setJdText={setJdText}
            jdFile={jdFile}         setJdFile={setJdFile}
          />

          {error && (
            <div className="error-banner" role="alert">
              ⚠️ {error}
            </div>
          )}

          <ProgressBar progress={progressBar.progress} visible={progressBar.visible} />

          <div className="analyze-row">
            <button
              id="analyze-btn"
              className="analyze-btn"
              onClick={handleAnalyze}
              disabled={loading}
            >
              {loading
                ? <><span className="spinner" /> Analyzing…</>
                : <>🔍 Analyze Match</>
              }
            </button>

            {result && (
              <button className="reset-btn" onClick={handleReset}>
                ↺ Start Over
              </button>
            )}
          </div>
        </section>

        {/* Results */}
        {result && (
          <section id="results" className="results-section">
            <div className="results-header">
              <h2 className="results-title">Analysis Results</h2>
              <p className="results-subtitle">Here's how your resume stacks up against the job description</p>
            </div>

            <div className="score-narrative-row">
              <ScoreRing score={result.score} grade={result.grade} breakdown={result.score_breakdown} experienceMatch={result.experience_match} />
              <Narrative narrative={result.narrative} />
            </div>

            <SkillChips
              matched={result.matched_skills || []}
              missing={result.missing_skills || []}
              nicePresentList={result.nice_to_have_present || []}
              niceMissingList={result.nice_to_have_missing || []}
            />

            <Suggestions suggestions={result.suggestions || []} />
          </section>
        )}
      </main>

      <footer className="footer">
        ResumeAI · Powered by Groq llama-3.3-70b · React + Node.js + Python
      </footer>
    </div>
  );
}
