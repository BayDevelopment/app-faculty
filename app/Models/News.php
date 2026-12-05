<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Casts\Attribute;
use Illuminate\Database\Eloquent\Model;

class News extends Model
{
    protected $table = 'news';

    protected $fillable = [
        'slug',
        'title',
        'excerpt',
        'content',
        'category',
        'image',
        'youtube_url',
        'published_at',
        'is_published',
    ];

    protected $casts = [
        'published_at' => 'date:Y-m-d',
        'is_published' => 'boolean',
    ];

    /** ID video ikut terkirim ke frontend (props Inertia) sebagai youtube_id. */
    protected $appends = ['youtube_id'];

    public function scopePublished(Builder $query): Builder
    {
        return $query->where('is_published', true)
            ->whereDate('published_at', '<=', now())
            ->latest('published_at')
            ->latest('id');
    }

    /**
     * Gambar dikembalikan sebagai URL siap pakai.
     * Nilai mentah (path di disk) tetap bisa dibaca lewat getRawOriginal('image').
     */
    protected function image(): Attribute
    {
        return Attribute::get(function (?string $value) {
            if (! $value) {
                return null;
            }

            return str_starts_with($value, 'http')
                ? $value
                : '/storage/' . ltrim($value, '/');
        });
    }

    /**
     * ID video (11 karakter) dari link YouTube biasa.
     * Mendukung watch?v=, youtu.be/, embed/, shorts/, dan live/.
     * Memakai $this->attributes agar tidak error pada query yang tidak
     * men-select kolom youtube_url (mis. saat strict mode aktif).
     */
    protected function youtubeId(): Attribute
    {
        return Attribute::get(function () {
            $url = $this->attributes['youtube_url'] ?? null;

            if (! $url) {
                return null;
            }

            preg_match(
                '~(?:youtu\.be/|youtube\.com/(?:watch\?(?:.*&)?v=|embed/|shorts/|live/))([\w-]{11})~',
                $url,
                $m
            );

            return $m[1] ?? null;
        });
    }
}
