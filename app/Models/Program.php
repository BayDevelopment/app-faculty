<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;

class Program extends Model
{
    protected $fillable = [
        'slug',
        'name',
        'degree',
        'accreditation',
        'description',
        'hero_image',
        'overview',
        'vision',
        'mission',
        'duration',
        'credits',
        'head_name',
        'head_title',
        'head_photo',
        'competencies',
        'curriculum',
        'career_prospects',
        'facilities',
        'admission_requirements',
        'contact_email',
        'contact_phone',
        'student_count',
        'sort_order',
        'is_active',
    ];

    protected function casts(): array
    {
        return [
            'credits' => 'integer',
            'student_count' => 'integer',
            'sort_order' => 'integer',
            'is_active' => 'boolean',
            'mission' => 'array',
            'competencies' => 'array',
            'curriculum' => 'array',
            'career_prospects' => 'array',
            'facilities' => 'array',
            'admission_requirements' => 'array',
        ];
    }

    /** Hanya program yang aktif. */
    public function scopeActive(Builder $query): Builder
    {
        return $query->where('is_active', true);
    }

    /** Urutkan berdasarkan sort_order, lalu nama. */
    public function scopeOrdered(Builder $query): Builder
    {
        return $query->orderBy('sort_order')->orderBy('name');
    }

    /** Filter berdasarkan jenjang (D3, D4, S1, S2, S3). */
    public function scopeDegree(Builder $query, string $degree): Builder
    {
        return $query->where('degree', $degree);
    }
}
