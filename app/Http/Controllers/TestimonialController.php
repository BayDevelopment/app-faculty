<?php

namespace App\Http\Controllers;

use App\Models\ApprovalRequest;
use App\Models\Testimonial;
use App\Services\ApprovalService;
use Closure;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Inertia\Response;

class TestimonialController extends Controller
{
    /** Batas teks testimoni (tanpa tag HTML), sama dengan QUOTE_MAX di index.tsx. */
    private const QUOTE_MAX = 1000;

    /**
     * Menampilkan daftar testimonial.
     */
    public function index(Request $request): Response
    {
        $testimonials = Testimonial::query()
            ->when($request->filled('search'), function ($query) use ($request) {
                $search = addcslashes(
                    $request->string('search')->trim()->toString(),
                    '%_\\'
                );

                $query->where(function ($q) use ($search) {
                    $q->where('name', 'like', "%{$search}%")
                        ->orWhere('batch', 'like', "%{$search}%")
                        ->orWhere('job', 'like', "%{$search}%")
                        ->orWhere('company', 'like', "%{$search}%");
                });
            })
            ->orderBy('sort_order')
            ->orderBy('name')
            ->paginate(10)
            ->withQueryString();

        return Inertia::render('testimonial/index', [
            'testimonials' => $testimonials,
            'filters' => $request->only('search'),
            // id testimonial yang sedang punya pengajuan menunggu
            'pendingIds' => ApprovalRequest::pending()
                ->where('model_type', Testimonial::class)
                ->whereNotNull('model_id')
                ->pluck('model_id'),
        ]);
    }

    /**
     * Menyimpan testimonial baru (operator: diajukan dulu).
     */
    public function store(Request $request, ApprovalService $approval): RedirectResponse
    {
        $data = $this->validated($request);
        $isSuper = $request->user()->isSuperAdmin();

        $data['is_active'] = $request->boolean('is_active');
        // Foto dari operator ditahan di pending/ sampai disetujui
        $data['photo'] = $request->hasFile('photo')
            ? $request->file('photo')->store($isSuper ? 'testimonials' : 'pending/testimonials', 'public')
            : null;

        if ($isSuper) {
            Testimonial::create($data);
            $message = 'Testimonial berhasil ditambahkan.';
        } else {
            $approval->submit(Testimonial::class, 'create', $data, $request->user());
            $message = 'Pengajuan testimonial baru dikirim ke superadmin.';
        }

        return redirect()
            ->route('testimonials.index')
            ->with('success', $message);
    }

    /**
     * Memperbarui testimonial (operator: diajukan dulu).
     */
    public function update(
        Request $request,
        Testimonial $testimonial,
        ApprovalService $approval
    ): RedirectResponse {
        $data = $this->validated($request);
        $isSuper = $request->user()->isSuperAdmin();

        $data['is_active'] = $request->boolean('is_active');

        $oldPhoto = $testimonial->getRawOriginal('photo');

        if ($request->hasFile('photo')) {
            $data['photo'] = $request->file('photo')
                ->store($isSuper ? 'testimonials' : 'pending/testimonials', 'public');
        } else {
            unset($data['photo']);
        }

        if ($isSuper) {
            $testimonial->update($data);

            if (isset($data['photo'])) {
                $this->deletePhoto($oldPhoto);
            }

            $message = 'Testimonial berhasil diperbarui.';
        } else {
            try {
                $approval->submit(Testimonial::class, 'update', $data, $request->user(), $testimonial);
            } catch (ValidationException $e) {
                // Pengajuan ditolak sistem: buang foto yang terlanjur diunggah
                $this->deletePhoto($data['photo'] ?? null);

                throw $e;
            }

            $message = 'Pengajuan perubahan dikirim ke superadmin.';
        }

        return redirect()
            ->route('testimonials.index', $request->only('page', 'search'))
            ->with('success', $message);
    }

    /**
     * Menghapus testimonial beserta fotonya (khusus superadmin, dijaga di routes).
     */
    public function destroy(Testimonial $testimonial): RedirectResponse
    {
        $photo = $testimonial->getRawOriginal('photo');

        $testimonial->delete();
        $this->deletePhoto($photo);

        return redirect()
            ->route('testimonials.index')
            ->with('success', 'Testimonial berhasil dihapus.');
    }

    /**
     * Validasi data testimonial.
     */
    private function validated(Request $request): array
    {
        $request->merge([
            'quote' => $this->cleanQuote((string) $request->input('quote')),
        ]);

        return $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'batch' => ['required', 'string', 'max:30'],
            'job' => ['required', 'string', 'max:255'],
            'company' => ['required', 'string', 'max:255'],
            'quote' => [
                'required',
                'string',
                'max:5000', // termasuk tag HTML
                function (string $attribute, mixed $value, Closure $fail) {
                    if (mb_strlen($this->plainText((string) $value)) > self::QUOTE_MAX) {
                        $fail('Testimoni maksimal ' . self::QUOTE_MAX . ' karakter.');
                    }
                },
            ],

            'photo' => [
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
     * Sisakan hanya tag format sederhana, tanpa atribut apa pun.
     * Isi yang cuma tag kosong dianggap tidak diisi.
     */
    private function cleanQuote(string $html): string
    {
        $html = strip_tags($html, ['p', 'br', 'strong', 'em', 'u']);
        $html = preg_replace('/<(\/?)(p|br|strong|em|u)\b[^>]*>/i', '<$1$2>', $html) ?? '';

        return $this->plainText($html) === '' ? '' : trim($html);
    }

    /** Teks murni dari HTML, untuk menghitung panjang testimoni. */
    private function plainText(string $html): string
    {
        $text = html_entity_decode(strip_tags($html), ENT_QUOTES | ENT_HTML5, 'UTF-8');

        return preg_replace('/^[\s\x{00A0}]+|[\s\x{00A0}]+$/u', '', $text) ?? '';
    }

    /**
     * Hapus file foto lokal (URL eksternal seperti Unsplash dilewati).
     */
    private function deletePhoto(?string $path): void
    {
        if ($path && ! str_starts_with($path, 'http')) {
            Storage::disk('public')->delete($path);
        }
    }
}
