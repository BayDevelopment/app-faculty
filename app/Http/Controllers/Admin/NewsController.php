<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\ApprovalRequest;
use App\Models\News;
use App\Services\ApprovalService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;

class NewsController extends Controller
{
    public function index(Request $request): Response
    {
        $news = News::query()
            ->when($request->filled('search'), function ($query) use ($request) {
                $search = addcslashes(
                    $request->string('search')->trim()->toString(),
                    '%_\\'
                );

                $query->where(function ($q) use ($search) {
                    $q->where('title', 'like', "%{$search}%")
                        ->orWhere('excerpt', 'like', "%{$search}%")
                        ->orWhere('category', 'like', "%{$search}%");
                });
            })
            ->latest('id')
            ->paginate(10)
            ->withQueryString();

        return Inertia::render('news/index', [
            'news' => $news,
            'filters' => $request->only('search'),
            'options' => [
                'categories' => News::query()
                    ->whereNotNull('category')
                    ->distinct()
                    ->orderBy('category')
                    ->pluck('category')
                    ->values(),
            ],
            'pendingIds' => ApprovalRequest::pending()
                ->where('model_type', News::class)
                ->whereNotNull('model_id')
                ->pluck('model_id')
                ->values(),
        ]);
    }

    public function store(Request $request, ApprovalService $approvals): RedirectResponse
    {
        $user = $request->user();

        $data = $this->validated($request);
        $data['slug'] = $data['slug'] ?: $this->uniqueSlug($data['title']);
        $data = $this->normalizePublishing($request, $data);
        $data['image'] = $this->storeImage($request, $user->isSuperAdmin());

        if ($user->isSuperAdmin()) {
            News::create($data);

            return redirect()
                ->route('admin.news.index')
                ->with('success', 'Berita berhasil ditambahkan.');
        }

        $this->submitOrCleanup($approvals, 'create', $data, $user);

        return redirect()
            ->route('admin.news.index')
            ->with('success', 'Berita diajukan, menunggu persetujuan superadmin.');
    }

    public function update(Request $request, News $news, ApprovalService $approvals): RedirectResponse
    {
        $user = $request->user();

        $data = $this->validated($request, $news);
        $data['slug'] = $data['slug'] ?: $news->slug;
        $data = $this->normalizePublishing($request, $data);

        if ($request->hasFile('image')) {
            $data['image'] = $this->storeImage($request, $user->isSuperAdmin());
        } else {
            unset($data['image']); // jangan menimpa gambar lama
        }

        if ($user->isSuperAdmin()) {
            $oldImage = $news->getRawOriginal('image');
            $news->update($data);

            if (isset($data['image'])) {
                $this->deleteImage($oldImage);
            }

            return redirect()
                ->route('admin.news.index', $request->only('page', 'search'))
                ->with('success', 'Berita berhasil diperbarui.');
        }

        $this->submitOrCleanup($approvals, 'update', $data, $user, $news);

        return redirect()
            ->route('admin.news.index', $request->only('page', 'search'))
            ->with('success', 'Perubahan diajukan, menunggu persetujuan superadmin.');
    }

    public function destroy(Request $request, News $news, ApprovalService $approvals): RedirectResponse
    {
        $user = $request->user();

        if ($user->isSuperAdmin()) {
            $image = $news->getRawOriginal('image');
            $news->delete();
            $this->deleteImage($image);

            return redirect()
                ->route('admin.news.index')
                ->with('success', 'Berita berhasil dihapus.');
        }

        $approvals->submit(News::class, 'delete', null, $user, $news);

        return redirect()
            ->route('admin.news.index')
            ->with('success', 'Penghapusan diajukan, menunggu persetujuan superadmin.');
    }

    private function validated(Request $request, ?News $news = null): array
    {
        return $request->validate([
            'title' => ['required', 'string', 'max:255'],

            'slug' => [
                'nullable',
                'string',
                'max:255',
                'regex:/^[a-z0-9]+(?:-[a-z0-9]+)*$/',
                Rule::unique('news', 'slug')->ignore($news?->id),
            ],

            'excerpt' => ['required', 'string', 'max:255'],
            'content' => ['required', 'string', 'max:100000'],
            'category' => ['nullable', 'string', 'max:100'],

            'image' => ['nullable', 'image', 'mimes:jpg,jpeg,png,webp', 'max:2048'],

            'youtube_url' => [
                'nullable',
                'string',
                'max:255',
                'regex:~^https?://(www\.|m\.)?(youtu\.be/|youtube\.com/(watch\?(.*&)?v=|embed/|shorts/|live/))[\w-]{11}~',
            ],

            'published_at' => ['nullable', 'date'],
            'is_published' => ['required', 'boolean'],
        ], [
            'slug.regex' => 'Slug hanya boleh huruf kecil, angka, dan tanda hubung.',
            'slug.unique' => 'Slug sudah dipakai berita lain.',
            'youtube_url.regex' => 'Link YouTube tidak valid. Contoh: https://www.youtube.com/watch?v=XXXXXXXXXXX',
        ]);
    }

    private function normalizePublishing(Request $request, array $data): array
    {
        $data['is_published'] = $request->boolean('is_published');

        if ($data['is_published'] && empty($data['published_at'])) {
            $data['published_at'] = now()->toDateString();
        }

        return $data;
    }

    private function uniqueSlug(string $title): string
    {
        $base = Str::slug($title) ?: 'berita';
        $slug = $base;
        $i = 2;

        while (News::where('slug', $slug)->exists()) {
            $slug = "{$base}-{$i}";
            $i++;
        }

        return $slug;
    }

    /** Superadmin: folder final. Operator: folder sementara pending/news. */
    private function storeImage(Request $request, bool $isSuperAdmin): ?string
    {
        if (! $request->hasFile('image')) {
            return null;
        }

        return $request->file('image')
            ->store($isSuperAdmin ? 'news' : 'pending/news', 'public');
    }

    /** Kalau pengajuan gagal, file yang sudah diupload dibuang. */
    private function submitOrCleanup(ApprovalService $approvals, string $action, array $data, $user, ?News $news = null): void
    {
        try {
            $approvals->submit(News::class, $action, $data, $user, $news);
        } catch (\Throwable $e) {
            $this->deleteImage($data['image'] ?? null);
            throw $e;
        }
    }

    private function deleteImage(?string $path): void
    {
        if ($path && ! str_starts_with($path, 'http')) {
            Storage::disk('public')->delete($path);
        }
    }
}
