<?php

namespace App\Http\Controllers;

use App\Models\Testimonial;
use Closure;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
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
        ]);
    }

    /**
     * Menyimpan testimonial baru.
     */
    public function store(Request $request): RedirectResponse
    {
        $data = $this->validated($request);

        $data['is_active'] = $request->boolean('is_active');
        $data['photo'] = $request->hasFile('photo')
            ? $request->file('photo')->store('testimonials', 'public')
            : null;

        Testimonial::create($data);

        return redirect()
            ->route('testimonials.index')
            ->with('success', 'Testimonial berhasil ditambahkan.');
    }

    /**
     * Memperbarui testimonial.
     */
    public function update(
        Request $request,
        Testimonial $testimonial
    ): RedirectResponse {
        $data = $this->validated($request);

        $data['is_active'] = $request->boolean('is_active');

        $oldPhoto = $testimonial->getRawOriginal('photo');

        if ($request->hasFile('photo')) {
            $data['photo'] = $request->file('photo')->store('testimonials', 'public');
        } else {
            unset($data['photo']);
        }

        $testimonial->update($data);

        if (isset($data['photo'])) {
            $this->deletePhoto($oldPhoto);
        }

        return redirect()
            ->route('testimonials.index', $request->only('page', 'search'))
            ->with('success', 'Testimonial berhasil diperbarui.');
    }

    /**
     * Menghapus testimonial beserta fotonya.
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
