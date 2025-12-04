import { FormEvent, useEffect, useMemo, useRef, useState } from 'react';
import { Head, router, useForm, usePage } from '@inertiajs/react';
import AppLayout from '@/layouts/app-layout';
import { dashboard } from '@/routes';
import { type BreadcrumbItem } from '@/types';
import {
    ArrowLeft,
    ArrowRight,
    Bold,
    Italic,
    Link2,
    List,
    ListOrdered,
    Minus,
    Plus,
    Sparkles,
    Underline,
} from 'lucide-react';
import {
    buildPreviewHtml,
    type PreviewEducation,
    type PreviewExperience,
    type PreviewPersonalInfo,
    type PreviewSkill,
} from './previewTemplate';
import { ensureCsrfToken, getXsrfCookieToken } from '@/lib/csrf';
import {
    clearDraftSections,
    readDraftSection,
    writeDraftSection,
    type DraftExperience,
} from '@/lib/resumeDrafts';

type ExperiencePayload = {
    id: number;
    position_title?: string | null;
    company_name?: string | null;
    city?: string | null;
    state?: string | null;
    region?: string | null;
    start_date?: string | null;
    end_date?: string | null;
    is_current?: boolean | null;
    description?: string | null;
    order?: number | null;
};

type ExperiencePageProps = {
    resume: { id: number; title: string; status: string; theme_id?: number | null };
    accent: string;
    personalInfo?: PreviewPersonalInfo;
    experiences?: ExperiencePayload[];
    educationPreview?: PreviewEducation[];
    skillsPreview?: PreviewSkill[];
} & Record<string, unknown>;

type ExperienceForm = DraftExperience;

type SummaryHistory = {
    stack: string[];
    pointer: number;
};

type FormState = {
    experiences: ExperienceForm[];
};

const emptyExperience = (): ExperienceForm => ({
    position_title: '',
    company_name: '',
    city: '',
    region: '',
    start_date: '',
    end_date: '',
    summary: '',
    isCurrent: false,
    listStyle: 'bulleted',
});

type ToolbarAction = 'bold' | 'italic' | 'underline' | 'bulleted' | 'numbered' | 'link';

const toolbarButtons: Array<{ icon: typeof Bold; label: string; action: ToolbarAction }> = [
    { icon: Bold, label: 'Bold', action: 'bold' },
    { icon: Italic, label: 'Italic', action: 'italic' },
    { icon: Underline, label: 'Underline', action: 'underline' },
    { icon: List, label: 'Bulleted list', action: 'bulleted' },
    { icon: ListOrdered, label: 'Numbered list', action: 'numbered' },
    { icon: Link2, label: 'Insert link', action: 'link' },
];

const LIST_PREFIX_PATTERN = /^\s*(?:[-*•+]\s*|\d+[.)]\s*)+/;

const normalizeListLine = (value: string): string => value.replace(LIST_PREFIX_PATTERN, '').trim();

export default function Experience() {
    const { props } = usePage<ExperiencePageProps>();
    const { resume, accent, personalInfo, experiences, educationPreview, skillsPreview } = props;

    const [activeExperienceIndex, setActiveExperienceIndex] = useState<number | null>(null);
    const [isGenerating, setIsGenerating] = useState(false);
    const [aiError, setAiError] = useState<string | null>(null);

    const summaryRef = useRef<HTMLTextAreaElement[]>([]);
    const summaryHistoryRef = useRef<SummaryHistory[]>([]);

    const draftExperiences = useMemo(
        () => readDraftSection(resume.id, 'experiences') as ExperienceForm[] | undefined,
        [resume.id],
    );

    const initialExperiences: ExperienceForm[] = draftExperiences?.length
        ? draftExperiences
        : experiences?.length
        ? experiences.map((experience) => ({
              id: experience.id,
              position_title: experience.position_title ?? '',
              company_name: experience.company_name ?? '',
              city: experience.city ?? '',
              region: experience.region ?? experience.state ?? '',
              start_date: experience.start_date ?? '',
              end_date: experience.end_date ?? '',
              summary: experience.description ?? '',
              isCurrent: Boolean(experience.is_current) || (!experience.end_date && !!experience.start_date),
              order: experience.order ?? null,
              listStyle: 'bulleted',
          }))
        : [emptyExperience()];

    const { data, setData, post, processing, errors } = useForm<FormState>({
        experiences: initialExperiences,
    });

    useEffect(() => {
        writeDraftSection(resume.id, 'experiences', data.experiences);
    }, [resume.id, data.experiences]);

    summaryRef.current = summaryRef.current.slice(0, data.experiences.length);
    if (summaryHistoryRef.current.length === 0) {
        summaryHistoryRef.current = initialExperiences.map((experience) => ({
            stack: [experience.summary],
            pointer: 0,
        }));
    }
    summaryHistoryRef.current = summaryHistoryRef.current.slice(0, data.experiences.length);

    const ensureHistoryEntry = (index: number): SummaryHistory => {
        if (!summaryHistoryRef.current[index]) {
            summaryHistoryRef.current[index] = {
                stack: [data.experiences[index]?.summary ?? ''],
                pointer: 0,
            };
        }

        return summaryHistoryRef.current[index];
    };

    const pushSummaryHistory = (index: number, value: string) => {
        const history = ensureHistoryEntry(index);
        if (history.stack[history.pointer] === value) {
            return;
        }

        history.stack = history.stack.slice(0, history.pointer + 1);
        history.stack.push(value);
        history.pointer = history.stack.length - 1;
    };

    const previewExperiences = useMemo<PreviewExperience[]>(
        () =>
            data.experiences.map((experience) => ({
                positionTitle: experience.position_title,
                companyName: experience.company_name,
                city: experience.city,
                region: experience.region,
                startDate: experience.start_date,
                endDate: experience.end_date,
                isCurrent: experience.isCurrent || experience.end_date.trim().length === 0,
                summary: experience.summary,
                listStyle: experience.listStyle,
            })),
        [data.experiences],
    );

    const previewEducations = useMemo<PreviewEducation[]>(() => educationPreview ?? [], [educationPreview]);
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
        router.visit(`/resumes/${resume.id}/customize/summary`);
    };

    const persistExperiences = (onSuccess?: () => void) => {
        post(`/resumes/${resume.id}/experiences`, {
            preserveScroll: true,
            preserveState: true,
            onSuccess: () => {
                clearDraftSections(resume.id, ['experiences']);
                onSuccess?.();
            },
        });
    };

    const handleSave = (event: FormEvent) => {
        event.preventDefault();
        persistExperiences();
    };

    const handleNext = () => {
        if (processing) return;
        persistExperiences(() => router.visit(`/resumes/${resume.id}/customize/education`));
    };

    const updateExperience = <Field extends keyof ExperienceForm>(
        index: number,
        field: Field,
        value: ExperienceForm[Field],
        options?: { skipHistory?: boolean },
    ) => {
        if (field === 'summary' && typeof value === 'string' && !options?.skipHistory) {
            pushSummaryHistory(index, value);
        }

        setData((current) => {
            const nextExperiences = current.experiences.map((experience, currentIndex) =>
                currentIndex === index ? { ...experience, [field]: value } : experience,
            );

            return {
                experiences: nextExperiences,
            };
        });

        if (field === 'summary' && activeExperienceIndex === index) {
            setAiError(null);
        }
    };

    const addExperience = () => {
        summaryHistoryRef.current.push({ stack: [''], pointer: 0 });
        setData((current) => ({
            experiences: [...current.experiences, emptyExperience()],
        }));
    };

    const removeExperience = (index?: number) => {
        if (data.experiences.length === 1) {
            return;
        }

        const targetIndex = typeof index === 'number' ? index : data.experiences.length - 1;
        summaryRef.current.splice(targetIndex, 1);
        summaryHistoryRef.current.splice(targetIndex, 1);
        setData((current) => ({
            experiences: current.experiences.filter((_, currentIndex) => currentIndex !== targetIndex),
        }));
    };

    const applyHistoryValue = (index: number, pointer: number) => {
        const history = ensureHistoryEntry(index);
        history.pointer = pointer;
        const value = history.stack[pointer];

        updateExperience(index, 'summary', value, { skipHistory: true });

        requestAnimationFrame(() => {
            const textarea = summaryRef.current[index];
            if (!textarea) return;
            textarea.focus();
            textarea.value = value;
            const caret = value.length;
            textarea.setSelectionRange(caret, caret);
        });
    };

    const undoSummary = (index: number) => {
        const history = ensureHistoryEntry(index);
        if (history.pointer === 0) {
            return;
        }

        applyHistoryValue(index, history.pointer - 1);
    };

    const redoSummary = (index: number) => {
        const history = ensureHistoryEntry(index);
        if (history.pointer >= history.stack.length - 1) {
            return;
        }

        applyHistoryValue(index, history.pointer + 1);
    };

    const handleSummaryKeyDown = (index: number, event: React.KeyboardEvent<HTMLTextAreaElement>) => {
        const isModifier = event.metaKey || event.ctrlKey;
        if (!isModifier) {
            return;
        }

        const key = event.key.toLowerCase();
        if (key === 'z') {
            event.preventDefault();
            if (event.shiftKey) {
                redoSummary(index);
            } else {
                undoSummary(index);
            }
        } else if (key === 'y') {
            event.preventDefault();
            redoSummary(index);
        }
    };

    const applySummaryMutation = (
        index: number,
        mutate: (payload: { value: string; selectionStart: number; selectionEnd: number }) => {
            value: string;
            selectionStart: number;
            selectionEnd: number;
        } | null,
    ) => {
        const textarea = summaryRef.current[index];
        if (!textarea) {
            return;
        }

        const { value, selectionStart, selectionEnd } = textarea;
        const result = mutate({ value, selectionStart, selectionEnd });
        if (!result) {
            return;
        }

        textarea.value = result.value;
        updateExperience(index, 'summary', result.value);

        requestAnimationFrame(() => {
            const target = summaryRef.current[index];
            if (!target) return;
            target.focus();
            target.setSelectionRange(result.selectionStart, result.selectionEnd);
        });
    };

    const handleToolbarAction = (action: ToolbarAction, index: number) => {
        switch (action) {
            case 'bold':
                applySummaryMutation(index, ({ value, selectionStart, selectionEnd }) => {
                    const selected = value.slice(selectionStart, selectionEnd);
                    const placeholder = 'Bold text';
                    const content = selected || placeholder;
                    const wrapped = `**${content}**`;
                    const nextValue = value.slice(0, selectionStart) + wrapped + value.slice(selectionEnd);
                    const start = selectionStart + 2;
                    const end = selectionStart + 2 + content.length;
                    return {
                        value: nextValue,
                        selectionStart: start,
                        selectionEnd: end,
                    };
                });
                return;
            case 'italic':
                applySummaryMutation(index, ({ value, selectionStart, selectionEnd }) => {
                    const selected = value.slice(selectionStart, selectionEnd);
                    const placeholder = 'Italic text';
                    const content = selected || placeholder;
                    const wrapped = `_${content}_`;
                    const nextValue = value.slice(0, selectionStart) + wrapped + value.slice(selectionEnd);
                    const start = selectionStart + 1;
                    const end = selectionStart + 1 + content.length;
                    return {
                        value: nextValue,
                        selectionStart: start,
                        selectionEnd: end,
                    };
                });
                return;
            case 'underline':
                applySummaryMutation(index, ({ value, selectionStart, selectionEnd }) => {
                    const selected = value.slice(selectionStart, selectionEnd);
                    const placeholder = 'Underlined text';
                    const content = selected || placeholder;
                    const wrapped = `<u>${content}</u>`;
                    const nextValue = value.slice(0, selectionStart) + wrapped + value.slice(selectionEnd);
                    const start = selectionStart + 3;
                    const end = selectionStart + 3 + content.length;
                    return {
                        value: nextValue,
                        selectionStart: start,
                        selectionEnd: end,
                    };
                });
                return;
            case 'bulleted':
                setData((current) => ({
                    experiences: current.experiences.map((experience, currentIndex) => {
                        if (currentIndex !== index) {
                            return experience;
                        }

                        const nextStyle = experience.listStyle === 'bulleted' ? 'plain' : 'bulleted';
                        return { ...experience, listStyle: nextStyle };
                    }),
                }));
                return;
            case 'numbered':
                setData((current) => ({
                    experiences: current.experiences.map((experience, currentIndex) => {
                        if (currentIndex !== index) {
                            return experience;
                        }

                        const nextStyle = experience.listStyle === 'numbered' ? 'plain' : 'numbered';
                        return { ...experience, listStyle: nextStyle };
                    }),
                }));
                return;
            case 'link':
                applySummaryMutation(index, ({ value, selectionStart, selectionEnd }) => {
                    const selected = value.slice(selectionStart, selectionEnd);
                    const placeholder = 'Link text';
                    const content = selected || placeholder;
                    const url = 'https://example.com';
                    const wrapped = `[${content}](${url})`;
                    const nextValue = value.slice(0, selectionStart) + wrapped + value.slice(selectionEnd);
                    const start = selectionStart + content.length + 3; // position inside parentheses
                    const end = start + url.length;
                    return {
                        value: nextValue,
                        selectionStart: start,
                        selectionEnd: end,
                    };
                });
                return;
            default:
                return;
        }
    };

    const handleGenerateFromAi = async (index: number) => {
        const experience = data.experiences[index];
        if (!experience) {
            return;
        }

        const positionTitle = experience.position_title.trim();
        if (positionTitle === '') {
            setActiveExperienceIndex(index);
            setAiError('Add a position title before requesting AI suggestions.');
            return;
        }

        setActiveExperienceIndex(index);
        setIsGenerating(true);
        setAiError(null);

        try {
            const postSuggestions = async (xsrfToken?: string) =>
                fetch(`/resumes/${resume.id}/experience/suggestions`, {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                        Accept: 'application/json',
                        'X-Requested-With': 'XMLHttpRequest',
                        ...(xsrfToken ? { 'X-XSRF-TOKEN': xsrfToken } : {}),
                    },
                    credentials: 'include',
                    body: JSON.stringify({
                        position_title: positionTitle,
                        company_name: experience.company_name,
                        city: experience.city,
                        region: experience.region,
                        summary: experience.summary,
                        is_current: experience.isCurrent || experience.end_date.trim().length === 0,
                        start_date: experience.start_date || null,
                        end_date: experience.end_date || null,
                    }),
                });

                const attempt = async (forceRefresh = false) => {
                    await ensureCsrfToken(forceRefresh ? { forceRefresh: true } : undefined);
                    const xsrfToken = getXsrfCookieToken();
                    if (!xsrfToken) {
                        throw new Error('Unable to determine CSRF token. Refresh and try again.');
                    }
                    return postSuggestions(xsrfToken);
                };

            let response = await attempt(false);
            if (response.status === 419) {
                response = await attempt(true);
            }

            const payload = (await response.json().catch(() => null)) as
                | { bullets?: string[]; message?: string }
                | null;

            if (!response.ok || !payload) {
                throw new Error(payload?.message ?? 'Unable to generate suggestions right now.');
            }

            if (Array.isArray(payload.bullets) && payload.bullets.length > 0) {
                const formatted = payload.bullets
                    .filter((entry): entry is string => typeof entry === 'string')
                    .map((entry) => normalizeListLine(entry))
                    .map((entry) => entry.trim())
                    .filter((entry) => entry.length > 0)
                    .join('\n');

                summaryRef.current[index]?.focus();
                updateExperience(index, 'summary', formatted);

                requestAnimationFrame(() => {
                    const textarea = summaryRef.current[index];
                    if (!textarea) return;
                    textarea.value = formatted;
                    const caret = formatted.length;
                    textarea.setSelectionRange(caret, caret);
                });

                setActiveExperienceIndex(null);
                setAiError(null);
            } else {
                setAiError('AI response was not understood. Please try again.');
            }
        } catch (error) {
            console.error(error);
            setActiveExperienceIndex(index);
            setAiError(error instanceof Error ? error.message : 'Unable to generate suggestions right now.');
        } finally {
            setIsGenerating(false);
        }
    };

    const getFieldError = (index: number, field: keyof ExperienceForm): string | undefined => {
        const apiField = field === 'isCurrent' ? 'is_current' : field === 'region' ? 'state' : field;
        const key = `experiences.${index}.${apiField}`;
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
            title: 'Professional Experience',
            href: `/resumes/${resume.id}/customize/experience`,
        },
    ];

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title={`Experience · ${resume.title}`} />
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
                    <div className="text-sm text-gray-500">Professional Experience</div>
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
                            <h2 className="text-lg font-semibold text-gray-900">Professional Experience</h2>
                            <p className="text-sm text-gray-500">Add your previous job experience</p>
                        </div>

                        <form onSubmit={handleSave} className="space-y-5 p-6">
                            <div className="space-y-5">
                                {data.experiences.map((experience, index) => (
                                    <div key={experience.id ?? index} className="space-y-4 rounded-xl border border-violet-100 bg-violet-50/60 p-4">
                                        <div className="flex flex-wrap items-center justify-between gap-2">
                                            <p className="text-sm font-semibold text-violet-700">Experience {index + 1}</p>
                                            {data.experiences.length > 1 && (
                                                <button
                                                    type="button"
                                                    onClick={() => removeExperience(index)}
                                                    className="inline-flex items-center gap-1 rounded-full border border-violet-200 px-2.5 py-1 text-xs font-semibold text-violet-600 transition hover:bg-violet-100"
                                                >
                                                    <Minus className="h-3.5 w-3.5" />
                                                    Remove
                                                </button>
                                            )}
                                        </div>
                                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                                        <div>
                                            <label className="block text-sm font-medium text-gray-700">Position Title</label>
                                            <input
                                                className="mt-2 w-full rounded-lg border border-violet-100 bg-white px-3 py-2 text-sm text-gray-900 shadow-sm focus:border-violet-400 focus:outline-none focus:ring-2 focus:ring-violet-200"
                                                value={experience.position_title}
                                                onChange={(event) => updateExperience(index, 'position_title', event.target.value)}
                                            />
                                            {getFieldError(index, 'position_title') && (
                                                <p className="mt-1 text-xs text-red-600">{getFieldError(index, 'position_title')}</p>
                                            )}
                                        </div>
                                        <div>
                                            <label className="block text-sm font-medium text-gray-700">Company Name</label>
                                            <input
                                                className="mt-2 w-full rounded-lg border border-violet-100 bg-white px-3 py-2 text-sm text-gray-900 shadow-sm focus:border-violet-400 focus:outline-none focus:ring-2 focus:ring-violet-200"
                                                value={experience.company_name}
                                                onChange={(event) => updateExperience(index, 'company_name', event.target.value)}
                                            />
                                            {getFieldError(index, 'company_name') && (
                                                <p className="mt-1 text-xs text-red-600">{getFieldError(index, 'company_name')}</p>
                                            )}
                                        </div>
                                    </div>

                                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                                        <div>
                                            <label className="block text-sm font-medium text-gray-700">City</label>
                                            <input
                                                className="mt-2 w-full rounded-lg border border-violet-100 bg-white px-3 py-2 text-sm text-gray-900 shadow-sm focus:border-violet-400 focus:outline-none focus:ring-2 focus:ring-violet-200"
                                                value={experience.city}
                                                onChange={(event) => updateExperience(index, 'city', event.target.value)}
                                            />
                                            {getFieldError(index, 'city') && (
                                                <p className="mt-1 text-xs text-red-600">{getFieldError(index, 'city')}</p>
                                            )}
                                        </div>
                                        <div>
                                            <label className="block text-sm font-medium text-gray-700">Region</label>
                                            <input
                                                className="mt-2 w-full rounded-lg border border-violet-100 bg-white px-3 py-2 text-sm text-gray-900 shadow-sm focus:border-violet-400 focus:outline-none focus:ring-2 focus:ring-violet-200"
                                                value={experience.region}
                                                onChange={(event) => updateExperience(index, 'region', event.target.value)}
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
                                                value={experience.start_date}
                                                onChange={(event) => updateExperience(index, 'start_date', event.target.value)}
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
                                                value={experience.end_date}
                                                onChange={(event) => updateExperience(index, 'end_date', event.target.value)}
                                            />
                                            {getFieldError(index, 'end_date') && (
                                                <p className="mt-1 text-xs text-red-600">{getFieldError(index, 'end_date')}</p>
                                            )}
                                        </div>
                                    </div>

                                        <div className="space-y-2">
                                        <div className="flex flex-wrap items-center justify-between gap-3">
                                            <label className="text-sm font-medium text-gray-700">Summary</label>
                                            <button
                                                type="button"
                                                onClick={() => handleGenerateFromAi(index)}
                                                disabled={isGenerating && activeExperienceIndex === index}
                                                className="inline-flex items-center gap-2 rounded-full bg-white px-3 py-1.5 text-xs font-semibold text-violet-700 shadow-[0_0_0_1px_rgba(124,58,237,0.2)] transition hover:bg-violet-50 disabled:cursor-not-allowed disabled:opacity-60"
                                            >
                                                <Sparkles className="h-4 w-4" />
                                                {isGenerating && activeExperienceIndex === index ? 'Generating…' : 'Generate from AI'}
                                            </button>
                                        </div>
                                        <div className="flex items-center gap-1 rounded-lg border border-violet-100 bg-white px-2 py-1">
                                            {toolbarButtons.map(({ icon: Icon, label, action }) => (
                                                <button
                                                    key={label}
                                                    type="button"
                                                    onClick={() => handleToolbarAction(action, index)}
                                                    onMouseDown={(event) => event.preventDefault()}
                                                    className={`rounded-md p-1 transition hover:bg-violet-50 hover:text-violet-600 ${
                                                        (action === 'bulleted' && experience.listStyle === 'bulleted') ||
                                                        (action === 'numbered' && experience.listStyle === 'numbered')
                                                            ? 'bg-violet-50 text-violet-600'
                                                            : 'text-gray-500'
                                                    }`}
                                                    aria-label={label}
                                                >
                                                    <Icon className="h-4 w-4" />
                                                </button>
                                            ))}
                                        </div>
                                        <textarea
                                            rows={5}
                                            ref={(element) => {
                                                if (element) {
                                                    summaryRef.current[index] = element;
                                                }
                                            }}
                                            className="w-full rounded-lg border border-violet-100 bg-white px-3 py-2 text-sm text-gray-900 shadow-sm transition focus:border-violet-400 focus:outline-none focus:ring-2 focus:ring-violet-200"
                                            value={experience.summary}
                                            onChange={(event) => updateExperience(index, 'summary', event.target.value)}
                                            onKeyDown={(event) => handleSummaryKeyDown(index, event)}
                                        />
                                        {getFieldError(index, 'summary') && (
                                            <p className="text-xs text-red-600">{getFieldError(index, 'summary')}</p>
                                        )}
                                        {aiError && activeExperienceIndex === index && (
                                            <p className="text-xs text-red-600">{aiError}</p>
                                        )}
                                        </div>
                                    </div>
                                ))}
                            </div>

                            <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                                <div className="flex items-center gap-2">
                                    <button
                                        type="button"
                                        onClick={addExperience}
                                        className="inline-flex items-center gap-2 rounded-full border border-violet-300 px-3 py-1.5 text-xs font-semibold text-violet-600 transition hover:bg-violet-50"
                                    >
                                        <Plus className="h-4 w-4" />
                                        Add More Experience
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => removeExperience()}
                                        disabled={data.experiences.length === 1}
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
