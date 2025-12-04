import { FormEvent, useMemo, useState } from 'react';
import { useEffect } from 'react';
import { Head, router, useForm, usePage } from '@inertiajs/react';
import AppLayout from '@/layouts/app-layout';
import { dashboard } from '@/routes';
import { type BreadcrumbItem } from '@/types';
import { ArrowLeft, ArrowRight, Sparkles } from 'lucide-react';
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
	draftPreviewSlices,
	readDraftSection,
	writeDraftSection,
	type DraftPersonalInfo,
} from '@/lib/resumeDrafts';

type SummaryPageProps = {
	resume: { id: number; title: string; status: string; theme_id?: number | null };
	accent: string;
	personalInfo?: PreviewPersonalInfo;
	previewExperiences?: PreviewExperience[];
	previewEducations?: PreviewEducation[];
	previewSkills?: PreviewSkill[];
} & Record<string, unknown>;

type AiSuggestion = {
	level: string;
	summary: string;
};

export default function Summary() {
	const { props } = usePage<SummaryPageProps>();
	const { resume, personalInfo, accent, previewExperiences, previewEducations, previewSkills } = props;
	const draftPersonalInfo = useMemo(
		() => readDraftSection(resume.id, 'personalInfo') as DraftPersonalInfo | undefined,
		[resume.id],
	);

	const { data, setData, post, processing, errors } = useForm<PreviewPersonalInfo>({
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

	const [suggestions, setSuggestions] = useState<AiSuggestion[]>([]);
	const [aiError, setAiError] = useState<string | null>(null);
	const [isGenerating, setIsGenerating] = useState(false);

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
		() => buildPreviewHtml(data, accent, previewExperienceData, previewEducationData, previewSkillData),
		[data, accent, previewExperienceData, previewEducationData, previewSkillData],
	);

	const handleBack = () => {
		router.visit(`/resumes/${resume.id}/customize`);
	};

	const handleNext = () => {
		if (processing) return;

		post(`/resumes/${resume.id}/personal-info`, {
			preserveScroll: true,
			preserveState: true,
			onSuccess: () => {
				clearDraftSections(resume.id, ['personalInfo']);
				router.visit(`/resumes/${resume.id}/customize/experience`);
			},
		});
	};

	const handleSave = (event: FormEvent) => {
		event.preventDefault();
		post(`/resumes/${resume.id}/personal-info`, {
			preserveScroll: true,
			preserveState: true,
			onSuccess: () => clearDraftSections(resume.id, ['personalInfo']),
		});
	};

	const postSuggestions = async (xsrfToken?: string) => {
		return fetch(`/resumes/${resume.id}/summary/suggestions`, {
			method: 'POST',
			headers: {
				'Content-Type': 'application/json',
				Accept: 'application/json',
				'X-Requested-With': 'XMLHttpRequest',
				...(xsrfToken ? { 'X-XSRF-TOKEN': xsrfToken } : {}),
			},
			body: JSON.stringify({
				job_title: data.job_title,
				summary: data.summary,
			}),
			credentials: 'include',
		});
	};

	const generateSuggestions = async () => {
		if (isGenerating) return;
		setIsGenerating(true);
		setAiError(null);

		try {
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
				| { suggestions?: AiSuggestion[]; message?: string }
				| null;

			if (!response.ok || !payload) {
				throw new Error(payload?.message ?? 'Unable to generate suggestions right now.');
			}

			if (Array.isArray(payload.suggestions)) {
				setSuggestions(
					payload.suggestions
						.filter(
							(suggestion): suggestion is AiSuggestion =>
								typeof suggestion?.level === 'string' && typeof suggestion?.summary === 'string',
						)
						.map((suggestion) => ({
							level: suggestion.level,
							summary: suggestion.summary,
						})),
				);
				if (!payload.suggestions.length) {
					setAiError('No suggestions were returned. Try again with more details.');
				}
			} else {
				setSuggestions([]);
				setAiError('AI response was not understood. Please try again.');
			}
		} catch (error) {
			setAiError(error instanceof Error ? error.message : 'Unable to generate suggestions right now.');
		} finally {
			setIsGenerating(false);
		}
	};

	const applySuggestion = (summaryText: string) => {
		setData('summary', summaryText);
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
			title: 'Summary',
			href: `/resumes/${resume.id}/customize/summary`,
		},
	];

	return (
		<AppLayout breadcrumbs={breadcrumbs}>
			<Head title={`Summary · ${resume.title}`} />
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
					<div className="text-sm text-gray-500">Professional Summary</div>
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
						<div className="flex flex-col gap-4 border-b border-violet-100 px-6 py-5 sm:flex-row sm:items-center sm:justify-between">
							<div>
								<h2 className="text-lg font-semibold text-gray-900">Summary</h2>
								<p className="text-sm text-gray-500">Add Summary for your job title</p>
							</div>
							<button
								type="button"
								onClick={generateSuggestions}
								disabled={isGenerating}
								className="inline-flex items-center gap-2 rounded-full bg-white px-4 py-2 text-sm font-semibold text-violet-700 shadow-[0_0_0_1px_rgba(124,58,237,0.25)] transition hover:bg-violet-50 disabled:cursor-not-allowed disabled:opacity-70"
							>
								<Sparkles className="h-4 w-4" />
								{isGenerating ? 'Generating…' : 'Generate from AI'}
							</button>
						</div>

						<form onSubmit={handleSave} className="space-y-6 p-6">
							<div>
								<label className="block text-sm font-medium text-gray-700">Add Summary</label>
								<textarea
									maxLength={1200}
									rows={10}
									className="mt-2 w-full rounded-xl border border-violet-100 bg-white px-4 py-3 text-sm text-gray-900 shadow-sm transition focus:border-violet-400 focus:outline-none focus:ring-2 focus:ring-violet-200/60"
									value={data.summary}
									onChange={(event) => setData('summary', event.target.value)}
								/>
								{errors.summary && <p className="mt-1 text-xs text-red-600">{errors.summary}</p>}
							</div>

							{(aiError || suggestions.length > 0) && (
								<div className="space-y-4 rounded-xl border border-dashed border-violet-200 bg-violet-50/60 p-4 text-sm text-gray-600">
									{aiError && <p className="rounded-md bg-red-50 px-3 py-2 text-xs text-red-600">{aiError}</p>}
									{suggestions.length > 0 && (
										<div className="space-y-3">
											{suggestions.map((suggestion) => (
												<div key={suggestion.level} className="rounded-xl border border-violet-100 bg-white p-4 text-gray-700 shadow-sm">
													<div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
														<div>
															<p className="text-xs font-semibold uppercase tracking-wide text-violet-600">
																{suggestion.level}
															</p>
															<p className="mt-2 text-sm leading-relaxed text-gray-800">{suggestion.summary}</p>
														</div>
														<button
															type="button"
															onClick={() => applySuggestion(suggestion.summary)}
															className="inline-flex items-center justify-center self-start rounded-full border border-violet-200 px-4 py-2 text-xs font-semibold text-violet-700 transition hover:bg-violet-100"
														>
															Use this summary
														</button>
													</div>
												</div>
										))}
									</div>
								)}
							</div>
							)}

							<div className="flex justify-end gap-3">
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
