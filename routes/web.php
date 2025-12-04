<?php

use Illuminate\Support\Facades\Route;
use Inertia\Inertia;
use Laravel\Fortify\Features;
use App\Http\Controllers\ResumeController;
use App\Models\Resume;
use Illuminate\Support\Facades\Auth;

Route::get('/', function () {
    if (Auth::check()) {
        return redirect()->route('dashboard');
    }

    return Inertia::render('welcome', [
        'canRegister' => Features::enabled(Features::registration()),
    ]);
})->name('home');

Route::middleware(['auth', 'verified'])->group(function () {
    Route::get('dashboard', function () {
        $userId = optional(request()->user())->id;
        $controller = app(ResumeController::class);

        $resumes = Resume::query()
            ->where('user_id', $userId)
            ->with(['personalInfo', 'experiences', 'educations', 'skills'])
            ->latest('updated_at')
            ->get()
            ->map(function (Resume $resume) use ($controller) {
                $base = $resume->only(['id', 'title', 'status', 'updated_at', 'progress_step', 'theme_id']);
                $base['accent'] = $controller->themeAccent($resume->theme_id);

                if (($resume->progress_step ?? null) === 'final') {
                    $preview = $controller->finalPreviewPayload($resume);

                    $base['preview'] = [
                        'accent' => $preview['accent'],
                        'personalInfo' => $preview['personalInfo'],
                        'experiences' => $preview['experiences'],
                        'educations' => $preview['educations'],
                        'skills' => $preview['skills'],
                    ];
                }

                return $base;
            })
            ->values();

        return Inertia::render('dashboard', [
            'resumes' => $resumes,
        ]);
    })->name('dashboard');

    // Resume management
    Route::resource('resumes', ResumeController::class)
        ->only(['index', 'create', 'store', 'show', 'edit', 'update', 'destroy']);

    // Customization & AI preview stubs
    Route::get('resumes/{resume}/customize', [ResumeController::class, 'customize'])->name('resumes.customize');
    Route::get('resumes/{resume}/customize/summary', [ResumeController::class, 'summary'])->name('resumes.customize.summary');
    Route::get('resumes/{resume}/customize/experience', [ResumeController::class, 'experience'])->name('resumes.customize.experience');
    Route::get('resumes/{resume}/customize/education', [ResumeController::class, 'education'])->name('resumes.customize.education');
    Route::get('resumes/{resume}/customize/skills', [ResumeController::class, 'skills'])->name('resumes.customize.skills');
    Route::get('resumes/{resume}/customize/final', [ResumeController::class, 'finalView'])->name('resumes.customize.final');
    Route::get('resumes/{resume}/export', [ResumeController::class, 'exportPreview'])->name('resumes.export');
    Route::post('resumes/{resume}/experiences', [ResumeController::class, 'saveExperiences'])->name('resumes.experiences.save');
    Route::post('resumes/{resume}/educations', [ResumeController::class, 'saveEducations'])->name('resumes.educations.save');
    Route::post('resumes/{resume}/skills', [ResumeController::class, 'saveSkills'])->name('resumes.skills.save');
    Route::post('resumes/{resume}/experience/suggestions', [ResumeController::class, 'generateExperienceSummarySuggestions'])->name('resumes.experience.suggestions');
    Route::post('resumes/{resume}/summary/suggestions', [ResumeController::class, 'generateSummarySuggestions'])->name('resumes.summary.suggestions');
    Route::post('resumes/{resume}/personal-info', [ResumeController::class, 'savePersonalInfo'])->name('resumes.personal-info.save');
    Route::post('resumes/{resume}/preview', [ResumeController::class, 'preview'])->name('resumes.preview');
    Route::post('resumes/{resume}/theme', [ResumeController::class, 'updateTheme'])->name('resumes.theme');

    // Download (stubbed for now)
    Route::get('resumes/{resume}/download', [ResumeController::class, 'download'])
        ->name('resumes.download');
});

require __DIR__.'/settings.php';
