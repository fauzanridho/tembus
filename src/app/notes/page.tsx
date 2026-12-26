import { NotesClient } from '@/components/notes/NotesClient';
import { getShellData, getStudyNotes } from '@/lib/queries';

export const dynamic = 'force-dynamic';

export default async function NotesPage() {
  const { user, targets, modules, mistakeCount } = await getShellData();
  const initialNotes = user ? await getStudyNotes(user.id) : [];

  return (
    <NotesClient
      user={user}
      targets={targets}
      modules={modules}
      mistakeCount={mistakeCount}
      initialNotes={initialNotes}
    />
  );
}
