<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasOne;

/**
 * App Models for resumes
 *
 * @property int $id
 * @property int $user_id
 * @property string $title
 * @property int|null $theme_id
 * @property string $status
 * @property string|null $share_token
 * @property bool $share_enabled
 * @property \Illuminate\Support\Carbon|null $share_expires_at
 * @property \Illuminate\Support\Carbon $created_at
 * @property \Illuminate\Support\Carbon $updated_at
 */
class Resume extends Model
{
    use HasFactory;

    protected $fillable = [
        'user_id',
        'title',
        'theme_id',
        'status',
        'share_token',
        'share_enabled',
        'share_expires_at',
        'progress_step',
    ];

    protected $casts = [
        'share_enabled' => 'boolean',
        'share_expires_at' => 'datetime',
    ];

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function personalInfo(): HasOne
    {
        return $this->hasOne(PersonalInfo::class);
    }

    public function experiences(): HasMany
    {
        return $this->hasMany(Experience::class)->orderBy('order');
    }

    public function educations(): HasMany
    {
        return $this->hasMany(Education::class)->orderBy('order');
    }

    public function skills(): HasMany
    {
        return $this->hasMany(Skill::class)->orderBy('order');
    }
}
