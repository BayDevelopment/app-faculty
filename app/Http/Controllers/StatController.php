<?php

namespace App\Http\Controllers;

use App\Models\ApprovalRequest;
use App\Models\Stat;
use App\Services\ApprovalService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Inertia\Response;

class StatController extends Controller
{
    /** Harus sama dengan kunci ICONS di stats/index.tsx dan welcome.tsx. */
    private const ICONS = ['users', 'graduation', 'book', 'building', 'flask', 'microscope', 'handshake'];

    /**
     * Menampilkan daftar statistik.
     */
    public function index(Request $request): Response
    {
        $stats = Stat::query()
            ->when($request->filled('search'), function ($query) use ($request) {
                $search = addcslashes(
                    $request->string('search')->trim()->toString(),
                    '%_\\'
                );

                $query->where('label', 'like', "%{$search}%");
            })
            ->orderBy('sort_order')
            ->orderBy('id')
            ->paginate(10)
            ->withQueryString();

        return Inertia::render('stats/index', [
            'stats' => $stats,
            'filters' => $request->only('search'),
            // id statistik yang sedang punya pengajuan menunggu
            'pendingIds' => ApprovalRequest::pending()
                ->where('model_type', Stat::class)
                ->whereNotNull('model_id')
                ->pluck('model_id'),
        ]);
    }

    /**
     * Menyimpan statistik baru (operator: diajukan dulu).
     */
    public function store(Request $request, ApprovalService $approval): RedirectResponse
    {
        $data = $this->validated($request);
        $isSuper = $request->user()->isSuperAdmin();

        $data['is_active'] = $request->boolean('is_active');

        // Ikon dipilih: gambar tidak dipakai (dan tidak ikut diunggah).
        $data['image'] = empty($data['icon']) && $request->hasFile('image')
            ? $request->file('image')->store($isSuper ? 'stats' : 'pending/stats', 'public')
            : null;

        if ($isSuper) {
            Stat::create($data);
            $message = 'Statistik berhasil ditambahkan.';
        } else {
            $approval->submit(Stat::class, 'create', $data, $request->user());
            $message = 'Pengajuan statistik baru dikirim ke superadmin.';
        }

        return redirect()
            ->route('stats.index')
            ->with('success', $message);
    }

    /**
     * Memperbarui statistik (operator: diajukan dulu).
     */
    public function update(Request $request, Stat $stat, ApprovalService $approval): RedirectResponse
    {
        $data = $this->validated($request);
        $isSuper = $request->user()->isSuperAdmin();

        $data['is_active'] = $request->boolean('is_active');

        $oldImage = $stat->getRawOriginal('image');

        if (! empty($data['icon'])) {
            $data['image'] = null; // pindah ke ikon
        } elseif ($request->hasFile('image')) {
            $data['image'] = $request->file('image')
                ->store($isSuper ? 'stats' : 'pending/stats', 'public');
        } else {
            unset($data['image']); // pertahankan gambar lama
        }

        if ($isSuper) {
            $stat->update($data);

            // Hapus file lama bila gambar diganti atau dikosongkan.
            if (array_key_exists('image', $data)) {
                $this->deleteImage($oldImage);
            }

            $message = 'Statistik berhasil diperbarui.';
        } else {
            try {
                $approval->submit(Stat::class, 'update', $data, $request->user(), $stat);
            } catch (ValidationException $e) {
                // Pengajuan ditolak sistem: buang gambar yang terlanjur diunggah
                $this->deleteImage($data['image'] ?? null);

                throw $e;
            }

            $message = 'Pengajuan perubahan dikirim ke superadmin.';
        }

        return redirect()
            ->route('stats.index', $request->only('page', 'search'))
            ->with('success', $message);
    }

    /**
     * Menghapus statistik beserta gambarnya (khusus superadmin, dijaga di routes).
     */
    public function destroy(Stat $stat): RedirectResponse
    {
        $image = $stat->getRawOriginal('image');

        $stat->delete();
        $this->deleteImage($image);

        return redirect()
            ->route('stats.index')
            ->with('success', 'Statistik berhasil dihapus.');
    }

    /**
     * Validasi data statistik.
     */
    private function validated(Request $request): array
    {
        return $request->validate([
            'label' => ['required', 'string', 'max:255'],

            // kolom unsignedInteger: 0 sampai 4.294.967.295
            'value' => ['required', 'integer', 'min:0', 'max:4294967295'],

            'suffix' => ['nullable', 'string', 'max:10'],

            'icon' => ['nullable', 'string', Rule::in(self::ICONS)],

            // SVG sengaja tidak diizinkan (bisa memuat skrip)
            'image' => [
                'nullable',
                'image',
                'mimes:jpg,jpeg,png,webp',
                'max:2048',
            ],

            'sort_order' => ['required', 'integer', 'min:0', 'max:65535'],
            'is_active' => ['required', 'boolean'],
        ]);
    }

    /**
     * Hapus file gambar lokal (URL eksternal dilewati).
     */
    private function deleteImage(?string $path): void
    {
        if ($path && ! str_starts_with($path, 'http')) {
            Storage::disk('public')->delete($path);
        }
    }
}
