import { ChangeEvent, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api, ExtractionSummary, ResumeInfo } from '../api';

const MAX_BYTES = 5 * 1024 * 1024;

// Upload a PDF; the portfolio (skills, education, experience, projects, headline, bio) is filled in from it automatically.
export default function ResumeUpload({ enabled, username, onMessage }: { enabled: boolean; username: string; onMessage: (m: string) => void }) {
  const [resume, setResume] = useState<ResumeInfo | null>(null);
  const [busy, setBusy] = useState(false);
  const [reading, setReading] = useState(false);
  const [found, setFound] = useState<ExtractionSummary | null>(null);

  useEffect(() => {
    if (enabled) api.getResume().then((r) => setResume(r.resume)).catch((e) => onMessage(e.message));
  }, [enabled]);

  const extract = async () => {
    setReading(true);
    try {
      const { summary } = await api.extractResume();
      setFound(summary);
      onMessage('Your portfolio was filled in from your resume.');
    } catch (err: any) { setFound(null); onMessage(err.message); }
    finally { setReading(false); }
  };

  const pick = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (file.type !== 'application/pdf') return onMessage('Please choose a PDF file.');
    if (file.size > MAX_BYTES) return onMessage('That PDF is over 5 MB.');
    setBusy(true);
    try { setResume((await api.uploadResume(file)).resume); setFound(null); }
    catch (err: any) { onMessage(err.message); setBusy(false); return; }
    setBusy(false);
    await extract(); // upload succeeded; reading it is a separate step that can fail on its own
  };

  const remove = async () => {
    if (!confirm('Remove your resume? The portfolio content already read from it stays.')) return;
    try { await api.deleteResume(); setResume(null); setFound(null); } catch (err: any) { onMessage(err.message); }
  };

  const working = busy || reading;
  return (
    <section className="projects-editor">
      <h2 className="display">Resume / CV</h2>
      <p className="muted">
        Upload your resume as a PDF (max 5 MB). Your portfolio (skills, education, experience, projects) is read from it automatically.
        The PDF is sent to the AI service this server uses (Gemini or Claude) to be read. Visitors can only download it if you allow it below.
      </p>
      {!enabled && <p className="muted">Save your profile first to upload a resume.</p>}
      {resume && (
        <div className="project-item">
          <div>
            <div className="display">{resume.filename}</div>
            <div className="mono muted">{(resume.size_bytes / 1024).toFixed(0)} KB · uploaded {new Date(resume.uploaded_at).toLocaleDateString()}</div>
          </div>
          <div className="actions">
            <a className="btn btn-ghost" href={`/api/u/${encodeURIComponent(username)}/resume`} target="_blank" rel="noopener noreferrer">Preview</a>
            <button type="button" className="btn btn-ghost" disabled={working} onClick={remove}>Remove</button>
          </div>
        </div>
      )}
      {reading && <p className="mono muted" role="status">Reading your resume…</p>}
      {found && !reading && (
        <div className="mono muted" role="status">
          Found {found.skills} skills, {found.education} education, {found.experience} experience
          {found.projects > 0 ? `, ${found.projects} new project${found.projects === 1 ? '' : 's'}` : ''}.{' '}
          <Link to={`/p/${encodeURIComponent(username)}`} style={{ color: 'inherit' }}>See your portfolio</Link>
        </div>
      )}
      <div className="actions">
        <label className="btn btn-dark" style={{ opacity: enabled && !working ? 1 : 0.5, cursor: 'pointer' }}>
          {busy ? 'Uploading…' : resume ? 'Replace PDF' : 'Upload PDF'}
          <input type="file" accept="application/pdf" hidden disabled={!enabled || working} onChange={pick} />
        </label>
        {resume && <button type="button" className="btn btn-ghost" disabled={working} onClick={extract}>Read again</button>}
      </div>
    </section>
  );
}
