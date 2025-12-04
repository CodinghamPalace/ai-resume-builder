<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/**
 * @property int $id
 * @property int $resume_id
 * @property string $institution_name
 * @property string $degree
 * @property string|null $major
 * @property string|null $city
 * @property string|null $state
 * @property \Illuminate\Support\Carbon|null $start_date
 * @property \Illuminate\Support\Carbon|null $end_date
 * @property string|null $description
 * @property float|null $gpa
 * @property int|null $order
 * @property \Illuminate\Support\Carbon|null $created_at
 * @property \Illuminate\Support\Carbon|null $updated_at
 */
class Education extends Model
{
    use HasFactory;

    protected $table = 'educations';

    protected $fillable = [
        'resume_id',
        'institution_name',
        'degree',
        'major',
        'city',
        'state',
        'start_date',
        'end_date',
        'description',
        'gpa',
        'order',
    ];

    protected $casts = [
        'start_date' => 'date',
        'end_date' => 'date',
        'gpa' => 'decimal:2',
    ];

    public function resume(): BelongsTo
    {
        return $this->belongsTo(Resume::class);
    }
}
