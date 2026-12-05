<?php

namespace App\Http\Controllers;

use App\Models\ApprovalRequest;
use App\Models\HeroPhoto;
use App\Services\ApprovalService;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;

class HeroPhotoController extends Controller
{
    public function index()
    {
        return Inertia::render('hero/index', [
            'photos' => HeroPhoto::orderBy('posisi')->get()->map(fn($p) => [
                'id' => $p->id,
                'posisi' => $p->posisi,
                'url' => $p->url,
                'alt' => $p->alt,
                'is_active' => $p->is_active,
            ]),
            // id foto yang sedang punya pengajuan menunggu
            'pendingIds' => ApprovalRequest::pending()
                ->where('model_type', HeroPhoto::class)
                ->whereNotNull('model_id')
                ->pluck('model_id'),
        ]);
    }

    /** Operator: diajukan dulu. */
    public function store(Request $request, ApprovalService $approval)
    {
        $data = $request->validate([
            'gambar' => ['required', 'image', 'max:3072'],
            'alt' => ['nullable', 'string', 'max:150'],
        ]);

        $isSuper = $request->user()->isSuperAdmin();

        $payload = [
            'gambar' => $request->file('gambar')->store($isSuper ? 'hero' : 'pending/hero', 'public'),
            'alt' => $data['alt'] ?? null,
            'is_active' => true,
        ];

        if ($isSuper) {
            HeroPhoto::create($payload + ['posisi' => (HeroPhoto::max('posisi') ?? 0) + 1]);

            return back()->with('success', 'Foto berhasil ditambahkan.');
        }

        // posisi dihitung saat disetujui (lihat ApprovalService)
        $approval->submit(HeroPhoto::class, 'create', $payload, $request->user());

        return back()->with('success', 'Pengajuan foto baru dikirim ke superadmin.');
    }

    /** Operator: diajukan dulu. */
    public function update(Request $request, HeroPhoto $heroPhoto, ApprovalService $approval)
    {
        $data = $request->validate([
            'gambar' => ['nullable', 'image', 'max:3072'],
            'alt' => ['nullable', 'string', 'max:150'],
            'posisi' => ['nullable', 'integer', 'min:1', 'unique:hero_photos,posisi,' . $heroPhoto->id],
            'is_active' => ['nullable', 'boolean'],
        ]);

        $isSuper = $request->user()->isSuperAdmin();
        $oldImage = $heroPhoto->getRawOriginal('gambar');
        $payload = [];

        if ($request->hasFile('gambar')) {
            $payload['gambar'] = $request->file('gambar')->store($isSuper ? 'hero' : 'pending/hero', 'public');
        }

        // alt boleh dikosongkan, jadi dicek lewat has(), bukan nilainya
        if ($request->has('alt')) {
            $payload['alt'] = $data['alt'] ?? null;
        }

        if (isset($data['posisi'])) {
            $payload['posisi'] = $data['posisi'];
        }

        if (array_key_exists('is_active', $data) && $data['is_active'] !== null) {
            $payload['is_active'] = $data['is_active'];
        }

        if ($isSuper) {
            $heroPhoto->update($payload);

            // File lama dihapus setelah data berhasil disimpan
            if (isset($payload['gambar'])) {
                $this->deleteFile($oldImage);
            }

            return back()->with('success', 'Foto berhasil diperbarui.');
        }

        try {
            $approval->submit(HeroPhoto::class, 'update', $payload, $request->user(), $heroPhoto);
        } catch (ValidationException $e) {
            // Pengajuan ditolak sistem: buang foto yang terlanjur diunggah
            $this->deleteFile($payload['gambar'] ?? null);

            throw $e;
        }

        return back()->with('success', 'Pengajuan perubahan dikirim ke superadmin.');
    }

    /** Khusus superadmin, dijaga di routes. */
    public function destroy(HeroPhoto $heroPhoto)
    {
        $image = $heroPhoto->getRawOriginal('gambar');

        $heroPhoto->delete();
        $this->deleteFile($image);

        return back()->with('success', 'Foto berhasil dihapus.');
    }

    private function deleteFile(?string $path): void
    {
        if ($path && ! str_starts_with($path, 'http')) {
            Storage::disk('public')->delete($path);
        }
    }
}
