import React, { useEffect, useState } from 'react';
import './ScoreRing.css';

function getScoreColor(score) {
  if (score >= 75) return { stroke: '#16a34a', label: 'Excellent' };
  if (score >= 50) return { stroke: '#d97706', label: 'Good' };
  if (score >= 30) return { stroke: '#ea580c', label: 'Fair' };
  return { stroke: '#dc2626', label: 'Low' };
}

const expMatchColors = {
  Strong:   { bg: '#dcfce7', text: '#15803d', border: '#86efac' },
  Moderate: { bg: '#fef9c3', text: '#854d0e', border: '#fde047' },
  Weak:     { bg: '#ffedd5', text: '#9a3412', border: '#fdba74' },
  Mismatch: { bg: '#fee2e2', text: '#991b1b', border: '#fca5a5' },
  Unknown:  { bg: '#f3f4f6', text: '#4b5563', border: '#d1d5db' },
};

export default function ScoreRing({ score, grade, breakdown, experienceMatch }) {
  const [animated, setAnimated] = useState(0);
  const size = 180;
  const stroke = 12;
  const radius = (size - stroke) / 2;
  const circ = 2 * Math.PI * radius;
  const colors = getScoreColor(score);
  const expColors = expMatchColors[experienceMatch] || expMatchColors.Unknown;

  useEffect(() => {
    setAnimated(0);
    const duration = 1200;
    const start = performance.now();
    const run = (now) => {
      const p = Math.min((now - start) / duration, 1);
      const eased = 1 - Math.pow(1 - p, 3);
      setAnimated(Math.round(eased * score));
      if (p < 1) requestAnimationFrame(run);
    };
    requestAnimationFrame(run);
  }, [score]);

  const offset = circ - (animated / 100) * circ;

  const mustHavePct = breakdown?.total_must_have > 0
    ? Math.round((breakdown.matched_must_have / breakdown.total_must_have) * 100)
    : null;
  const nicePct = breakdown?.total_nice_to_have > 0
    ? Math.round((breakdown.matched_nice_to_have / breakdown.total_nice_to_have) * 100)
    : null;

  return (
    <div className="score-ring-wrapper">
      <div className="score-ring-inner">
        <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="score-svg">
          {/* Track */}
          <circle
            cx={size / 2} cy={size / 2} r={radius}
            fill="none" stroke="#e5e7eb" strokeWidth={stroke}
          />
          {/* Progress */}
          <circle
            cx={size / 2} cy={size / 2} r={radius}
            fill="none"
            stroke={colors.stroke}
            strokeWidth={stroke}
            strokeLinecap="round"
            strokeDasharray={circ}
            strokeDashoffset={offset}
            transform={`rotate(-90 ${size / 2} ${size / 2})`}
            style={{ transition: 'stroke-dashoffset 0.05s linear' }}
          />
        </svg>

        <div className="score-center">
          <div className="score-number">{animated}</div>
          <div className="score-label">/ 100</div>
        </div>
      </div>

      <div className="score-meta">
        <div className="score-grade" style={{ color: colors.stroke }}>Grade: {grade}</div>
        <div className="score-quality">{colors.label} Match</div>

        {/* Experience match badge */}
        {experienceMatch && experienceMatch !== 'Unknown' && (
          <div
            className="exp-match-badge"
            style={{ background: expColors.bg, color: expColors.text, borderColor: expColors.border }}
          >
            Experience: {experienceMatch}
          </div>
        )}
      </div>

      {/* Score breakdown bars */}
      {breakdown && (mustHavePct !== null || nicePct !== null) && (
        <div className="score-breakdown">
          {mustHavePct !== null && (
            <div className="breakdown-row">
              <span className="breakdown-label">Must-have</span>
              <div className="breakdown-bar-track">
                <div
                  className="breakdown-bar must-have"
                  style={{ width: `${mustHavePct}%` }}
                />
              </div>
              <span className="breakdown-pct">{breakdown.matched_must_have}/{breakdown.total_must_have}</span>
            </div>
          )}
          {nicePct !== null && (
            <div className="breakdown-row">
              <span className="breakdown-label">Nice-to-have</span>
              <div className="breakdown-bar-track">
                <div
                  className="breakdown-bar nice-to-have"
                  style={{ width: `${nicePct}%` }}
                />
              </div>
              <span className="breakdown-pct">{breakdown.matched_nice_to_have}/{breakdown.total_nice_to_have}</span>
            </div>
          )}
          {breakdown.penalties < 0 && (
            <div className="breakdown-penalty">
              ⚠ Penalties applied: {Math.abs(breakdown.penalties)} pts
            </div>
          )}
        </div>
      )}
    </div>
  );
}
