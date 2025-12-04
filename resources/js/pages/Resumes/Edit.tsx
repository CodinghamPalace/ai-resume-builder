import AppLayout from '@/layouts/app-layout';
import { Button } from '@/components/ui/button';
import { dashboard } from '@/routes';
import { type BreadcrumbItem } from '@/types';
import { Head, Link, useForm } from '@inertiajs/react';

type Props = {
  resume: {
    id: number;
    title: string;
    status: 'draft' | 'published';
  };
};

export default function Edit({ resume }: Props) {
  const breadcrumbs: BreadcrumbItem[] = [
    { title: 'Dashboard', href: dashboard().url },
    { title: 'Edit', href: '#' },
  ];

  const { data, setData, patch, processing, errors } = useForm({
    title: resume.title,
  });

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    patch(`/resumes/${resume.id}`);
  };

  return (
    <AppLayout breadcrumbs={breadcrumbs}>
      <Head title={`Edit - ${resume.title}`} />
      <div className="mx-auto max-w-lg p-6">
        <div className="mb-6 flex items-center justify-between">
          <h1 className="text-2xl font-semibold">Edit Resume</h1>
          <Link href={`/resumes/${resume.id}`} className="text-blue-600 hover:underline">
            View
          </Link>
        </div>
        <form onSubmit={submit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700">Title</label>
            <input
              type="text"
              value={data.title}
              onChange={(e) => setData('title', e.target.value)}
              className="mt-1 block w-full rounded border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500"
            />
            {errors.title && <p className="mt-1 text-sm text-red-600">{errors.title}</p>}
          </div>

          <Button type="submit" disabled={processing}>
            {processing ? 'Saving…' : 'Save'}
          </Button>
        </form>
      </div>
    </AppLayout>
  );
}
