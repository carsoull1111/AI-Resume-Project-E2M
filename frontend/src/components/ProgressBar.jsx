import React, { useState, useRef } from 'react';
import './ProgressBar.css';

/**
 * Simulated progress bar.
 * - Animates from 0 → ~88% while loading (fake steps every interval)
 * - Call `complete()` to jump to 100% and then hide
 */
export function useProgressBar() {
  const [progress, setProgress] = useState(0);
  const [visible, setVisible]   = useState(false);
  const timerRef = useRef(null);

  const start = () => {
    setProgress(0);
    setVisible(true);
    let current = 0;

    // Simulate incremental progress: fast at first, slows near 88%
    timerRef.current = setInterval(() => {
      current += Math.random() * 6 + 2;          // +2…8% each tick
      const capped = Math.min(current, 88);
      setProgress(capped);
      if (capped >= 88) clearInterval(timerRef.current);
    }, 350);
  };

  const complete = () => {
    clearInterval(timerRef.current);
    setProgress(100);
    setTimeout(() => {
      setVisible(false);
      setProgress(0);
    }, 600);
  };

  const reset = () => {
    clearInterval(timerRef.current);
    setVisible(false);
    setProgress(0);
  };

  return { progress, visible, start, complete, reset };
}

export default function ProgressBar({ progress, visible }) {
  if (!visible) return null;

  return (
    <div className="progress-wrap">
      <div className="progress-top">
        <span className="progress-label">Analyzing with AI…</span>
        <span className="progress-pct">{Math.round(progress)}%</span>
      </div>
      <div className="progress-track">
        <div
          className="progress-fill"
          style={{ width: `${progress}%` }}
        />
      </div>
      <div className="progress-steps">
        <Step done={progress >= 20} label="Extracting skills" />
        <Step done={progress >= 50} label="Computing match" />
        <Step done={progress >= 75} label="Generating insights" />
      </div>
    </div>
  );
}

function Step({ done, label }) {
  return (
    <span className={`progress-step ${done ? 'done' : ''}`}>
      {done ? '✓' : '○'} {label}
    </span>
  );
}
