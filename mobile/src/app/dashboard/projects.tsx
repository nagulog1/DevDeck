import { useEffect, useState } from 'react';
import { View } from 'react-native';
import { api, Project, ProjectInput } from '../../lib/api';
import { confirm } from '../../lib/confirm';
import { useDash } from '../../lib/dash';
import DashScreen from '../../components/DashScreen';
import { Actions, Body, Btn, Display, Field, Mono, s } from '../../components/ui';

const blank: ProjectInput = { title: '', description: '', url: '', features: '' };

export default function Projects() {
  const { hasProfile: enabled, setMsg: onMessage } = useDash();
  const [projects, setProjects] = useState<Project[]>([]);
  const [form, setForm] = useState<ProjectInput>(blank);
  const [editing, setEditing] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (enabled) api.listProjects().then((r) => setProjects(r.projects)).catch((e) => onMessage(e.message));
  }, [enabled]);

  const reset = () => { setForm(blank); setEditing(null); };

  const submit = async () => {
    if (!form.title.trim()) return onMessage('Give the project a title.');
    setBusy(true);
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
    if (!(await confirm('Delete this project?'))) return;
    try { await api.deleteProject(id); setProjects((p) => p.filter((x) => x.id !== id)); if (editing === id) reset(); }
    catch (err: any) { onMessage(err.message); }
  };

  const edit = (p: Project) => { setEditing(p.id); setForm({ title: p.title, description: p.description ?? '', url: p.url ?? '', features: (p.features ?? []).join('\n') }); };
  const f = (k: keyof ProjectInput) => (v: string) => setForm((x) => ({ ...x, [k]: v }));

  return (
    <DashScreen title="Projects">
      <View style={{ gap: 16 }}>
        <Display size={34}>Portfolio</Display>
        <Body muted>Side projects shown on your portfolio. They are normally filled in from your resume; adding a GitHub link here also pulls the repo’s README features.</Body>
        {!enabled && <Body muted>Save your profile first to add projects.</Body>}
        <View>
          {projects.map((p) => (
            <View key={p.id} style={s.item}>
              <View style={{ gap: 4, flexShrink: 1 }}>
                <Display size={20} style={{ letterSpacing: -0.4 }}>{p.title}</Display>
                {p.description ? <Body muted>{p.description}</Body> : null}
                {p.url ? <Mono muted>{p.url}</Mono> : null}
                {p.features?.length > 0
                  ? <Mono muted>README features: {p.features.join(' · ')}</Mono>
                  : p.url?.includes('github.com') ? <Mono muted>No “Features” list found in the README.</Mono> : null}
              </View>
              <Actions>
                <Btn small title="Edit" onPress={() => edit(p)} />
                <Btn small title="Delete" onPress={() => remove(p.id)} />
              </Actions>
            </View>
          ))}
        </View>
        <View style={{ gap: 24, marginTop: 8 }}>
          <Field label="Title" value={form.title} editable={enabled} placeholder="Project name" onChange={f('title')} autoCapitalize="sentences" />
          <Field label="Description" value={form.description} editable={enabled} placeholder="What it does" onChange={f('description')} autoCapitalize="sentences" />
          <Field label="Link" value={form.url} editable={enabled} placeholder="https://github.com/you/project" onChange={f('url')} keyboardType="url" />
          <Field label="Key features (optional, one per line, max 4)" value={form.features} editable={enabled} multiline
            placeholder="Leave empty to read the README's Features section" onChange={f('features')} autoCapitalize="sentences" />
          <Actions>
            <Btn kind="dark" title={editing === null ? 'Add project' : 'Update project'} busy={busy} disabled={!enabled} onPress={submit} />
            {editing !== null && <Btn title="Cancel" onPress={reset} />}
          </Actions>
        </View>
      </View>
    </DashScreen>
  );
}
