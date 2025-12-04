import { useMemo, useState, useCallback, useEffect } from 'react';
import { Head, router, usePage } from '@inertiajs/react';
import AppLayout from '@/layouts/app-layout';
import { dashboard } from '@/routes';
import { type BreadcrumbItem } from '@/types';
import { ArrowLeft, Download, Share2 } from 'lucide-react';
import {
    buildPreviewHtml,
    type PreviewEducation,
    type PreviewExperience,
    type PreviewPersonalInfo,
    type PreviewSkill,
} from './previewTemplate';

type FinalViewPageProps = {
    resume: { id: number; title: string; status: string; theme_id?: number | null };
    accent: string;
    personalInfo?: PreviewPersonalInfo;
    experiences?: PreviewExperience[];
    educations?: PreviewEducation[];
    skills?: PreviewSkill[];
    shareUrl: string;
} & Record<string, unknown>;

export default function FinalView() {
    const { props } = usePage<FinalViewPageProps>();
    const { resume, accent, personalInfo, experiences, educations, skills, shareUrl } = props;
    const resumeShareUrl = shareUrl || (typeof window !== 'undefined' ? window.location.href : '');

    const previewHtml = useMemo(
        () =>
            buildPreviewHtml(
                (personalInfo ?? {}) as PreviewPersonalInfo,
                accent,
                experiences ?? [],
                educations ?? [],
                skills ?? [],
            ),
        [personalInfo, accent, experiences, educations, skills],
    );

    const [shareFeedback, setShareFeedback] = useState<string | null>(null);

    const handleBack = () => {
        router.visit(`/resumes/${resume.id}/customize/skills`);
    };

    const handleDownload = useCallback(() => {
        const printWindow = window.open('', '_blank', 'width=900,height=1200');
        if (!printWindow) {
            return;
        }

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

        printWindow.document.write(`<!doctype html><html><head><title>${resume.title} - Resume</title>${documentStyles}</head><body>${previewHtml}</body></html>`);
        printWindow.document.close();
        printWindow.focus();
        printWindow.onload = () => {
            printWindow.print();
            printWindow.onafterprint = () => printWindow.close();
        };
    }, [resume.title, previewHtml]);

    useEffect(() => {
        if (typeof window === 'undefined') {
            return;
        }

        const params = new URLSearchParams(window.location.search);
        if (params.get('download') === '1') {
            params.delete('download');
            handleDownload();

            const query = params.toString();
            const newUrl = `${window.location.pathname}${query ? `?${query}` : ''}${window.location.hash}`;
            window.history.replaceState({}, '', newUrl);
        }
    }, [handleDownload]);

    const handleShare = async () => {
        const resetFeedback = () => {
            window.setTimeout(() => setShareFeedback(null), 3000);
        };

        try {
            if (navigator?.clipboard?.writeText) {
                await navigator.clipboard.writeText(resumeShareUrl);
                setShareFeedback('Share link copied to clipboard.');
                resetFeedback();
                return;
            }

            const fallback = window.prompt('Copy your resume link', resumeShareUrl);
            if (fallback !== null) {
                setShareFeedback('Copy the link above to share your resume.');
                resetFeedback();
            }
        } catch (error) {
            console.error(error);
            setShareFeedback('Unable to copy link automatically. Please copy it manually.');
            resetFeedback();
        }
    };

    const breadcrumbs: BreadcrumbItem[] = [
        {
            title: 'Dashboard',
            href: dashboard().url,
        },
        {
            title: 'Customize Resume',
            href: `/resumes/${resume.id}/customize`,
        },
        {
            title: 'Final Preview',
            href: `/resumes/${resume.id}/customize/final`,
        },
    ];

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title={`Final Preview · ${resume.title}`} />
            <div className="mx-auto max-w-6xl p-6">
                <div className="mb-6 flex flex-wrap items-center gap-3">
                    <button
                        type="button"
                        onClick={handleBack}
                        className="inline-flex items-center gap-2 rounded-full border border-violet-200 px-3 py-2 text-sm font-medium text-violet-700 transition hover:bg-violet-50"
                    >
                        <ArrowLeft className="h-4 w-4" />
                        Back to Skills
                    </button>
                    <div className="rounded-md bg-violet-50 px-3 py-1 text-sm font-medium text-violet-700">{resume.title}</div>
                    <div className="text-sm text-gray-500">Final Preview</div>
                </div>

                <div className="rounded-3xl border border-violet-100 bg-white/80 p-8 text-center shadow-xl">
                    <p className="text-2xl font-semibold text-gray-900">Congrats! Your Ultimate AI generated Resume is ready!</p>
                    <p className="mt-2 text-gray-500">
                        You can download your resume or share a unique resume URL with friends and family.
                    </p>
                    <div className="mt-6 flex flex-wrap justify-center gap-4">
                        <button
                            type="button"
                            onClick={handleDownload}
                            className="inline-flex items-center gap-2 rounded-full bg-violet-500 px-6 py-3 text-sm font-semibold text-white shadow-lg transition hover:bg-violet-600"
                        >
                            <Download className="h-4 w-4" />
                            Download
                        </button>
                        <button
                            type="button"
                            onClick={handleShare}
                            className="inline-flex items-center gap-2 rounded-full border border-violet-300 px-6 py-3 text-sm font-semibold text-violet-600 shadow-sm transition hover:bg-violet-50"
                        >
                            <Share2 className="h-4 w-4" />
                            Share
                        </button>
                    </div>
                    {shareFeedback && <p className="mt-3 text-sm text-violet-600">{shareFeedback}</p>}
                </div>

                <div className="mt-8 rounded-3xl border border-gray-200 bg-slate-50 p-6 shadow-inner">
                    <div className="flex justify-center">
                        <div className="prose max-w-none" dangerouslySetInnerHTML={{ __html: previewHtml }} />
                    </div>
                </div>
            </div>
        </AppLayout>
    );
}
