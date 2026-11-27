import { useEffect, useState } from 'react';
import { View } from 'react-native';
import { router } from 'expo-router';
import * as DocumentPicker from 'expo-document-picker';
import * as WebBrowser from 'expo-web-browser';
import { api, ExtractionSummary, ResumeInfo } from '../../lib/api';
import { resumeUrl } from '../../lib/config';
import { confirm } from '../../lib/confirm';
import { useDash } from '../../lib/dash';
import DashScreen from '../../components/DashScreen';
import { Actions, Body, Btn, Display, Mono, s } from '../../components/ui';

const MAX_BYTES = 5 * 1024 * 1024;

// Upload a PDF; the portfolio (skills, education, experience, projects, headline, bio) is filled in from it automatically.
export default function Resume() {
  const { form, hasProfile: enabled, setMsg: onMessage } = useDash();
  const username = form.username;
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

  const pick = async () => {
    const res = await DocumentPicker.getDocumentAsync({ type: 'application/pdf', copyToCacheDirectory: true });
    if (res.canceled || !res.assets?.[0]) return;
    const f = res.assets[0];
    if (f.mimeType && f.mimeType !== 'application/pdf') return onMessage('Please choose a PDF file.');
    if (f.size && f.size > MAX_BYTES) return onMessage('That PDF is over 5 MB.');
    setBusy(true);
    try { setResume((await api.uploadResume({ uri: f.uri, name: f.name, mimeType: 'application/pdf' })).resume); setFound(null); }
    catch (err: any) { onMessage(err.message); setBusy(false); return; }
    setBusy(false);
    await extract(); // upload succeeded; reading it is a separate step that can fail on its own
  };

  const remove = async () => {
    if (!(await confirm('Remove your resume? The portfolio content already read from it stays.', 'Remove'))) return;
    try { await api.deleteResume(); setResume(null); setFound(null); } catch (err: any) { onMessage(err.message); }
  };

  const working = busy || reading;
  return (
    <DashScreen title="Resume">
      <View style={{ gap: 16 }}>
        <Display size={34}>Resume / CV</Display>
        <Body muted>
          Upload your resume as a PDF (max 5 MB). Your portfolio (skills, education, experience, projects) is read from it automatically.
          Visitors also get a “View resume” button. The PDF is sent to the AI service this server uses (Gemini or Claude) to be read.
        </Body>
        {!enabled && <Body muted>Save your profile first to upload a resume.</Body>}
        {resume && (
          <View style={s.item}>
            <View style={{ gap: 4 }}>
              <Display size={20} style={{ letterSpacing: -0.4 }}>{resume.filename}</Display>
              <Mono muted>{(resume.size_bytes / 1024).toFixed(0)} KB · uploaded {new Date(resume.uploaded_at).toLocaleDateString()}</Mono>
            </View>
            <Actions>
              <Btn small title="Preview" onPress={() => WebBrowser.openBrowserAsync(resumeUrl(username))} />
              <Btn small title="Remove" disabled={working} onPress={remove} />
            </Actions>
          </View>
        )}
        {reading && <Mono muted accessibilityLiveRegion="polite">Reading your resume…</Mono>}
        {found && !reading && (
          <View style={{ gap: 8 }}>
            <Mono muted accessibilityLiveRegion="polite">
              Found {found.skills} skills, {found.education} education, {found.experience} experience
              {found.projects > 0 ? `, ${found.projects} new project${found.projects === 1 ? '' : 's'}` : ''}.
            </Mono>
            <Btn small title="See your portfolio" onPress={() => router.push(`/p/${username}`)} style={{ alignSelf: 'flex-start' }} />
          </View>
        )}
        <Actions>
          <Btn kind="dark" title={busy ? 'Uploading…' : resume ? 'Replace PDF' : 'Upload PDF'} disabled={!enabled || working} onPress={pick} />
          {resume && <Btn title="Read again" disabled={working} onPress={extract} />}
        </Actions>
      </View>
    </DashScreen>
  );
}
