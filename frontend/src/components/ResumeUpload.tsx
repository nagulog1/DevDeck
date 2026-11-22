import { ChangeEvent, useEffect, useState } from 'react';
import { api, ResumeInfo } from '../api';

const MAX_BYTES = 5 * 1024 * 1024;

export default function ResumeUpload({ enabled, username, onMessage }: { enabled: boolean; username: string; onMessage: (m: string) => void }) {
  const [resume, setResume] = useState<ResumeInfo | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (enabled) api.getResume().then((r) => setResume(r.resume)).catch((e) => onMessage(e.message));
  }, [enabled]);

  const pick = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (file.type !== 'application/pdf') return onMessage('Please choose a PDF file.');
    if (file.size > MAX_BYTES) return onMessage('That PDF is over 5 MB.');
    setBusy(true);
    try { setResume((await api.uploadResume(file)).resume); onMessage('Resume uploaded.'); }
    catch (err: any) { onMessage(err.message); }
    finally { setBusy(false); }
  };

  const remove = async () => {
    if (!confirm('Remove your resume?')) return;
    try { await api.deleteResume(); setResume(null); } catch (err: any) { onMessage(err.message); }
  };

  return (
    <section className="projects-editor">
      <h2 className="display">Resume / CV</h2>
      <p className="muted">Upload a PDF (max 5 MB). Visitors get a “View resume” button on your public card.</p>
      {!enabled && <p className="muted">Save your profile first to upload a resume.</p>}
      {resume && (
        <div className="project-item">
          <div>
            <div className="display">{resume.filename}</div>
            <div className="mono muted">{(resume.size_bytes / 1024).toFixed(0)} KB · uploaded {new Date(resume.uploaded_at).toLocaleDateString()}</div>
          </div>
          <div className="actions">
            <a className="btn btn-ghost" href={`/api/u/${encodeURIComponent(username)}/resume`} target="_blank" rel="noopener noreferrer">Preview</a>
            <button type="button" className="btn btn-ghost" onClick={remove}>Remove</button>
          </div>
        </div>
      )}
      <label className="btn btn-dark" style={{ alignSelf: 'flex-start', opacity: enabled && !busy ? 1 : 0.5, cursor: 'pointer' }}>
        {busy ? 'Uploading…' : resume ? 'Replace PDF' : 'Upload PDF'}
        <input type="file" accept="application/pdf" hidden disabled={!enabled || busy} onChange={pick} />
      </label>
    </section>
  );
}
