import { useEffect, useRef } from 'react';
import { Link, router, useForm } from '@inertiajs/react';
import { X } from 'lucide-react';

export default function Create() {
  const inputRef = useRef<HTMLInputElement>(null);
  const { data, setData, post, processing, errors, reset } = useForm({
    title: '',
  });

  // Autofocus the input when modal opens
  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  // Close on Escape
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') router.visit('/resumes');
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const close = () => router.visit('/resumes');

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    post('/resumes', {
      onSuccess: () => {
        reset('title');
      },
    });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      {/* Backdrop */}
      <div className="absolute inset-0 bg-black/50" />

      {/* Modal */}
      <div
        role="dialog"
        aria-modal="true"
        className="relative w-[92vw] max-w-xl rounded-xl bg-white p-6 shadow-2xl"
      >
        {/* Header */}
        <div className="mb-4 flex items-start justify-between">
          <div>
            <h2 className="text-lg font-semibold text-gray-900">Create New Resume</h2>
            <p className="mt-1 text-sm text-gray-600">Add a title for your new resume</p>
          </div>
          <button
            type="button"
            onClick={close}
            aria-label="Close"
            className="inline-flex h-8 w-8 items-center justify-center rounded-md text-gray-500 hover:bg-gray-100 hover:text-gray-900"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Form */}
        <form onSubmit={submit} className="space-y-6">
          <div>
            <label htmlFor="title" className="block text-sm font-medium text-gray-700">
              Title
            </label>
            <input
              id="title"
              ref={inputRef}
              type="text"
              value={data.title}
              onChange={(e) => setData('title', e.target.value)}
              placeholder="e.g., Full Stack Frontend Developer"
              className="mt-1 block w-full rounded-lg border border-gray-300 px-3 py-2 text-gray-900 shadow-sm outline-none ring-0 placeholder:text-gray-400 focus:border-violet-500 focus:ring-2 focus:ring-violet-500"
            />
            {errors.title && (
              <p className="mt-2 text-sm text-red-600">{errors.title}</p>
            )}
          </div>

          <div className="flex items-center justify-end gap-3">
            <Link
              href="/resumes"
              onClick={(e) => {
                e.preventDefault();
                close();
              }}
              className="inline-flex items-center rounded-md px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-100"
            >
              Cancel
            </Link>

            <button
              type="submit"
              disabled={processing || !data.title.trim()}
              className="inline-flex items-center rounded-md bg-violet-600 px-4 py-2 text-sm font-medium text-white shadow-sm hover:bg-violet-700 disabled:opacity-60"
            >
              {processing ? 'Creating…' : 'Create'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
