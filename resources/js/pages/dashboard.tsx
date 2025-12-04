import AppLayout from '@/layouts/app-layout';
import { Button } from '@/components/ui/button';
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Card } from '@/components/ui/card';
import { dashboard } from '@/routes';
import { type BreadcrumbItem } from '@/types';
import { Head, Link, router } from '@inertiajs/react';
import { useEffect, useRef, useState, useCallback, useMemo } from 'react';
import { Download, Eye, MoreVertical, Pencil, Plus, FileText, Trash } from 'lucide-react';
import { buildPreviewHtml } from './Resumes/previewTemplate';
import type {
    PreviewEducation,
    PreviewExperience,
    PreviewPersonalInfo,
    PreviewSkill,
} from './Resumes/previewTemplate';

const breadcrumbs: BreadcrumbItem[] = [
    {
        title: 'Dashboard',
        href: dashboard().url,
    },
];

const ACCENT_FALLBACKS = ['#38bdf8', '#fb7185', '#a78bfa'] as const;

function CreateCard() {
    return (
        <Link
            href="/resumes/create"
            className="group relative flex aspect-[3/4] w-full items-center justify-center rounded-xl border-2 border-dashed border-neutral-300 text-neutral-500 transition hover:border-blue-400 hover:text-blue-600 dark:border-neutral-700 dark:text-neutral-400 dark:hover:border-blue-500 dark:hover:text-blue-400"
        >
            <Plus className="size-8" />
            <span className="sr-only">Create new resume</span>
        </Link>
    );
}

type ResumeStep = 'personal' | 'summary' | 'experience' | 'education' | 'skills' | 'final';

type ResumePreviewPayload = {
    accent: string;
    personalInfo?: PreviewPersonalInfo;
    experiences?: PreviewExperience[];
    educations?: PreviewEducation[];
    skills?: PreviewSkill[];
};

type Resume = {
    id: number;
    title: string;
    status: 'draft' | 'published';
    progress_step?: ResumeStep | null;
    updated_at: string;
    theme_id?: number | null;
    accent?: string;
    preview?: ResumePreviewPayload;
};

type ResumeExportPayload = {
    resume: Resume;
    accent: string;
    personalInfo?: PreviewPersonalInfo;
    experiences?: PreviewExperience[];
    educations?: PreviewEducation[];
    skills?: PreviewSkill[];
};

const STEP_LABELS: Record<ResumeStep, string> = {
    personal: 'Personal Details',
    summary: 'Summary',
    experience: 'Experience',
    education: 'Education',
    skills: 'Skills',
    final: 'Final Review',
};

function ResumeCard({
    id,
    title,
    accentHex,
    progressStep,
    preview,
    onDelete,
    onDownload,
}: {
    id: number;
    title: string;
    accentHex: string;
    progressStep?: ResumeStep | null;
    preview?: ResumePreviewPayload;
    onDelete: () => void;
    onDownload: () => void;
}) {
    const accent = accentHex?.startsWith('#') ? accentHex : `#${accentHex}`;
    const accentTint = accent.length === 7 ? `${accent}33` : accent;
    const step = progressStep ?? 'personal';
    const isComplete = step === 'final';
    const thumbnailHtml = useMemo(() => {
        if (!preview) {
            return undefined;
        }

        return buildPreviewHtml(
            (preview.personalInfo ?? {}) as PreviewPersonalInfo,
            preview.accent,
            preview.experiences ?? [],
            preview.educations ?? [],
            preview.skills ?? [],
        );
    }, [preview]);
    const showThumbnail = isComplete && Boolean(thumbnailHtml);
    const statusText = isComplete ? 'Ready to export' : `Unsaved • ${STEP_LABELS[step]}`;
    const statusClasses = isComplete ? 'text-white' : 'bg-amber-500/90 text-white';
    const statusStyle = isComplete ? { backgroundColor: '#22c55e' } : undefined;
    const previewBackgroundStyle = showThumbnail
        ? undefined
        : {
              background: `linear-gradient(160deg, ${accentTint}, ${accent})`,
          };

    return (
        <Card
            className="group relative overflow-hidden border border-transparent p-0 transition duration-200 ease-out hover:-translate-y-1 hover:shadow-2xl"
            style={{ borderColor: showThumbnail ? `${accent}40` : `${accent}55` }}
        >
            {/* preview area */}
            <div className="relative aspect-[3/4] overflow-hidden" style={previewBackgroundStyle}>
                {showThumbnail ? (
                    <div className="pointer-events-none absolute inset-0 overflow-hidden bg-white">
                        <div className="absolute inset-2 flex items-start justify-center transition duration-300 group-hover:scale-[1.02]">
                            <div
                                className="origin-top scale-[0.78] sm:scale-[0.84] lg:scale-[0.65]"
                                style={{ marginTop: '0px' }}
                                dangerouslySetInnerHTML={{ __html: thumbnailHtml ?? '' }}
                            />
                        </div>
                    </div>
                ) : (
                    <div className="flex h-full w-full items-center justify-center">
                        <FileText className="size-20 text-white/90 drop-shadow-md" />
                    </div>
                )}

                <div className="absolute left-3 top-3 z-10">
                    <span
                        className={`rounded-full px-2 py-0.5 text-xs font-semibold ${statusClasses}`}
                        style={statusStyle}
                    >
                        {statusText}
                    </span>
                </div>

                {/* kebab menu */}
                <div className="absolute right-2 top-2 z-10">
                    <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                            <Button variant="ghost" size="icon" className="bg-white/70 hover:bg-white/90 shadow-sm">
                                <MoreVertical className="size-4 text-neutral-700" />
                                <span className="sr-only">Open menu</span>
                            </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end" className="w-44">
                            <DropdownMenuItem asChild>
                                <Link href={`/resumes/${id}/customize/final`} className="flex w-full items-center gap-2">
                                    <Eye className="size-4" /> View
                                </Link>
                            </DropdownMenuItem>
                            <DropdownMenuItem asChild>
                                <Link href={`/resumes/${id}/customize?continue=1`} className="flex w-full items-center gap-2">
                                    <Pencil className="size-4" /> Edit
                                </Link>
                            </DropdownMenuItem>
                            <DropdownMenuItem
                                onSelect={(event) => {
                                    event.preventDefault();
                                    onDownload();
                                }}
                                className="gap-2"
                            >
                                <Download className="size-4" /> Download
                            </DropdownMenuItem>
                            <DropdownMenuItem variant="destructive" onClick={onDelete} className="gap-2">
                                <Trash className="size-4" /> Delete
                            </DropdownMenuItem>
                        </DropdownMenuContent>
                    </DropdownMenu>
                </div>
            </div>

            {/* footer bar with title */}
            <div
                className="absolute bottom-3 left-3 right-3 rounded-md px-3 py-2 text-white shadow-md"
                style={{ backgroundColor: accent }}
            >
                <div className="text-sm font-medium">{title}</div>
            </div>
        </Card>
    );
}

function Toast({ message, show }: { message: string; show: boolean }) {
    if (!show) return null;
    return (
        <div className="fixed bottom-6 right-6 z-50 rounded-md bg-neutral-900 px-4 py-2 text-sm text-white shadow-lg">
            {message}
        </div>
    );
}

export default function Dashboard({ resumes }: { resumes: Resume[] }) {

    // UI-only toast state
    const [toast, setToast] = useState<{ show: boolean; message: string }>({ show: false, message: '' });
    const toastTimeout = useRef<number | null>(null);

    useEffect(() => {
        return () => {
            if (toastTimeout.current) {
                window.clearTimeout(toastTimeout.current);
            }
        };
    }, []);

    const showToast = useCallback((message: string) => {
        setToast({ show: true, message });
        if (toastTimeout.current) {
            window.clearTimeout(toastTimeout.current);
        }
        toastTimeout.current = window.setTimeout(() => {
            setToast({ show: false, message: '' });
            toastTimeout.current = null;
        }, 2500);
    }, []);

    const handleDownload = useCallback(async (resumeId: number) => {
        const popup = window.open('', '_blank', 'width=900,height=1200');
        if (!popup) {
            showToast('Please allow pop-ups to download the resume.');
            return;
        }

        popup.document.write('<p style="font-family:system-ui,sans-serif;padding:40px;">Preparing your resume…</p>');

        try {
            const response = await fetch(`/resumes/${resumeId}/export`, {
                headers: {
                    Accept: 'application/json',
                },
                credentials: 'include',
            });

            if (!response.ok) {
                throw new Error('Unable to load resume details.');
            }

            const payload = (await response.json()) as ResumeExportPayload;

            const previewHtml = buildPreviewHtml(
                (payload.personalInfo ?? {}) as PreviewPersonalInfo,
                payload.accent,
                payload.experiences ?? [],
                payload.educations ?? [],
                payload.skills ?? [],
            );

            const documentStyles = `
                <style>
                    * { box-sizing: border-box; }
                    @page { size: legal; margin: 12mm; }
                    html, body {
                        margin: 0;
                        padding: 0;
                        background: #f3f4f6;
                        font-family: system-ui, -apple-system, 'Segoe UI', Arial, sans-serif;
                        -webkit-print-color-adjust: exact;
                        print-color-adjust: exact;
                    }
                    body {
                        padding: 32px 0 48px;
                        display: flex;
                        justify-content: center;
                    }
                </style>
            `;

            popup.document.open();
            popup.document.write(`<!doctype html><html><head><title>${payload.resume.title} - Resume</title>${documentStyles}</head><body>${previewHtml}</body></html>`);
            popup.document.close();
            popup.focus();
            popup.onload = () => {
                popup.print();
                popup.onafterprint = () => popup.close();
            };
        } catch (error) {
            popup.close();
            const message = error instanceof Error ? error.message : 'Download failed. Please try again.';
            showToast(message);
        }
    }, [showToast]);

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title="Dashboard" />
            <div className="flex h-full flex-1 flex-col gap-6 overflow-x-auto rounded-xl p-6">
                {/* Heading */}
                <div>
                    <h1 className="text-3xl font-semibold">My Resume</h1>
                    <p className="text-muted-foreground mt-1">
                        Start creating AI resume to your next job role
                    </p>
                </div>

                {/* Grid */}
                <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                    <CreateCard />
                    {resumes.map((r, idx) => {
                        const fallbackAccent = ACCENT_FALLBACKS[idx % ACCENT_FALLBACKS.length];
                        const accentHex = r.accent ?? fallbackAccent;

                        return (
                            <ResumeCard
                                key={r.id}
                                id={r.id}
                                title={r.title}
                                accentHex={accentHex}
                                progressStep={r.progress_step ?? 'personal'}
                                preview={r.preview}
                                onDownload={() => handleDownload(r.id)}
                                onDelete={() => {
                                    if (!confirm('Delete this resume?')) {
                                        return;
                                    }
                                    router.delete(`/resumes/${r.id}`, {
                                        preserveScroll: true,
                                        onSuccess: () => showToast('Resume deleted'),
                                    });
                                }}
                            />
                        );
                    })}
                </div>
            </div>
            <Toast message={toast.message} show={toast.show} />
        </AppLayout>
    );


}



