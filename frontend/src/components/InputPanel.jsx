import React, { useRef, useState } from 'react';
import './InputPanel.css';

/* ── File drop zone ───────────────────────────────────────────── */
function FileDropZone({ id, label, file, setFile, clearText }) {
  const inputRef = useRef();

  const handleFile = (f) => {
    if (!f) return;
    if (f.type !== 'application/pdf') {
      alert('Only PDF files are supported.');
      return;
    }
    setFile(f);
    clearText('');
  };

  const handleDrop = (e) => {
    e.preventDefault();
    e.currentTarget.classList.remove('drag-over');
    handleFile(e.dataTransfer.files[0]);
  };

  return (
    <div
      className={`file-drop ${file ? 'has-file' : ''}`}
      onDrop={handleDrop}
      onDragOver={(e) => { e.preventDefault(); e.currentTarget.classList.add('drag-over'); }}
      onDragLeave={(e) => e.currentTarget.classList.remove('drag-over')}
      onClick={() => inputRef.current.click()}
      role="button"
      tabIndex={0}
      aria-label={`Upload ${label} PDF`}
      onKeyDown={(e) => e.key === 'Enter' && inputRef.current.click()}
    >
      {/* Hidden native file input */}
      <input
        ref={inputRef}
        id={id}
        type="file"
        accept=".pdf,application/pdf"
        style={{ display: 'none' }}
        onChange={(e) => { handleFile(e.target.files[0]); e.target.value = ''; }}
      />

      {file ? (
        <>
          <span className="file-icon">📄</span>
          <p className="file-name">{file.name}</p>
          <p className="file-size">{(file.size / 1024).toFixed(1)} KB</p>
          <button
            className="file-remove"
            onClick={(e) => { e.stopPropagation(); setFile(null); }}
            aria-label="Remove file"
          >
            ✕ Remove
          </button>
        </>
      ) : (
        <>
          <span className="drop-icon">📂</span>
          <p className="drop-text">
            Click to browse or <span className="drop-link">drag &amp; drop</span>
          </p>
          <p className="drop-hint">PDF only · Max 10 MB</p>
        </>
      )}
    </div>
  );
}

/* ── Single panel (resume or JD) ─────────────────────────────── */
function Panel({ num, title, textId, fileId, text, setText, file, setFile, placeholder }) {
  // 'text' | 'pdf'  — controls which tab/view is shown
  const [tab, setTab] = useState('text');

  const switchToText = () => {
    setTab('text');
    setFile(null); // Clear file so App doesn't send it by mistake
  };

  const switchToPdf = () => {
    setTab('pdf');
    setText(''); // Clear text so it's fresh
  };

  // If a file was just selected, mark tab as pdf automatically
  const handleSetFile = (f) => {
    setFile(f);
    if (f) setTab('pdf');
  };

  const showPdf = tab === 'pdf';

  return (
    <div className="panel card">
      <div className="panel-header">
        <div className="panel-title-row">
          <span className="panel-num">{num}</span>
          <h2 className="panel-title">{title}</h2>
        </div>
        <p className="panel-hint">Paste text or upload a PDF</p>
      </div>

      {/* Tab switcher */}
      <div className="panel-tabs">
        <button
          className={`tab-btn ${!showPdf ? 'active' : ''}`}
          onClick={switchToText}
        >
          Paste Text
        </button>
        <button
          className={`tab-btn ${showPdf ? 'active' : ''}`}
          onClick={switchToPdf}
        >
          Upload PDF
        </button>
      </div>

      {/* Content area */}
      {showPdf ? (
        <FileDropZone
          id={fileId}
          label={title}
          file={file}
          setFile={handleSetFile}
          clearText={setText}
        />
      ) : (
        <textarea
          id={textId}
          className="input-textarea"
          placeholder={placeholder}
          value={text}
          onChange={(e) => setText(e.target.value)}
          rows={12}
          spellCheck="false"
        />
      )}

      <div className="char-count">
        {showPdf
          ? (file ? `${file.name} · ${(file.size / 1024).toFixed(1)} KB` : 'No file selected')
          : `${text.length} characters`
        }
      </div>
    </div>
  );
}

/* ── Main export ─────────────────────────────────────────────── */
export default function InputPanel({
  resumeText, setResumeText, resumeFile, setResumeFile,
  jdText,     setJdText,     jdFile,     setJdFile,
}) {
  return (
    <div className="panels-grid">
      <Panel
        num="01"
        title="Your Resume"
        textId="resume-text"
        fileId="resume-file"
        text={resumeText}
        setText={setResumeText}
        file={resumeFile}
        setFile={setResumeFile}
        placeholder={"Paste your full resume here...\n\nInclude your work experience, skills, education, projects, and achievements."}
      />
      <Panel
        num="02"
        title="Job Description"
        textId="jd-text"
        fileId="jd-file"
        text={jdText}
        setText={setJdText}
        file={jdFile}
        setFile={setJdFile}
        placeholder={"Paste the job description here...\n\nInclude requirements, responsibilities, and preferred qualifications."}
      />
    </div>
  );
}
