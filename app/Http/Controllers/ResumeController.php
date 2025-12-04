<?php

namespace App\Http\Controllers;

use App\Models\Resume;
use App\Models\PersonalInfo;
use App\Models\Experience;
use App\Models\Education;
use App\Models\Skill;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Http;
use Inertia\Inertia;
use Inertia\Response;

class ResumeController extends Controller
{
    public function index(Request $request)
    {
        // Redirect to dashboard where the unified grid lives
        return redirect()->route('dashboard');
    }

    public function create(): Response
    {
        return Inertia::render('Resumes/Create');
    }

    public function store(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'title' => ['required', 'string', 'max:255'],
        ]);

        $resume = Resume::create([
            'user_id' => $request->user()->id,
            'title' => $validated['title'],
            'status' => 'draft',
        ]);
        // After creation go straight to customization screen
        return redirect()->route('resumes.customize', $resume)
            ->with('success', 'Resume created. Let’s add your personal details.');
    }

    public function show(Request $request, Resume $resume): Response|RedirectResponse
    {
        if ((int) $resume->getAttribute('user_id') !== (int) $request->user()->id) {
            abort(403);
        }

        return Inertia::render('Resumes/Show', [
            'resume' => $resume->only(['id','title','status','updated_at']),
        ]);
    }

    public function edit(Request $request, Resume $resume): Response
    {
        if ((int) $resume->getAttribute('user_id') !== (int) $request->user()->id) {
            abort(403);
        }

        return Inertia::render('Resumes/Edit', [
            'resume' => $resume->only(['id','title','status']),
        ]);
    }

    public function update(Request $request, Resume $resume): RedirectResponse
    {
        if ((int) $resume->getAttribute('user_id') !== (int) $request->user()->id) {
            abort(403);
        }

        $validated = $request->validate([
            'title' => ['required','string','max:255'],
        ]);

        $resume->update($validated);

        return redirect()->route('dashboard')->with('success', 'Resume updated.');
    }

    public function destroy(Request $request, Resume $resume): RedirectResponse
    {
        if ((int) $resume->getAttribute('user_id') !== (int) $request->user()->id) {
            abort(403);
        }

        $resume->delete();

        return redirect()->route('resumes.index')
            ->with('success', 'Resume deleted.');
    }

    public function download(Request $request, Resume $resume): RedirectResponse
    {
        if ((int) $resume->getAttribute('user_id') !== (int) $request->user()->id) {
            abort(403);
        }

        // Stub for now: wire UI, implement PDF export later
        return back()->with('info', 'Download coming soon');
    }

    // --- New customization flow ---

    public function customize(Request $request, Resume $resume)
    {
        if ((int) $resume->getAttribute('user_id') !== (int) $request->user()->id) {
            abort(403);
        }

        $resume->load(['personalInfo', 'experiences', 'educations', 'skills']);

        if ($request->boolean('continue') && $resume->progress_step && $resume->progress_step !== 'personal') {
            return redirect()->to($this->routeForProgressStep($resume));
        }

        $this->recordProgressStep($resume, 'personal');
        $preview = $this->finalPreviewPayload($resume);

        return Inertia::render('Resumes/Customize', [
            'resume' => $preview['resume'],
            'accent' => $preview['accent'],
            'personalInfo' => $preview['personalInfo'],
            'previewExperiences' => $preview['experiences'],
            'previewEducations' => $preview['educations'],
            'previewSkills' => $preview['skills'],
        ]);
    }

    public function generateSummarySuggestions(Request $request, Resume $resume)
    {
        if ((int) $resume->getAttribute('user_id') !== (int) $request->user()->id) {
            abort(403);
        }

        $validated = $request->validate([
            'job_title' => ['nullable','string','max:150'],
            'summary' => ['nullable','string','max:1200'],
            'industry' => ['nullable','string','max:120'],
        ]);

        // Build context describing the candidate so the model can respond even if we do not pass every field.
        $resume->loadMissing('personalInfo');

        $jobTitle = $validated['job_title']
            ?? $resume->personalInfo?->job_title
            ?? 'A highly motivated professional';

        $draft = $validated['summary'] ?? $resume->personalInfo?->summary ?? '';
        $industry = $validated['industry'] ?? '';

        $contextLines = [
            'You are writing a professional resume summary.',
            'Ensure each suggestion sounds confident, uses action verbs, and highlights impact.',
            'Keep each option between 50 and 100 words.',
        ];

        $contextLines[] = 'Primary job title: ' . $jobTitle;

        if ($industry !== '') {
            $contextLines[] = 'Industry focus: ' . $industry;
        }

        if ($draft !== '') {
            $contextLines[] = 'Existing summary draft: ' . $draft;
        }

        if ($resume->personalInfo) {
            $name = trim(($resume->personalInfo->first_name ?? '') . ' ' . ($resume->personalInfo->last_name ?? ''));
            if ($name !== '') {
                $contextLines[] = 'Candidate name: ' . $name;
            }

            $contactParts = array_filter([
                $resume->personalInfo->phone,
                $resume->personalInfo->email,
                $resume->personalInfo->address,
            ]);

            if (!empty($contactParts)) {
                $contextLines[] = 'Contact details (do not repeat in the summary): ' . implode(', ', $contactParts);
            }
        }

        $apiKey = config('services.openai.key');

        if ($draft === '') {
            $contextLines[] = 'No existing summary draft was provided; craft original summaries based on the job title.';
        }

        $contextLines[] = 'Return suggestions for Fresh Graduate, Junior Level, and Mid-Level experience levels.';

        if (!$apiKey) {
            return response()->json([
                'suggestions' => $this->fallbackSummarySuggestions($jobTitle, $draft),
                'message' => 'AI suggestions are offline; showing template summaries you can tweak.',
            ]);
        }

        try {
            $response = Http::withToken($apiKey)
                ->withOptions([
                    'verify' => false,
                    'curl' => [
                        CURLOPT_SSL_VERIFYPEER => false,
                        CURLOPT_SSL_VERIFYHOST => false,
                    ],
                ])
                ->withoutVerifying()
                ->acceptJson()
                ->post('https://api.openai.com/v1/chat/completions', [
                    'model' => config('services.openai.summary_model', 'gpt-4o-mini'),
                    'temperature' => 0.7,
                    'response_format' => ['type' => 'json_object'],
                    'messages' => [
                        [
                            'role' => 'system',
                            'content' => 'You are an expert resume writer. Respond strictly as JSON like {"suggestions":[{"level":"Fresh Graduate","summary":"..."},{"level":"Junior Level","summary":"..."},{"level":"Mid-Level","summary":"..."}]}. Each summary must be polished, professional, and 50-100 words.',
                        ],
                        [
                            'role' => 'user',
                            'content' => implode("\n", $contextLines),
                        ],
                    ],
                ]);

            if (!$response->successful()) {
                $message = $response->json('error.message') ?? 'Failed to generate suggestions.';
                throw new \RuntimeException($message);
            }

            $content = $response->json('choices.0.message.content');
            $decoded = $content ? json_decode($content, true) : null;

            $suggestions = [];
            if (is_array($decoded) && isset($decoded['suggestions']) && is_array($decoded['suggestions'])) {
                foreach ($decoded['suggestions'] as $entry) {
                    if (!is_array($entry)) {
                        continue;
                    }

                    $level = $entry['level'] ?? null;
                    $summaryText = $entry['summary'] ?? null;

                    if (!is_string($level) || !is_string($summaryText)) {
                        continue;
                    }

                    $suggestions[] = [
                        'level' => $level,
                        'summary' => $summaryText,
                    ];
                }
            }

            if (empty($suggestions)) {
                throw new \RuntimeException('AI response did not contain any suggestions.');
            }

            return response()->json([
                'suggestions' => $suggestions,
            ]);
        } catch (\Throwable $exception) {
            report($exception);

            return response()->json([
                'suggestions' => $this->fallbackSummarySuggestions($jobTitle, $draft),
                'message' => 'We could not reach the AI service, so here are template summaries you can refine.',
            ]);
        }
    }

    public function summary(Request $request, Resume $resume)
    {
        if ((int) $resume->getAttribute('user_id') !== (int) $request->user()->id) {
            abort(403);
        }

        $resume->load(['personalInfo', 'experiences', 'educations', 'skills']);
        $this->recordProgressStep($resume, 'summary');
        $preview = $this->finalPreviewPayload($resume);

        return Inertia::render('Resumes/Summary', [
            'resume' => $preview['resume'],
            'accent' => $preview['accent'],
            'personalInfo' => $preview['personalInfo'],
            'previewExperiences' => $preview['experiences'],
            'previewEducations' => $preview['educations'],
            'previewSkills' => $preview['skills'],
        ]);
    }

    public function experience(Request $request, Resume $resume)
    {
        if ((int) $resume->getAttribute('user_id') !== (int) $request->user()->id) {
            abort(403);
        }

        $resume->load(['personalInfo', 'experiences', 'educations', 'skills']);
        $this->recordProgressStep($resume, 'experience');
        $accent = $this->themeAccent($resume->theme_id);

        return Inertia::render('Resumes/Experience', [
            'resume' => $resume->only(['id','title','status','theme_id','progress_step']),
            'accent' => $accent,
            'personalInfo' => $resume->personalInfo?->only([
                'first_name','last_name','job_title','address','phone','email','summary'
            ]),
            'experiences' => $resume->experiences
                ->map(function (Experience $experience) {
                    return [
                        'id' => $experience->id,
                        'position_title' => $experience->position_title,
                        'company_name' => $experience->company_name,
                        'city' => $experience->city,
                        'state' => $experience->state,
                        'region' => $experience->state,
                        'start_date' => optional($experience->start_date)->format('Y-m-d'),
                        'end_date' => optional($experience->end_date)->format('Y-m-d'),
                        'is_current' => $experience->is_current,
                        'description' => $experience->description,
                        'order' => $experience->order,
                    ];
                })
                ->values(),
            'educationPreview' => $resume->educations
                ->map(function (Education $education) {
                    return [
                        'institutionName' => $education->institution_name,
                        'degree' => $education->degree,
                        'major' => $education->major,
                        'city' => $education->city,
                        'region' => $education->state,
                        'startDate' => optional($education->start_date)->format('Y-m-d'),
                        'endDate' => optional($education->end_date)->format('Y-m-d'),
                        'description' => $education->description,
                    ];
                })
                ->values(),
            'skillsPreview' => $resume->skills
                ->map(function (Skill $skill) {
                    return [
                        'name' => $skill->skill_name,
                        'level' => $skill->proficiency_level,
                    ];
                })
                ->values(),
        ]);
    }

    public function education(Request $request, Resume $resume)
    {
        if ((int) $resume->getAttribute('user_id') !== (int) $request->user()->id) {
            abort(403);
        }

        $resume->load(['personalInfo', 'experiences', 'educations', 'skills']);
        $this->recordProgressStep($resume, 'education');
        $accent = $this->themeAccent($resume->theme_id);

        return Inertia::render('Resumes/Education', [
            'resume' => $resume->only(['id','title','status','theme_id','progress_step']),
            'accent' => $accent,
            'personalInfo' => $resume->personalInfo?->only([
                'first_name','last_name','job_title','address','phone','email','summary'
            ]),
            'experiences' => $resume->experiences
                ->map(function (Experience $experience) {
                    return [
                        'positionTitle' => $experience->position_title,
                        'companyName' => $experience->company_name,
                        'city' => $experience->city,
                        'region' => $experience->state,
                        'startDate' => optional($experience->start_date)->format('Y-m-d'),
                        'endDate' => optional($experience->end_date)->format('Y-m-d'),
                        'isCurrent' => (bool) $experience->is_current,
                        'summary' => $experience->description,
                        'listStyle' => 'bulleted',
                    ];
                })
                ->values(),
            'educations' => $resume->educations
                ->map(function (Education $education) {
                    return [
                        'id' => $education->id,
                        'institution_name' => $education->institution_name,
                        'degree' => $education->degree,
                        'major' => $education->major,
                        'city' => $education->city,
                        'state' => $education->state,
                        'start_date' => optional($education->start_date)->format('Y-m-d'),
                        'end_date' => optional($education->end_date)->format('Y-m-d'),
                        'description' => $education->description,
                        'gpa' => $education->gpa,
                        'order' => $education->order,
                    ];
                })
                ->values(),
            'skillsPreview' => $resume->skills
                ->map(function (Skill $skill) {
                    return [
                        'name' => $skill->skill_name,
                        'level' => $skill->proficiency_level,
                    ];
                })
                ->values(),
        ]);
    }

    public function skills(Request $request, Resume $resume)
    {
        if ((int) $resume->getAttribute('user_id') !== (int) $request->user()->id) {
            abort(403);
        }

        $resume->load(['personalInfo', 'experiences', 'educations', 'skills']);
        $this->recordProgressStep($resume, 'skills');
        $accent = $this->themeAccent($resume->theme_id);

        return Inertia::render('Resumes/Skills', [
            'resume' => $resume->only(['id','title','status','theme_id','progress_step']),
            'accent' => $accent,
            'personalInfo' => $resume->personalInfo?->only([
                'first_name','last_name','job_title','address','phone','email','summary'
            ]),
            'experiences' => $resume->experiences
                ->map(function (Experience $experience) {
                    return [
                        'positionTitle' => $experience->position_title,
                        'companyName' => $experience->company_name,
                        'city' => $experience->city,
                        'region' => $experience->state,
                        'startDate' => optional($experience->start_date)->format('Y-m-d'),
                        'endDate' => optional($experience->end_date)->format('Y-m-d'),
                        'isCurrent' => (bool) $experience->is_current,
                        'summary' => $experience->description,
                        'listStyle' => 'bulleted',
                    ];
                })
                ->values(),
            'educations' => $resume->educations
                ->map(function (Education $education) {
                    return [
                        'institutionName' => $education->institution_name,
                        'degree' => $education->degree,
                        'major' => $education->major,
                        'city' => $education->city,
                        'region' => $education->state,
                        'startDate' => optional($education->start_date)->format('Y-m-d'),
                        'endDate' => optional($education->end_date)->format('Y-m-d'),
                        'description' => $education->description,
                    ];
                })
                ->values(),
            'skills' => $resume->skills
                ->map(function (Skill $skill) {
                    return [
                        'id' => $skill->id,
                        'skill_name' => $skill->skill_name,
                        'proficiency_level' => $skill->proficiency_level,
                        'category' => $skill->category,
                        'order' => $skill->order,
                    ];
                })
                ->values(),
        ]);
    }

    public function saveExperiences(Request $request, Resume $resume): RedirectResponse
    {
        if ((int) $resume->getAttribute('user_id') !== (int) $request->user()->id) {
            abort(403);
        }

        $validated = $request->validate([
            'experiences' => ['required', 'array', 'min:1'],
            'experiences.*.id' => ['nullable', 'integer'],
            'experiences.*.position_title' => ['required', 'string', 'max:180'],
            'experiences.*.company_name' => ['required', 'string', 'max:180'],
            'experiences.*.city' => ['nullable', 'string', 'max:120'],
            'experiences.*.region' => ['nullable', 'string', 'max:120'],
            'experiences.*.start_date' => ['required', 'date'],
            'experiences.*.end_date' => ['nullable', 'date'],
            'experiences.*.isCurrent' => ['nullable', 'boolean'],
            'experiences.*.summary' => ['nullable', 'string'],
            'experiences.*.order' => ['nullable', 'integer', 'min:0'],
        ]);

        $payloads = collect($validated['experiences'])
            ->map(function (array $experience, int $index) {
                $isCurrent = (bool) ($experience['isCurrent'] ?? $experience['is_current'] ?? false);

                return [
                    'id' => $experience['id'] ?? null,
                    'position_title' => $experience['position_title'],
                    'company_name' => $experience['company_name'],
                    'city' => $experience['city'] ?? null,
                    'state' => $experience['region'] ?? $experience['state'] ?? null,
                    'start_date' => $experience['start_date'],
                    'end_date' => $isCurrent ? null : ($experience['end_date'] ?? null),
                    'is_current' => $isCurrent,
                    'description' => $experience['summary'] ?? $experience['description'] ?? null,
                    'order' => $experience['order'] ?? $index,
                ];
            })
            ->values();

        DB::transaction(function () use ($resume, $payloads) {
            $existing = $resume->experiences()->get()->keyBy('id');
            $kept = [];

            foreach ($payloads as $payload) {
                $id = $payload['id'] ?? null;
                $attributes = collect($payload)->except('id')->toArray();

                if ($id && $existing->has($id)) {
                    /** @var \App\Models\Experience $model */
                    $model = $existing->get($id);
                    $model->fill($attributes);
                    $model->save();
                    $kept[] = $model->id;
                    continue;
                }

                $created = $resume->experiences()->create($attributes);
                $kept[] = $created->id;
            }

            if (!empty($kept)) {
                $resume->experiences()->whereNotIn('id', $kept)->delete();
            } else {
                $resume->experiences()->delete();
            }
        });

        return back()->with('success', 'Experiences saved.');
    }

    public function saveEducations(Request $request, Resume $resume): RedirectResponse
    {
        if ((int) $resume->getAttribute('user_id') !== (int) $request->user()->id) {
            abort(403);
        }

        $validated = $request->validate([
            'educations' => ['required', 'array', 'min:1'],
            'educations.*.id' => ['nullable', 'integer'],
            'educations.*.institution_name' => ['required', 'string', 'max:180'],
            'educations.*.degree' => ['required', 'string', 'max:180'],
            'educations.*.major' => ['nullable', 'string', 'max:180'],
            'educations.*.city' => ['nullable', 'string', 'max:120'],
            'educations.*.region' => ['nullable', 'string', 'max:120'],
            'educations.*.start_date' => ['required', 'date'],
            'educations.*.end_date' => ['nullable', 'date'],
            'educations.*.description' => ['nullable', 'string'],
            'educations.*.gpa' => ['nullable', 'numeric', 'between:0,4.0'],
            'educations.*.order' => ['nullable', 'integer', 'min:0'],
        ]);

        $payloads = collect($validated['educations'])
            ->map(function (array $education, int $index) {
                $gpa = $education['gpa'] ?? null;
                $gpaValue = $gpa === '' ? null : $gpa;

                return [
                    'id' => $education['id'] ?? null,
                    'institution_name' => $education['institution_name'],
                    'degree' => $education['degree'],
                    'major' => $education['major'] ?? '',
                    'city' => $education['city'] ?? null,
                    'state' => $education['region'] ?? $education['state'] ?? null,
                    'start_date' => $education['start_date'],
                    'end_date' => $education['end_date'] ?? null,
                    'description' => $education['description'] ?? null,
                    'gpa' => $gpaValue !== null ? round((float) $gpaValue, 2) : null,
                    'order' => $education['order'] ?? $index,
                ];
            })
            ->values();

        DB::transaction(function () use ($resume, $payloads) {
            $existing = $resume->educations()->get()->keyBy('id');
            $kept = [];

            foreach ($payloads as $payload) {
                $id = $payload['id'] ?? null;
                $attributes = collect($payload)->except('id')->toArray();

                if ($id && $existing->has($id)) {
                    /** @var \App\Models\Education $model */
                    $model = $existing->get($id);
                    $model->fill($attributes);
                    $model->save();
                    $kept[] = $model->id;
                    continue;
                }

                $created = $resume->educations()->create($attributes);
                $kept[] = $created->id;
            }

            if (!empty($kept)) {
                $resume->educations()->whereNotIn('id', $kept)->delete();
            } else {
                $resume->educations()->delete();
            }
        });

        return back()->with('success', 'Education saved.');
    }

    public function saveSkills(Request $request, Resume $resume): RedirectResponse
    {
        if ((int) $resume->getAttribute('user_id') !== (int) $request->user()->id) {
            abort(403);
        }

        $validated = $request->validate([
            'skills' => ['required', 'array', 'min:1'],
            'skills.*.id' => ['nullable', 'integer'],
            'skills.*.skill_name' => ['required', 'string', 'max:120'],
            'skills.*.proficiency_level' => ['required', 'integer', 'min:1', 'max:5'],
            'skills.*.category' => ['nullable', 'string', 'max:120'],
            'skills.*.order' => ['nullable', 'integer', 'min:0'],
        ]);

        $payloads = collect($validated['skills'])
            ->map(function (array $skill, int $index) {
                return [
                    'id' => $skill['id'] ?? null,
                    'skill_name' => $skill['skill_name'],
                    'proficiency_level' => (int) $skill['proficiency_level'],
                    'category' => $skill['category'] ?? null,
                    'order' => $skill['order'] ?? $index,
                ];
            })
            ->values();

        DB::transaction(function () use ($resume, $payloads) {
            $existing = $resume->skills()->get()->keyBy('id');
            $kept = [];

            foreach ($payloads as $payload) {
                $id = $payload['id'] ?? null;
                $attributes = collect($payload)->except('id')->toArray();

                if ($id && $existing->has($id)) {
                    /** @var \App\Models\Skill $model */
                    $model = $existing->get($id);
                    $model->fill($attributes);
                    $model->save();
                    $kept[] = $model->id;
                    continue;
                }

                $created = $resume->skills()->create($attributes);
                $kept[] = $created->id;
            }

            if (!empty($kept)) {
                $resume->skills()->whereNotIn('id', $kept)->delete();
            } else {
                $resume->skills()->delete();
            }
        });

        return back()->with('success', 'Skills saved.');
    }

    public function finalView(Request $request, Resume $resume)
    {
        if ((int) $resume->getAttribute('user_id') !== (int) $request->user()->id) {
            abort(403);
        }

        $resume->load(['personalInfo', 'experiences', 'educations', 'skills']);
        $this->recordProgressStep($resume, 'final');

        return Inertia::render('Resumes/FinalView', $this->finalPreviewPayload($resume));
    }

    public function exportPreview(Request $request, Resume $resume)
    {
        if ((int) $resume->getAttribute('user_id') !== (int) $request->user()->id) {
            abort(403);
        }

        $resume->load(['personalInfo', 'experiences', 'educations', 'skills']);

        return response()->json($this->finalPreviewPayload($resume));
    }

    public function generateExperienceSummarySuggestions(Request $request, Resume $resume)
    {
        if ((int) $resume->getAttribute('user_id') !== (int) $request->user()->id) {
            abort(403);
        }

        $validated = $request->validate([
            'position_title' => ['required', 'string', 'max:180'],
            'company_name' => ['nullable', 'string', 'max:180'],
            'city' => ['nullable', 'string', 'max:120'],
            'region' => ['nullable', 'string', 'max:120'],
            'summary' => ['nullable', 'string', 'max:1200'],
            'is_current' => ['nullable', 'boolean'],
            'start_date' => ['nullable', 'date'],
            'end_date' => ['nullable', 'date'],
        ]);

        $positionTitle = $validated['position_title'];
        $companyName = $validated['company_name'] ?? '';
        $city = $validated['city'] ?? '';
        $region = $validated['region'] ?? '';
        $existingSummary = $validated['summary'] ?? '';
        $isCurrent = array_key_exists('is_current', $validated)
            ? (bool) $validated['is_current']
            : false;
        $startDate = $validated['start_date'] ?? null;
        $endDate = $validated['end_date'] ?? null;

        $resume->loadMissing('personalInfo');

        $contextLines = [
            'You are writing bullet point accomplishments for a single resume experience entry.',
            'Return 5 concise bullet points, each starting with a strong action verb and limited to 20 words.',
            'Each bullet should quantify impact when possible and highlight collaboration, technologies, or outcomes.',
            'Respond strictly as JSON formatted like {"bullets":["...","..."]}.',
            'Do not include numbering or additional commentary, only the bullet strings inside the array.',
            'Use present tense if the role is current; otherwise, use past tense.',
            'Keep every bullet specific to the supplied role. Do not describe other positions or generic responsibilities.',
        ];

        $contextLines[] = 'Position Title: ' . $positionTitle;
        $contextLines[] = 'This request is for a single experience entry in the resume. Focus exclusively on this role.';

        if ($companyName !== '') {
            $contextLines[] = 'Company: ' . $companyName;
        }

        $locationParts = array_filter([$city, $region]);
        if (!empty($locationParts)) {
            $contextLines[] = 'Location: ' . implode(', ', $locationParts);
        }

        if ($startDate) {
            $contextLines[] = 'Start Date: ' . $startDate;
        }

        if ($endDate) {
            $contextLines[] = 'End Date: ' . $endDate;
        }

        if ($isCurrent) {
            $contextLines[] = 'The role is current. Use present tense verbs and emphasize ongoing impact.';
        } else {
            $contextLines[] = 'The role has ended. Use past tense verbs and emphasize completed outcomes.';
        }

        if ($existingSummary !== '') {
            $contextLines[] = 'Existing bullet draft (rewrite and improve): ' . $existingSummary;
        }

        $personalInfo = $resume->personalInfo;
        if ($personalInfo) {
            $contextLines[] = 'Candidate summary: ' . ($personalInfo->summary ?: '');
            $contextLines[] = 'Candidate job title: ' . ($personalInfo->job_title ?: '');
        }

        $apiKey = config('services.openai.key');
        if (!$apiKey) {
            return response()->json([
                'message' => 'AI suggestions are not available right now.',
            ], 503);
        }

        try {
            $response = Http::withToken($apiKey)
                ->withOptions([
                    'verify' => false,
                    'curl' => [
                        CURLOPT_SSL_VERIFYPEER => false,
                        CURLOPT_SSL_VERIFYHOST => false,
                    ],
                ])
                ->withoutVerifying()
                ->acceptJson()
                ->post('https://api.openai.com/v1/chat/completions', [
                    'model' => config('services.openai.summary_model', 'gpt-4o-mini'),
                    'temperature' => 0.65,
                    'response_format' => ['type' => 'json_object'],
                    'messages' => [
                        [
                            'role' => 'system',
                            'content' => 'You are an expert resume writer. Only respond with valid JSON that contains a "bullets" array of strings. Each string must be a single bullet achievement suitable for a resume. No additional keys or commentary.',
                        ],
                        [
                            'role' => 'user',
                            'content' => implode("\n", $contextLines),
                        ],
                    ],
                ]);

            if (!$response->successful()) {
                $message = $response->json('error.message') ?? 'Failed to generate suggestions.';
                throw new \RuntimeException($message);
            }

            $content = $response->json('choices.0.message.content');
            $decoded = $content ? json_decode($content, true) : null;

            $bullets = [];
            if (is_array($decoded) && isset($decoded['bullets']) && is_array($decoded['bullets'])) {
                foreach ($decoded['bullets'] as $entry) {
                    if (!is_string($entry)) {
                        continue;
                    }

                    $trimmed = trim($entry);
                    if ($trimmed === '') {
                        continue;
                    }

                    $bullets[] = $trimmed;
                }
            }

            if (empty($bullets)) {
                throw new \RuntimeException('AI response did not contain bullet items.');
            }

            return response()->json([
                'bullets' => $bullets,
            ]);
        } catch (\Throwable $exception) {
            report($exception);

            return response()->json([
                'message' => 'We could not generate suggestions right now. Please try again shortly.',
            ], 500);
        }
    }

    public function savePersonalInfo(Request $request, Resume $resume): RedirectResponse
    {
        if ((int) $resume->getAttribute('user_id') !== (int) $request->user()->id) {
            abort(403);
        }

        $data = $request->validate([
            'first_name' => ['required','string','max:100'],
            'last_name' => ['required','string','max:100'],
            'job_title' => ['nullable','string','max:150'],
            'address' => ['nullable','string','max:255'],
            'phone' => ['nullable','string','max:50'],
            'email' => ['nullable','email','max:150'],
            'summary' => ['nullable','string','max:1200'],
        ]);

        $resume->personalInfo()
            ->updateOrCreate(['resume_id' => $resume->id], $data);

        return redirect()->route('resumes.customize', $resume)
            ->with('success', 'Personal details saved.');
    }

    public function preview(Request $request, Resume $resume)
    {
        if ((int) $resume->getAttribute('user_id') !== (int) $request->user()->id) {
            abort(403);
        }
        $resume->load('personalInfo');
        $accent = $this->themeAccent($resume->theme_id);

        // Allow ephemeral preview from posted personal info (without saving)
        $piOverride = $request->input('personalInfo');
        if (is_array($piOverride)) {
            if ($resume->personalInfo) {
                foreach ($piOverride as $k => $v) {
                    $resume->personalInfo->setAttribute($k, $v);
                }
            } else {
                // Build a transient PersonalInfo instance for preview only (not saved)
                $resume->setRelation('personalInfo', new PersonalInfo($piOverride));
            }
        }

        return response()->json([
            'html' => $this->buildPreview($resume, $accent),
        ]);
    }

    public function updateTheme(Request $request, Resume $resume): RedirectResponse
    {
        if ((int) $resume->getAttribute('user_id') !== (int) $request->user()->id) {
            abort(403);
        }
        $data = $request->validate([
            'theme_id' => ['required','integer','min:1','max:12'],
        ]);
        $resume->update(['theme_id' => $data['theme_id']]);
        return redirect()->route('resumes.customize', $resume)->with('success', 'Theme updated.');
    }

    protected function fallbackSummarySuggestions(string $jobTitle, string $draft = ''): array
    {
        $role = trim($jobTitle) !== '' ? trim($jobTitle) : 'multi-disciplinary professional';
        $draftSnippet = trim($draft);
        $draftSnippet = $draftSnippet !== ''
            ? ' Building on existing experience such as ' . rtrim($draftSnippet, '.') . '.'
            : '';

        return [
            [
                'level' => 'Fresh Graduate',
                'summary' => 'Recent ' . $role . ' graduate with internship and capstone experience delivering quality work in collaborative teams.'
                    . ' Adept at learning quickly, presenting ideas clearly, and supporting product delivery in fast-paced environments.'
                    . $draftSnippet,
            ],
            [
                'level' => 'Junior Level',
                'summary' => 'Emerging ' . $role . ' with 1-3 years of hands-on project exposure combining research, execution, and cross-functional coordination.'
                    . ' Known for owning deliverables from planning through launch, communicating status proactively, and adapting to evolving requirements.'
                    . $draftSnippet,
            ],
            [
                'level' => 'Mid-Level',
                'summary' => 'Seasoned ' . $role . ' who drives measurable business outcomes by pairing technical depth with stakeholder collaboration.'
                    . ' Skilled at shaping roadmaps, mentoring teammates, and translating complex ideas into actionable strategies for leadership.'
                    . $draftSnippet,
            ],
        ];
    }

    private function buildPreview(Resume $resume, string $accentHex): string
    {
        $pi = $resume->personalInfo;
        $fullName = trim(($pi?->first_name ?? '') . ' ' . ($pi?->last_name ?? '')) ?: 'Your Name';
        $jobTitle = $pi?->job_title ?? 'Job Title';
        $contactLine = collect([
            $pi?->phone,
            $pi?->address,
            $pi?->email,
        ])->filter()->implode(' | ');
        $summary = $pi?->summary ?? 'Add a short professional summary to showcase your impact.';
        $accent = $accentHex;
        $accentRgb = $this->hexToRgb($accent);
        $nameColor = $accent;
        $bar = '<div style="height:14px;background:' . $accent . ';width:100%;margin-bottom:24px;border-radius:2px"></div>';

        // Layout orientation: top solid bar, centered name/title/address line; phone left, email right beneath address
        $parts = explode(' | ', $contactLine);
        $phone = $pi?->phone ?? '';
        $email = $pi?->email ?? '';
        $address = $pi?->address ?? '';

        return <<<HTML
<div style="font-family:system-ui,-apple-system,Segoe UI,Arial,sans-serif;">
  {$bar}
  <header style="text-align:center;margin-bottom:24px;">
    <h1 style="font-size:26px;font-weight:600;color:{$nameColor};margin:0;">{$fullName}</h1>
    <p style="font-size:14px;font-weight:600;margin:4px 0 2px;color:#444;">{$jobTitle}</p>
    <p style="font-size:12px;margin:0;color:#555;">{$address}</p>
    <div style="display:flex;justify-content:space-between;font-size:11px;margin-top:10px;color:{$nameColor};">
      <span>{$phone}</span>
      <span>{$email}</span>
    </div>
  </header>
  <section style="margin-bottom:18px;">
    <h2 style="font-size:12px;font-weight:600;letter-spacing:.5px;text-transform:uppercase;color:#555;margin:0 0 4px;">Summary</h2>
    <p style="font-size:13px;line-height:1.5;margin:0;">{$summary}</p>
  </section>
  <section>
    <h2 style="font-size:12px;font-weight:600;letter-spacing:.5px;text-transform:uppercase;color:#555;margin:0 0 4px;">Professional Experience</h2>
    <p style="font-size:11px;color:#777;margin:0;">Add your roles to see them here.</p>
  </section>
</div>
HTML;
    }

    public function themeAccent(?int $themeId): string
    {
        // Map theme IDs to colors (extendable)
        $palette = [
            1 => '#ef4444', // red
            2 => '#3b82f6', // blue
            3 => '#10b981', // green
            4 => '#8b5cf6', // purple
            5 => '#f59e0b', // amber
            6 => '#ec4899', // pink
            7 => '#0ea5e9', // sky
            8 => '#6366f1', // indigo
            9 => '#14b8a6', // teal
            10 => '#f97316', // orange
            11 => '#22c55e', // emerald
            12 => '#a855f7', // violet
        ];
        return $palette[$themeId] ?? '#ef4444';
    }

    private function hexToRgb(string $hex): array
    {
        $hex = ltrim($hex, '#');
        if (strlen($hex) === 3) {
            $hex = $hex[0].$hex[0].$hex[1].$hex[1].$hex[2].$hex[2];
        }
        return [
            'r' => hexdec(substr($hex,0,2)),
            'g' => hexdec(substr($hex,2,2)),
            'b' => hexdec(substr($hex,4,2)),
        ];
    }

    protected const STEP_ROUTE_MAP = [
        'personal' => 'resumes.customize',
        'summary' => 'resumes.customize.summary',
        'experience' => 'resumes.customize.experience',
        'education' => 'resumes.customize.education',
        'skills' => 'resumes.customize.skills',
        'final' => 'resumes.customize.final',
    ];

    protected function recordProgressStep(Resume $resume, string $step): void
    {
        if ($resume->progress_step === $step) {
            return;
        }

        $resume->forceFill(['progress_step' => $step])->save();
    }

    protected function routeForProgressStep(Resume $resume, ?string $step = null): string
    {
        $step ??= $resume->progress_step ?: 'personal';
        $routeName = self::STEP_ROUTE_MAP[$step] ?? self::STEP_ROUTE_MAP['personal'];

        return route($routeName, $resume);
    }

    public function finalPreviewPayload(Resume $resume): array
    {
        $accent = $this->themeAccent($resume->theme_id);

        return [
            'resume' => $resume->only(['id','title','status','theme_id','progress_step']),
            'accent' => $accent,
            'personalInfo' => $resume->personalInfo?->only([
                'first_name','last_name','job_title','address','phone','email','summary'
            ]),
            'experiences' => $resume->experiences
                ->map(function (Experience $experience) {
                    return [
                        'positionTitle' => $experience->position_title,
                        'companyName' => $experience->company_name,
                        'city' => $experience->city,
                        'region' => $experience->state,
                        'startDate' => optional($experience->start_date)->format('Y-m-d'),
                        'endDate' => optional($experience->end_date)->format('Y-m-d'),
                        'isCurrent' => (bool) $experience->is_current,
                        'summary' => $experience->description,
                        'listStyle' => 'bulleted',
                    ];
                })
                ->values(),
            'educations' => $resume->educations
                ->map(function (Education $education) {
                    return [
                        'institutionName' => $education->institution_name,
                        'degree' => $education->degree,
                        'major' => $education->major,
                        'city' => $education->city,
                        'region' => $education->state,
                        'startDate' => optional($education->start_date)->format('Y-m-d'),
                        'endDate' => optional($education->end_date)->format('Y-m-d'),
                        'description' => $education->description,
                    ];
                })
                ->values(),
            'skills' => $resume->skills
                ->map(function (Skill $skill) {
                    return [
                        'name' => $skill->skill_name,
                        'level' => $skill->proficiency_level,
                    ];
                })
                ->values(),
            'shareUrl' => route('resumes.show', $resume),
        ];
    }
}
