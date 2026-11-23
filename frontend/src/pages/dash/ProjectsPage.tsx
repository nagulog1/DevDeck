import ProjectsEditor from '../../components/ProjectsEditor';
import { useDash } from './context';

export default function ProjectsPage() {
  const { hasProfile, setMsg } = useDash();
  return (
    <div className="forms">
      <ProjectsEditor enabled={hasProfile} onMessage={setMsg} />
    </div>
  );
}
