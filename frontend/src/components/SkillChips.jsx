import React from 'react';
import './SkillChips.css';

function ChipGroup({ title, icon, chips, variant }) {
  if (!chips || chips.length === 0) return null;
  return (
    <div className="chip-group">
      <div className="chip-group-header">
        <span className="chip-group-icon">{icon}</span>
        <h3 className="chip-group-title">{title}</h3>
        <span className={`chip-count ${variant}`}>{chips.length}</span>
      </div>
      <div className="chips-list">
        {chips.map((skill, i) => (
          <span key={i} className={`chip ${variant}`}>{skill}</span>
        ))}
      </div>
    </div>
  );
}

export default function SkillChips({ matched, missing, nicePresentList, niceMissingList }) {
  return (
    <div className="skill-chips-section card">
      <div className="skill-chips-header">
        <h2 className="skill-chips-title">Skills Breakdown</h2>
        <div className="skill-legend">
          <span className="legend-item matched">✓ Matched</span>
          <span className="legend-item missing">✗ Missing</span>
          <span className="legend-item nice">★ Nice-to-have</span>
        </div>
      </div>
      <div className="chip-groups-grid">
        <ChipGroup
          title="Matched Skills"
          icon="✅"
          chips={matched}
          variant="matched"
        />
        <ChipGroup
          title="Missing Skills"
          icon="❌"
          chips={missing}
          variant="missing"
        />
        <ChipGroup
          title="Nice-to-Have (Present)"
          icon="⭐"
          chips={nicePresentList}
          variant="nice"
        />
        <ChipGroup
          title="Nice-to-Have (Missing)"
          icon="💡"
          chips={niceMissingList}
          variant="nice-missing"
        />
      </div>
    </div>
  );
}
