import { FormEvent, useEffect, useState } from 'react';
import { api, Project, ProjectInput } from '../api';

const blank: ProjectInput = { title: '', description: '', url: '', features: '' };

export default function ProjectsEditor({ enabled, onMessage }: { enabled: boolean; onMessage: (m: string) => void }) {
  const [projects, setProjects] = useState<Project[]>([]);
  const [form, setForm] = useState<ProjectInput>(blank);
  const [editing, setEditing] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (enabled) api.listProjects().then((r) => setProjects(r.projects)).catch((e) => onMessage(e.message));
  }, [enabled]);

  const reset = () => { setForm(blank); setEditing(null); };

  const submit = async (e: FormEvent) => {
    e.preventDefault(); setBusy(true);
    try {
      if (editing === null) {
        const { project } = await api.addProject(form);
        setProjects((p) => [...p, project]);
      } else {
        const { project } = await api.updateProject(editing, form);
        setProjects((p) => p.map((x) => (x.id === project.id ? project : x)));
      }
      reset(); onMessage('Project saved.');
    } catch (err: any) { onMessage(err.message); }
    finally { setBusy(false); }
  };

  const remove = async (id: number) => {
    if (!confirm('Delete this project?')) return;
    try { await api.deleteProject(id); setProjects((p) => p.filter((x) => x.id !== id)); if (editing === id) reset(); }
    catch (err: any) { onMessage(err.message); }
  };

  const edit = (p: Project) => { setEditing(p.id); setForm({ title: p.title, description: p.description ?? '', url: p.url ?? '', features: (p.features ?? []).join('\n') }); };

  return (
    <section className="projects-editor">
      <h2 className="display">Portfolio</h2>
      <p className="muted">Side projects shown on your portfolio. They are normally filled in from your resume; adding a GitHub link here also pulls the repo’s README features.</p>
      {!enabled && <p className="muted">Save your profile first to add projects.</p>}
      {projects.map((p) => (
        <div key={p.id} className="project-item">
          <div>
            <div className="display">{p.title}</div>
            <div className="muted">{p.description}</div>
            {p.url && <div className="mono muted">{p.url}</div>}
            {p.features?.length > 0
              ? <div className="mono muted">README features: {p.features.join(' · ')}</div>
              : p.url?.includes('github.com') && <div className="mono muted">No “Features” list found in the README.</div>}
          </div>
          <div className="actions">
            <button type="button" className="btn btn-ghost" onClick={() => edit(p)}>Edit</button>
            <button type="button" className="btn btn-ghost" onClick={() => remove(p.id)}>Delete</button>
          </div>
        </div>
      ))}
      <form className="forms-inline" onSubmit={submit}>
        <label className="field"><span className="label">Title</span>
          <input required maxLength={100} value={form.title} disabled={!enabled} placeholder="Project name"
            onChange={(e) => setForm({ ...form, title: e.target.value })} /></label>
        <label className="field"><span className="label">Description</span>
          <input maxLength={500} value={form.description} disabled={!enabled} placeholder="What it does"
            onChange={(e) => setForm({ ...form, description: e.target.value })} /></label>
        <label className="field"><span className="label">Link</span>
          <input type="url" value={form.url} disabled={!enabled} placeholder="https://github.com/you/project"
            onChange={(e) => setForm({ ...form, url: e.target.value })} /></label>
        <label className="field"><span className="label">Key features (optional, one per line, max 4)</span>
          <textarea rows={4} value={form.features} disabled={!enabled}
            placeholder="Leave empty to read the README's Features section"
            onChange={(e) => setForm({ ...form, features: e.target.value })} /></label>
        <div className="actions">
          <button className="btn btn-dark" disabled={busy || !enabled}>{editing === null ? 'Add project' : 'Update project'}</button>
          {editing !== null && <button type="button" className="btn btn-ghost" onClick={reset}>Cancel</button>}
        </div>
      </form>
    </section>
  );
}
