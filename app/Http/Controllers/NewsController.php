<?php

namespace App\Http\Controllers;

use App\Models\News;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class NewsController extends Controller
{
    /**
     * Kolom yang dikirim untuk kartu berita (tanpa content).
     * youtube_url wajib ada: accessor youtube_id membacanya.
     */
    private const CARD_COLUMNS = [
        'id',
        'slug',
        'title',
        'excerpt',
        'category',
        'image',
        'youtube_url',
        'published_at',
    ];

    /**
     * Menampilkan semua berita
     */
    public function index(Request $request): Response
    {
        $search = $request->string('search')->trim()->toString();
        $category = $request->string('category')->trim()->toString();

        // scope published = is_published + tanggal <= hari ini + urut terbaru
        $news = News::published()
            ->select(self::CARD_COLUMNS)
            ->when($search !== '', function ($query) use ($search) {
                $query->where(function ($q) use ($search) {
                    $q->where('title', 'like', "%{$search}%")
                        ->orWhere('excerpt', 'like', "%{$search}%")
                        ->orWhere('category', 'like', "%{$search}%");
                });
            })
            ->when(
                $category !== '' && $category !== 'Semua',
                fn($query) => $query->where('category', $category)
            )
            ->paginate(6)
            ->withQueryString();

        // Jangan pakai scope published di sini (ada latest() yang bentrok dengan distinct/orderBy)
        $categories = News::query()
            ->where('is_published', true)
            ->whereNotNull('published_at')
            ->whereDate('published_at', '<=', now())
            ->whereNotNull('category')
            ->distinct()
            ->orderBy('category')
            ->pluck('category')
            ->values();

        return Inertia::render('berita-all', [
            'news' => $news,
            'categories' => $categories,
            'filters' => [
                'search' => $search,
                'category' => $category !== '' ? $category : 'Semua',
            ],
        ]);
    }

    /**
     * Menampilkan detail berita
     */
    public function show(News $news): Response
    {
        abort_unless(
            $news->is_published
                && $news->published_at
                && $news->published_at->lte(now()),
            404
        );

        return Inertia::render('detail-berita', [
            // youtube_id ikut terkirim lewat $appends di model
            'news' => $news,

            'related' => News::published()
                ->whereKeyNot($news->id)
                ->reorder()
                ->inRandomOrder()
                ->limit(3)
                ->get(self::CARD_COLUMNS),
        ]);
    }
}
