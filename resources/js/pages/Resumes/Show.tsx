import AppLayout from '@/layouts/app-layout';
import { dashboard } from '@/routes';
import { type BreadcrumbItem } from '@/types';
import { Head, Link } from '@inertiajs/react';

type Props = {
  resume: {
    id: number;
    title: string;
    status: 'draft' | 'published';
    updated_at?: string;
  };
};

export default function Show({ resume }: Props) {
  const breadcrumbs: BreadcrumbItem[] = [
    { title: 'Dashboard', href: dashboard().url },
    { title: resume.title, href: '#' },
  ];

  return (
    <AppLayout breadcrumbs={breadcrumbs}>
      <Head title={`View - ${resume.title}`} />
      <div className="mx-auto max-w-4xl p-6">
        <div className="mb-4 flex items-center justify-between">
          <h1 className="text-2xl font-semibold">{resume.title}</h1>
          <Link href={`/resumes/${resume.id}/edit`} className="text-blue-600 hover:underline">
            Edit
          </Link>
        </div>
        <div className="rounded border p-6 text-sm text-muted-foreground">
          This is a placeholder view. The live preview and sections will appear here.
        </div>
      </div>
    </AppLayout>
  );
}
