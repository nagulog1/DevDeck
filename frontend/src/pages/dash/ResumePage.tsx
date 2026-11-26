import ResumeUpload from '../../components/ResumeUpload';
import VisibilitySwitch from '../../components/VisibilitySwitch';
import { useDash } from './context';

export default function ResumePage() {
  const { form, hasProfile, setMsg } = useDash();
  return (
    <div className="forms">
      <ResumeUpload enabled={hasProfile} username={form.username} onMessage={setMsg} />
      <VisibilitySwitch setting="resumePublic" enabled={hasProfile} onMessage={setMsg}
        label="Let visitors download my resume"
        help="Off by default, because a resume usually has your phone number and address. Your portfolio built from it is shown either way." />
    </div>
  );
}
