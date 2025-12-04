import { FormEvent, useEffect, useMemo } from 'react';
import { Head, router, useForm, usePage } from '@inertiajs/react';
import AppLayout from '@/layouts/app-layout';
import { dashboard } from '@/routes';
import { type BreadcrumbItem } from '@/types';
import { ArrowLeft, ArrowRight, Minus, Plus, Star } from 'lucide-react';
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
    type DraftSkill,
} from '@/lib/resumeDrafts';

const RATING_STEPS = [1, 2, 3, 4, 5];

type SkillPayload = {
    id?: number;
    skill_name?: string | null;
    proficiency_level?: number | null;
    category?: string | null;
    order?: number | null;
};

type SkillForm = DraftSkill;

type FormState = {
    skills: SkillForm[];
};

type SkillsPageProps = {
    resume: { id: number; title: string; status: string; theme_id?: number | null };
    accent: string;
    personalInfo?: PreviewPersonalInfo;
    experiences?: PreviewExperience[];
    educations?: PreviewEducation[];
    skills?: SkillPayload[];
} & Record<string, unknown>;

const emptySkill = (): SkillForm => ({
    skill_name: '',
    proficiency_level: 1,
    category: '',
});

export default function Skills() {
    const { props } = usePage<SkillsPageProps>();
    const { resume, accent, personalInfo, experiences, educations, skills } = props;

    const draftSkills = useMemo(() => readDraftSection(resume.id, 'skills') as SkillForm[] | undefined, [resume.id]);

    const initialSkills: SkillForm[] = draftSkills?.length
        ? draftSkills
        : skills?.length
        ? skills.map((skill) => ({
              id: skill.id,
              skill_name: skill.skill_name ?? '',
              proficiency_level: typeof skill.proficiency_level === 'number' ? skill.proficiency_level : 1,
              category: skill.category ?? '',
              order: skill.order ?? null,
          }))
        : [emptySkill()];

    const { data, setData, post, processing, errors } = useForm<FormState>({
        skills: initialSkills,
    });

    useEffect(() => {
        writeDraftSection(resume.id, 'skills', data.skills);
    }, [resume.id, data.skills]);

    const previewExperiences = useMemo<PreviewExperience[]>(() => experiences ?? [], [experiences]);
    const previewEducations = useMemo<PreviewEducation[]>(() => educations ?? [], [educations]);
    const previewSkills = useMemo<PreviewSkill[]>(
        () =>
            data.skills.map((skill) => ({
                name: skill.skill_name,
                level: skill.proficiency_level,
            })),
        [data.skills],
    );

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
        router.visit(`/resumes/${resume.id}/customize/education`);
    };

    const persistSkills = (onSuccess?: () => void) => {
        post(`/resumes/${resume.id}/skills`, {
            preserveScroll: true,
            preserveState: true,
            onSuccess: () => {
                clearDraftSections(resume.id, ['skills']);
                onSuccess?.();
            },
        });
    };

    const handleNext = () => {
        if (processing) return;
        persistSkills(() => router.visit(`/resumes/${resume.id}/customize/final`));
    };

    const handleSave = (event: FormEvent) => {
        event.preventDefault();
        persistSkills();
    };

    const updateSkill = <Field extends keyof SkillForm>(index: number, field: Field, value: SkillForm[Field]) => {
        setData((current) => ({
            skills: current.skills.map((skill, currentIndex) =>
                currentIndex === index ? { ...skill, [field]: value } : skill,
            ),
        }));
    };

    const addSkill = () => {
        setData((current) => ({
            skills: [...current.skills, emptySkill()],
        }));
    };

    const removeSkill = (index?: number) => {
        if (data.skills.length === 1) {
            return;
        }

        const targetIndex = typeof index === 'number' ? index : data.skills.length - 1;
        setData((current) => ({
            skills: current.skills.filter((_, currentIndex) => currentIndex !== targetIndex),
        }));
    };

    const getFieldError = (index: number, field: keyof SkillForm): string | undefined => {
        const key = `skills.${index}.${field}`;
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
            title: 'Skills',
            href: `/resumes/${resume.id}/customize/skills`,
        },
    ];

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title={`Skills · ${resume.title}`} />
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
                    <div className="text-sm text-gray-500">Skills</div>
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
                            <h2 className="text-lg font-semibold text-gray-900">Skills</h2>
                            <p className="text-sm text-gray-500">Add your top professional key skills</p>
                        </div>

                        <form onSubmit={handleSave} className="space-y-5 p-6">
                            <div className="space-y-5">
                                {data.skills.map((skill, index) => (
                                    <div key={skill.id ?? index} className="space-y-4 rounded-xl border border-violet-100 bg-violet-50/60 p-4">
                                        <div className="flex flex-wrap items-center justify-between gap-2">
                                            <p className="text-sm font-semibold text-violet-700">Skill {index + 1}</p>
                                            {data.skills.length > 1 && (
                                                <button
                                                    type="button"
                                                    onClick={() => removeSkill(index)}
                                                    className="inline-flex items-center gap-1 rounded-full border border-violet-200 px-2.5 py-1 text-xs font-semibold text-violet-600 transition hover:bg-violet-100"
                                                >
                                                    <Minus className="h-3.5 w-3.5" />
                                                    Remove
                                                </button>
                                            )}
                                        </div>

                                        <div>
                                            <label className="block text-sm font-medium text-gray-700">Name</label>
                                            <input
                                                className="mt-2 w-full rounded-lg border border-violet-100 bg-white px-3 py-2 text-sm text-gray-900 shadow-sm focus:border-violet-400 focus:outline-none focus:ring-2 focus:ring-violet-200"
                                                value={skill.skill_name}
                                                onChange={(event) => updateSkill(index, 'skill_name', event.target.value)}
                                            />
                                            {getFieldError(index, 'skill_name') && (
                                                <p className="mt-1 text-xs text-red-600">{getFieldError(index, 'skill_name')}</p>
                                            )}
                                        </div>

                                        <div className="flex flex-wrap items-center justify-between gap-3">
                                            <p className="text-sm font-medium text-gray-700">Proficiency</p>
                                            <div className="flex items-center gap-1">
                                                {RATING_STEPS.map((step) => {
                                                    const isActive = step <= skill.proficiency_level;
                                                    return (
                                                        <button
                                                            key={step}
                                                            type="button"
                                                            onClick={() => updateSkill(index, 'proficiency_level', step)}
                                                            className="p-1"
                                                            aria-label={`Set proficiency to ${step} star${step === 1 ? '' : 's'}`}
                                                        >
                                                            <Star
                                                                className="h-5 w-5"
                                                                stroke={isActive ? '#f97316' : '#d1d5db'}
                                                                fill={isActive ? '#f97316' : 'transparent'}
                                                            />
                                                        </button>
                                                    );
                                                })}
                                            </div>
                                        </div>
                                    </div>
                                ))}
                            </div>

                            <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                                <div className="flex items-center gap-2">
                                    <button
                                        type="button"
                                        onClick={addSkill}
                                        className="inline-flex items-center gap-2 rounded-full border border-violet-300 px-3 py-1.5 text-xs font-semibold text-violet-600 transition hover:bg-violet-50"
                                    >
                                        <Plus className="h-4 w-4" />
                                        Add More Skill
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => removeSkill()}
                                        disabled={data.skills.length === 1}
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
