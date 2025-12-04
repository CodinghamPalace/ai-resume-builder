import { FormEvent, useEffect, useMemo } from 'react';
import { Head, router, useForm, usePage } from '@inertiajs/react';
import AppLayout from '@/layouts/app-layout';
import { dashboard } from '@/routes';
import { type BreadcrumbItem } from '@/types';
import { ArrowLeft, ArrowRight, Minus, Plus } from 'lucide-react';
import {
    buildPreviewHtml,
    type PreviewEducation,
    type PreviewExperience,
    type PreviewPersonalInfo,
    type PreviewSkill,
} from './previewTemplate';
import {
    clearDraftSections,
    readDraftSection,
    writeDraftSection,
    type DraftEducation,
} from '@/lib/resumeDrafts';

type EducationPayload = {
    id?: number;
    institution_name?: string | null;
    degree?: string | null;
    major?: string | null;
    city?: string | null;
    state?: string | null;
    region?: string | null;
    start_date?: string | null;
    end_date?: string | null;
    description?: string | null;
    gpa?: string | number | null;
    order?: number | null;
};

type EducationForm = DraftEducation;

type FormState = {
    educations: EducationForm[];
};

type EducationPageProps = {
    resume: { id: number; title: string; status: string; theme_id?: number | null };
    accent: string;
    personalInfo?: PreviewPersonalInfo;
    experiences?: PreviewExperience[];
    educations?: EducationPayload[];
    skillsPreview?: PreviewSkill[];
} & Record<string, unknown>;

const emptyEducation = (): EducationForm => ({
    institution_name: '',
    degree: '',
    major: '',
    city: '',
    region: '',
    start_date: '',
    end_date: '',
    description: '',
    gpa: '',
});

export default function Education() {
    const { props } = usePage<EducationPageProps>();
    const { resume, accent, personalInfo, experiences, educations, skillsPreview } = props;

    const draftEducations = useMemo(
        () => readDraftSection(resume.id, 'educations') as EducationForm[] | undefined,
        [resume.id],
    );

    const initialEducations: EducationForm[] = draftEducations?.length
        ? draftEducations
        : educations?.length
        ? educations.map((education) => ({
              id: education.id,
              institution_name: education.institution_name ?? '',
              degree: education.degree ?? '',
              major: education.major ?? '',
              city: education.city ?? '',
              region: education.region ?? education.state ?? '',
              start_date: education.start_date ?? '',
              end_date: education.end_date ?? '',
              description: education.description ?? '',
              gpa: education.gpa ? String(education.gpa) : '',
              order: education.order ?? null,
          }))
        : [emptyEducation()];

    const { data, setData, post, processing, errors } = useForm<FormState>({
        educations: initialEducations,
    });

    useEffect(() => {
        writeDraftSection(resume.id, 'educations', data.educations);
    }, [resume.id, data.educations]);

    const previewExperiences = useMemo<PreviewExperience[]>(() => experiences ?? [], [experiences]);

    const previewEducations = useMemo<PreviewEducation[]>(
        () =>
            data.educations.map((education) => ({
                institutionName: education.institution_name,
                degree: education.degree,
                major: education.major,
                city: education.city,
                region: education.region,
                startDate: education.start_date,
                endDate: education.end_date,
                description: education.description,
            })),
        [data.educations],
    );

    const previewSkills = useMemo<PreviewSkill[]>(() => skillsPreview ?? [], [skillsPreview]);

    const previewHtml = useMemo(
        () =>
            buildPreviewHtml(
                (personalInfo ?? {}) as PreviewPersonalInfo,
                accent,
                previewExperiences,
                previewEducations,
                previewSkills,
            ),
        [personalInfo, accent, previewExperiences, previewEducations, previewSkills],
    );

    const handleBack = () => {
        router.visit(`/resumes/${resume.id}/customize/experience`);
    };

    const persistEducations = (onSuccess?: () => void) => {
        post(`/resumes/${resume.id}/educations`, {
            preserveScroll: true,
            preserveState: true,
            onSuccess: () => {
                clearDraftSections(resume.id, ['educations']);
                onSuccess?.();
            },
        });
    };

    const handleNext = () => {
        if (processing) return;
        persistEducations(() => router.visit(`/resumes/${resume.id}/customize/skills`));
    };

    const handleSave = (event: FormEvent) => {
        event.preventDefault();
        persistEducations();
    };

    const updateEducation = <Field extends keyof EducationForm>(
        index: number,
        field: Field,
        value: EducationForm[Field],
    ) => {
        setData((current) => ({
            educations: current.educations.map((education, currentIndex) =>
                currentIndex === index ? { ...education, [field]: value } : education,
            ),
        }));
    };

    const addEducation = () => {
        setData((current) => ({
            educations: [...current.educations, emptyEducation()],
        }));
    };

    const removeEducation = (index?: number) => {
        if (data.educations.length === 1) {
            return;
        }

        const targetIndex = typeof index === 'number' ? index : data.educations.length - 1;
        setData((current) => ({
            educations: current.educations.filter((_, currentIndex) => currentIndex !== targetIndex),
        }));
    };

    const getFieldError = (index: number, field: keyof EducationForm): string | undefined => {
        const apiField = field === 'region' ? 'state' : field;
        const key = `educations.${index}.${apiField}`;
        return (errors as Record<string, string | undefined>)[key];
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
            title: 'Education',
            href: `/resumes/${resume.id}/customize/education`,
        },
    ];

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title={`Education · ${resume.title}`} />
            <div className="mx-auto max-w-7xl p-6">
                <div className="mb-6 flex flex-wrap items-center gap-3">
                    <button
                        type="button"
                        onClick={handleBack}
                        className="inline-flex items-center gap-2 rounded-full border border-violet-200 px-3 py-2 text-sm font-medium text-violet-700 transition hover:bg-violet-50"
                    >
                        <ArrowLeft className="h-4 w-4" />
                        Back
                    </button>
                    <div className="rounded-md bg-violet-50 px-3 py-1 text-sm font-medium text-violet-700">{resume.title}</div>
                    <div className="text-sm text-gray-500">Education</div>
                    <div className="ml-auto flex items-center gap-3">
                        <button
                            type="button"
                            onClick={handleNext}
                            disabled={processing}
                            className="inline-flex items-center gap-2 rounded-full bg-violet-500 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-violet-600 disabled:cursor-not-allowed disabled:bg-violet-300"
                        >
                            Next
                            <ArrowRight className="h-4 w-4" />
                        </button>
                    </div>
                </div>

                <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
                    <div className="rounded-2xl border border-violet-200 bg-white shadow-sm">
                        <div className="border-b border-violet-100 px-6 py-5">
                            <h2 className="text-lg font-semibold text-gray-900">Education</h2>
                            <p className="text-sm text-gray-500">Add your academic background</p>
                        </div>

                        <form onSubmit={handleSave} className="space-y-5 p-6">
                            <div className="space-y-5">
                                {data.educations.map((education, index) => (
                                    <div key={education.id ?? index} className="space-y-4 rounded-xl border border-violet-100 bg-violet-50/60 p-4">
                                        <div className="flex flex-wrap items-center justify-between gap-2">
                                            <p className="text-sm font-semibold text-violet-700">Education {index + 1}</p>
                                            {data.educations.length > 1 && (
                                                <button
                                                    type="button"
                                                    onClick={() => removeEducation(index)}
                                                    className="inline-flex items-center gap-1 rounded-full border border-violet-200 px-2.5 py-1 text-xs font-semibold text-violet-600 transition hover:bg-violet-100"
                                                >
                                                    <Minus className="h-3.5 w-3.5" />
                                                    Remove
                                                </button>
                                            )}
                                        </div>

                                        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                                            <div>
                                                <label className="block text-sm font-medium text-gray-700">Institution Name</label>
                                                <input
                                                    className="mt-2 w-full rounded-lg border border-violet-100 bg-white px-3 py-2 text-sm text-gray-900 shadow-sm focus:border-violet-400 focus:outline-none focus:ring-2 focus:ring-violet-200"
                                                    value={education.institution_name}
                                                    onChange={(event) => updateEducation(index, 'institution_name', event.target.value)}
                                                />
                                                {getFieldError(index, 'institution_name') && (
                                                    <p className="mt-1 text-xs text-red-600">{getFieldError(index, 'institution_name')}</p>
                                                )}
                                            </div>
                                            <div>
                                                <label className="block text-sm font-medium text-gray-700">Degree</label>
                                                <input
                                                    className="mt-2 w-full rounded-lg border border-violet-100 bg-white px-3 py-2 text-sm text-gray-900 shadow-sm focus:border-violet-400 focus:outline-none focus:ring-2 focus:ring-violet-200"
                                                    value={education.degree}
                                                    onChange={(event) => updateEducation(index, 'degree', event.target.value)}
                                                />
                                                {getFieldError(index, 'degree') && (
                                                    <p className="mt-1 text-xs text-red-600">{getFieldError(index, 'degree')}</p>
                                                )}
                                            </div>
                                        </div>

                                        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                                            <div>
                                            <label className="block text-sm font-medium text-gray-700">Major / Program</label>
                                            <input
                                                className="mt-2 w-full rounded-lg border border-violet-100 bg-white px-3 py-2 text-sm text-gray-900 shadow-sm focus:border-violet-400 focus:outline-none focus:ring-2 focus:ring-violet-200"
                                                value={education.major}
                                                onChange={(event) => updateEducation(index, 'major', event.target.value)}
                                            />
                                            {getFieldError(index, 'major') && (
                                                <p className="mt-1 text-xs text-red-600">{getFieldError(index, 'major')}</p>
                                            )}
                                            </div>
                                            <div>
                                                <label className="block text-sm font-medium text-gray-700">GPA (optional)</label>
                                                <input
                                                    type="number"
                                                    step="0.01"
                                                    className="mt-2 w-full rounded-lg border border-violet-100 bg-white px-3 py-2 text-sm text-gray-900 shadow-sm focus:border-violet-400 focus:outline-none focus:ring-2 focus:ring-violet-200"
                                                    value={education.gpa}
                                                    onChange={(event) => updateEducation(index, 'gpa', event.target.value)}
                                                />
                                                {getFieldError(index, 'gpa') && (
                                                    <p className="mt-1 text-xs text-red-600">{getFieldError(index, 'gpa')}</p>
                                                )}
                                            </div>
                                        </div>

                                        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                                            <div>
                                                <label className="block text-sm font-medium text-gray-700">City</label>
                                                <input
                                                    className="mt-2 w-full rounded-lg border border-violet-100 bg-white px-3 py-2 text-sm text-gray-900 shadow-sm focus:border-violet-400 focus:outline-none focus:ring-2 focus:ring-violet-200"
                                                    value={education.city}
                                                    onChange={(event) => updateEducation(index, 'city', event.target.value)}
                                                />
                                                {getFieldError(index, 'city') && (
                                                    <p className="mt-1 text-xs text-red-600">{getFieldError(index, 'city')}</p>
                                                )}
                                            </div>
                                            <div>
                                                <label className="block text-sm font-medium text-gray-700">Region / State</label>
                                                <input
                                                    className="mt-2 w-full rounded-lg border border-violet-100 bg-white px-3 py-2 text-sm text-gray-900 shadow-sm focus:border-violet-400 focus:outline-none focus:ring-2 focus:ring-violet-200"
                                                    value={education.region}
                                                    onChange={(event) => updateEducation(index, 'region', event.target.value)}
                                                />
                                                {getFieldError(index, 'region') && (
                                                    <p className="mt-1 text-xs text-red-600">{getFieldError(index, 'region')}</p>
                                                )}
                                            </div>
                                        </div>

                                        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                                            <div>
                                                <label className="block text-sm font-medium text-gray-700">Start Date</label>
                                                <input
                                                    type="date"
                                                    className="mt-2 w-full rounded-lg border border-violet-100 bg-white px-3 py-2 text-sm text-gray-900 shadow-sm focus:border-violet-400 focus:outline-none focus:ring-2 focus:ring-violet-200"
                                                    value={education.start_date}
                                                    onChange={(event) => updateEducation(index, 'start_date', event.target.value)}
                                                />
                                                {getFieldError(index, 'start_date') && (
                                                    <p className="mt-1 text-xs text-red-600">{getFieldError(index, 'start_date')}</p>
                                                )}
                                            </div>
                                            <div>
                                                <label className="block text-sm font-medium text-gray-700">End Date</label>
                                                <input
                                                    type="date"
                                                    className="mt-2 w-full rounded-lg border border-violet-100 bg-white px-3 py-2 text-sm text-gray-900 shadow-sm focus:border-violet-400 focus:outline-none focus:ring-2 focus:ring-violet-200"
                                                    value={education.end_date}
                                                    onChange={(event) => updateEducation(index, 'end_date', event.target.value)}
                                                />
                                                {getFieldError(index, 'end_date') && (
                                                    <p className="mt-1 text-xs text-red-600">{getFieldError(index, 'end_date')}</p>
                                                )}
                                            </div>
                                        </div>

                                        <div>
                                            <label className="block text-sm font-medium text-gray-700">Highlights / Description</label>
                                            <textarea
                                                rows={4}
                                                className="mt-2 w-full rounded-lg border border-violet-100 bg-white px-3 py-2 text-sm text-gray-900 shadow-sm transition focus:border-violet-400 focus:outline-none focus:ring-2 focus:ring-violet-200"
                                                value={education.description}
                                                onChange={(event) => updateEducation(index, 'description', event.target.value)}
                                            />
                                            {getFieldError(index, 'description') && (
                                                <p className="mt-1 text-xs text-red-600">{getFieldError(index, 'description')}</p>
                                            )}
                                        </div>
                                    </div>
                                ))}
                            </div>

                            <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                                <div className="flex items-center gap-2">
                                    <button
                                        type="button"
                                        onClick={addEducation}
                                        className="inline-flex items-center gap-2 rounded-full border border-violet-300 px-3 py-1.5 text-xs font-semibold text-violet-600 transition hover:bg-violet-50"
                                    >
                                        <Plus className="h-4 w-4" />
                                        Add More Education
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => removeEducation()}
                                        disabled={data.educations.length === 1}
                                        className="inline-flex items-center gap-2 rounded-full border border-violet-300 px-3 py-1.5 text-xs font-semibold text-violet-600 transition hover:bg-violet-50 disabled:cursor-not-allowed disabled:opacity-60"
                                    >
                                        <Minus className="h-4 w-4" />
                                        Remove
                                    </button>
                                </div>
                                <button
                                    type="submit"
                                    disabled={processing}
                                    className="rounded-full bg-violet-500 px-5 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-violet-600 disabled:cursor-not-allowed disabled:bg-violet-300"
                                >
                                    Save
                                </button>
                            </div>
                        </form>
                    </div>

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
