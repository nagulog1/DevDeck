import ResumeUpload from '../../components/ResumeUpload';
import { useDash } from './context';

export default function ResumePage() {
  const { form, hasProfile, setMsg } = useDash();
  return (
    <div className="forms">
      <ResumeUpload enabled={hasProfile} username={form.username} onMessage={setMsg} />
    </div>
  );
}
