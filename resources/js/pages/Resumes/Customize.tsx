import { FormEvent, useEffect, useMemo, useState } from 'react';
import { Head, router, useForm, usePage } from '@inertiajs/react';
import * as DropdownMenu from '@radix-ui/react-dropdown-menu';
import { ArrowRight } from 'lucide-react';
import AppLayout from '@/layouts/app-layout';
import { dashboard } from '@/routes';
import { type BreadcrumbItem } from '@/types';
import {
    PALETTE,
    buildPreviewHtml,
    type PreviewEducation,
    type PreviewExperience,
    type PreviewPersonalInfo,
    type PreviewSkill,
} from './previewTemplate';
import {
    clearDraftSections,
    draftPreviewSlices,
    readDraftSection,
    writeDraftSection,
    type DraftPersonalInfo,
} from '@/lib/resumeDrafts';

type PersonalInfo = PreviewPersonalInfo;

type CustomizePageProps = {
    resume: { id: number; title: string; status: string; theme_id?: number | null };
    personalInfo?: PersonalInfo;
    previewExperiences?: PreviewExperience[];
    previewEducations?: PreviewEducation[];
    previewSkills?: PreviewSkill[];
} & Record<string, unknown>;

const previewDataFrom = (data: PersonalInfo, fallback?: PreviewPersonalInfo): PreviewPersonalInfo => ({
    first_name: data.first_name ?? fallback?.first_name,
    last_name: data.last_name ?? fallback?.last_name,
    job_title: data.job_title ?? fallback?.job_title,
    address: data.address ?? fallback?.address,
    phone: data.phone ?? fallback?.phone,
    email: data.email ?? fallback?.email,
    summary: data.summary ?? fallback?.summary,
});

export default function Customize() {
    const { props } = usePage<CustomizePageProps>();
    const { resume, personalInfo, previewExperiences, previewEducations, previewSkills } = props;
    const draftPersonalInfo = useMemo(() => readDraftSection(resume.id, 'personalInfo') as DraftPersonalInfo | undefined, [resume.id]);

    const { data, setData, post, processing, errors } = useForm<PersonalInfo>({
        first_name: draftPersonalInfo?.first_name ?? personalInfo?.first_name ?? '',
        last_name: draftPersonalInfo?.last_name ?? personalInfo?.last_name ?? '',
        job_title: draftPersonalInfo?.job_title ?? personalInfo?.job_title ?? '',
        address: draftPersonalInfo?.address ?? personalInfo?.address ?? '',
        phone: draftPersonalInfo?.phone ?? personalInfo?.phone ?? '',
        email: draftPersonalInfo?.email ?? personalInfo?.email ?? '',
        summary: draftPersonalInfo?.summary ?? personalInfo?.summary ?? '',
    });

    useEffect(() => {
        writeDraftSection(resume.id, 'personalInfo', data);
    }, [resume.id, data]);

    const [themeId, setThemeId] = useState<number>(resume.theme_id ?? 1);

    const accentHex = useMemo(() => {
        return PALETTE.find((entry) => entry.id === themeId)?.hex ?? PALETTE[0].hex;
    }, [themeId]);

    const { first_name, last_name, job_title, address, phone, email } = data;
    const draftPreview = useMemo(() => draftPreviewSlices(resume.id), [resume.id]);
    const previewExperienceData = useMemo<PreviewExperience[]>(
        () => draftPreview.experiences ?? previewExperiences ?? [],
        [draftPreview, previewExperiences],
    );
    const previewEducationData = useMemo<PreviewEducation[]>(
        () => draftPreview.educations ?? previewEducations ?? [],
        [draftPreview, previewEducations],
    );
    const previewSkillData = useMemo<PreviewSkill[]>(
        () => draftPreview.skills ?? previewSkills ?? [],
        [draftPreview, previewSkills],
    );

    const previewHtml = useMemo(
        () =>
            buildPreviewHtml(
                previewDataFrom(
                    { first_name, last_name, job_title, address, phone, email },
                    { summary: personalInfo?.summary },
                ),
                accentHex,
                previewExperienceData,
                previewEducationData,
                previewSkillData,
            ),
        [
            first_name,
            last_name,
            job_title,
            address,
            phone,
            email,
            personalInfo?.summary,
            accentHex,
            previewExperienceData,
            previewEducationData,
            previewSkillData,
        ],
    );

    const canProceed = [first_name, last_name, job_title, address, phone, email].every(
        (value) => (value ?? '').toString().trim().length > 0,
    );

    const save = (event: FormEvent) => {
        event.preventDefault();
        post(`/resumes/${resume.id}/personal-info`, {
            preserveScroll: true,
            preserveState: true,
            onSuccess: () => clearDraftSections(resume.id, ['personalInfo']),
        });
    };

    const handleNext = () => {
        if (!canProceed || processing) return;

        post(`/resumes/${resume.id}/personal-info`, {
            preserveScroll: true,
            preserveState: true,
            onSuccess: () => {
                clearDraftSections(resume.id, ['personalInfo']);
                router.visit(`/resumes/${resume.id}/customize/summary`);
            },
        });
    };

    const handleThemeChange = (id: number) => {
        if (id === themeId) return;
        const previousTheme = themeId;
        setThemeId(id);

        router.post(
            `/resumes/${resume.id}/theme`,
            { theme_id: id },
            {
                preserveScroll: true,
                preserveState: true,
                onError: () => setThemeId(previousTheme),
            },
        );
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
    ];

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title={`Customize ${resume.title}`} />
            <div className="mx-auto max-w-7xl p-6">
                <div className="mb-6 flex items-center gap-3">
                    <div className="rounded-md bg-violet-50 px-3 py-1 text-sm font-medium text-violet-700">{resume.title}</div>
                    <div className="text-sm text-gray-500">Personal Detail</div>

                    <div className="ml-auto flex items-center gap-3">
                        <DropdownMenu.Root>
                            <DropdownMenu.Trigger asChild>
                                <button className="inline-flex items-center rounded-lg border border-violet-200 px-3 py-2 text-sm font-medium text-violet-700 transition hover:bg-violet-50">
                                    Theme
                                </button>
                            </DropdownMenu.Trigger>
                            <DropdownMenu.Content sideOffset={8} className="rounded-md border border-violet-100 bg-white p-3 shadow-lg">
                                <div className="mb-2 text-sm font-medium text-gray-700">Select Theme Color</div>
                                <div className="grid grid-cols-6 gap-2">
                                    {PALETTE.map((entry) => (
                                        <button
                                            key={entry.id}
                                            type="button"
                                            aria-label={`Theme ${entry.id}`}
                                            onClick={() => handleThemeChange(entry.id)}
                                            className="h-7 w-7 rounded-full transition hover:scale-105"
                                            style={{
                                                backgroundColor: entry.hex,
                                                boxShadow:
                                                    themeId === entry.id ? '0 0 0 3px rgba(124,58,237,0.4)' : undefined,
                                            }}
                                        />
                                    ))}
                                </div>
                            </DropdownMenu.Content>
                        </DropdownMenu.Root>

                        <button
                            type="button"
                            disabled={!canProceed || processing}
                            onClick={handleNext}
                            className="inline-flex items-center gap-2 rounded-full bg-violet-500 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-violet-600 disabled:cursor-not-allowed disabled:bg-violet-300"
                        >
                            Next
                            <ArrowRight className="h-4 w-4" />
                        </button>
                    </div>
                </div>

                <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
                    {/* Left: Form */}
                    <div className="rounded-2xl border-2 border-violet-200 bg-white shadow-lg">
                        <div className="rounded-t-2xl border-b-2 border-violet-200 bg-white p-6">
                            <div className="h-1 w-full rounded-full bg-violet-400" />
                            <div className="mt-6">
                                <h2 className="text-xl font-semibold text-gray-900">Personal Detail</h2>
                                <p className="text-sm text-gray-500">Get Started with the basic information</p>
                            </div>
                        </div>

                        <form onSubmit={save} className="space-y-5 p-6">
                            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                                <div>
                                    <label className="block text-sm font-medium">First Name</label>
                                    <input
                                        maxLength={40}
                                        className="mt-2 w-full rounded-lg border border-violet-100 bg-violet-50 px-3 py-2 text-gray-900 shadow-sm focus:border-violet-400 focus:outline-none focus:ring-2 focus:ring-violet-200"
                                        value={first_name}
                                        onChange={(event) => setData('first_name', event.target.value)}
                                    />
                                    {errors.first_name && <p className="mt-1 text-xs text-red-600">{errors.first_name}</p>}
                                </div>
                                <div>
                                    <label className="block text-sm font-medium">Last Name</label>
                                    <input
                                        maxLength={60}
                                        className="mt-2 w-full rounded-lg border border-violet-100 bg-violet-50 px-3 py-2 text-gray-900 shadow-sm focus:border-violet-400 focus:outline-none focus:ring-2 focus:ring-violet-200"
                                        value={last_name}
                                        onChange={(event) => setData('last_name', event.target.value)}
                                    />
                                    {errors.last_name && <p className="mt-1 text-xs text-red-600">{errors.last_name}</p>}
                                </div>
                            </div>

                            <div>
                                <label className="block text-sm font-medium">Job Title</label>
                                <input
                                    maxLength={120}
                                    className="mt-2 w-full rounded-lg border border-violet-100 bg-violet-50 px-3 py-2 text-gray-900 shadow-sm focus:border-violet-400 focus:outline-none focus:ring-2 focus:ring-violet-200"
                                    value={job_title}
                                    onChange={(event) => setData('job_title', event.target.value)}
                                />
                            </div>

                            <div>
                                <label className="block text-sm font-medium">Address</label>
                                <input
                                    maxLength={180}
                                    className="mt-2 w-full rounded-lg border border-violet-100 bg-violet-50 px-3 py-2 text-gray-900 shadow-sm focus:border-violet-400 focus:outline-none focus:ring-2 focus:ring-violet-200"
                                    value={address}
                                    onChange={(event) => setData('address', event.target.value)}
                                />
                            </div>

                            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                                <div>
                                    <label className="block text-sm font-medium">Phone</label>
                                    <input
                                        className="mt-2 w-full rounded-lg border border-violet-100 bg-violet-50 px-3 py-2 text-gray-900 shadow-sm focus:border-violet-400 focus:outline-none focus:ring-2 focus:ring-violet-200"
                                        value={phone}
                                        onChange={(event) => setData('phone', event.target.value)}
                                    />
                                </div>
                                <div>
                                    <label className="block text-sm font-medium">Email</label>
                                    <input
                                        type="email"
                                        className="mt-2 w-full rounded-lg border border-violet-100 bg-violet-50 px-3 py-2 text-gray-900 shadow-sm focus:border-violet-400 focus:outline-none focus:ring-2 focus:ring-violet-200"
                                        value={email}
                                        onChange={(event) => setData('email', event.target.value)}
                                    />
                                </div>
                            </div>

                            <div className="flex justify-end gap-3">
                                <button
                                    type="submit"
                                    disabled={processing}
                                    className="rounded-full bg-violet-600 px-5 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-violet-700 disabled:cursor-not-allowed disabled:bg-violet-300"
                                >
                                    Save
                                </button>
                            </div>
                        </form>
                    </div>

                    {/* Right: Live preview */}
                    <div className="rounded-xl border bg-white p-6 shadow-sm">
                        <div className="mb-4 text-sm font-medium text-gray-700">Preview</div>
                        <div className="h-[1000px] overflow-auto">
                            <div className="flex justify-center">
                                <div className="prose max-w-none" dangerouslySetInnerHTML={{ __html: previewHtml }} />
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </AppLayout>
    );
}
