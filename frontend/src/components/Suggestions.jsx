import React from 'react';
import './Suggestions.css';

const icons = ['🎯', '📚', '🛠️', '💡', '🚀', '⚡'];

export default function Suggestions({ suggestions }) {
  if (!suggestions || suggestions.length === 0) return null;

  return (
    <div className="suggestions-section card">
      <div className="suggestions-header">
        <div className="suggestions-title-row">
          <span className="suggestions-icon">💡</span>
          <h2 className="suggestions-title">Improvement Suggestions</h2>
        </div>
        <p className="suggestions-subtitle">
          Actionable steps to boost your match score
        </p>
      </div>
      <div className="suggestions-grid">
        {suggestions.map((suggestion, i) => (
          <div key={i} className="suggestion-card" style={{ animationDelay: `${i * 80}ms` }}>
            <div className="suggestion-num">{String(i + 1).padStart(2, '0')}</div>
            <div className="suggestion-body">
              <span className="suggestion-icon-wrap">{icons[i % icons.length]}</span>
              <p className="suggestion-text">{suggestion}</p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
