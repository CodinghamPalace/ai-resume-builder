import { Link, router } from '@inertiajs/react';

type Resume = {
  id: number;
  title: string;
  status: 'draft' | 'published';
  updated_at: string;
};

export default function Index({ resumes }: { resumes: Resume[] }) {
  const handleDelete = (id: number) => {
    if (confirm('Delete this resume?')) {
      router.delete(`/resumes/${id}`);
    }
  };

  return (
    <div className="max-w-3xl mx-auto p-6 space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold">Your Resumes</h1>
        <Link
          href="/resumes/create"
          className="inline-flex items-center rounded bg-blue-600 px-4 py-2 text-white hover:bg-blue-700"
        >
          Create New
        </Link>
      </div>

      {resumes.length === 0 ? (
        <p className="text-gray-600">No resumes yet. Create your first one.</p>
      ) : (
        <ul className="divide-y divide-gray-200 rounded border">
          {resumes.map((r) => (
            <li key={r.id} className="flex items-center justify-between p-4">
              <div>
                <div className="font-medium">{r.title}</div>
                <div className="text-sm text-gray-500">
                  {r.status} • Updated {new Date(r.updated_at).toLocaleString()}
                </div>
              </div>
              <div className="flex items-center gap-3">
                {/* Placeholder edit route to wire later */}
                <Link
                  href={`/resumes/${r.id}/edit`}
                  className="text-blue-600 hover:underline"
                >
                  Edit
                </Link>
                <button
                  onClick={() => handleDelete(r.id)}
                  className="text-red-600 hover:underline"
                >
                  Delete
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
