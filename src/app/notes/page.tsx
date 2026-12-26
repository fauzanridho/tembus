import { NotesClient } from '@/components/notes/NotesClient';
import { getShellData, getStudyNotes } from '@/lib/queries';

export const dynamic = 'force-dynamic';

export default async function NotesPage() {
  const { user, targets, modules, mistakeCount, streak } = await getShellData();
  const initialNotes = user ? await getStudyNotes(user.id) : [];

  return (
    <NotesClient
      user={user}
      targets={targets}
      modules={modules}
      mistakeCount={mistakeCount}
      streak={streak}
      initialNotes={initialNotes}
    />
  );
}
