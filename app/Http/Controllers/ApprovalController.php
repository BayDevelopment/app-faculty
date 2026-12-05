<?php

namespace App\Http\Controllers;

use App\Models\ApprovalRequest;
use App\Services\ApprovalService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Inertia\Response;
use Symfony\Component\HttpKernel\Exception\HttpException;

class ApprovalController extends Controller
{
    /** Kolom file di semua tabel konten (sama dengan ApprovalService). */
    private const FILE_FIELDS = ['image', 'hero_image', 'photo', 'head_photo', 'gambar'];

    private const STATUSES = ['pending', 'approved', 'rejected', 'all'];

    /**
     * Daftar pengajuan untuk superadmin (default: pending).
     */
    public function index(Request $request): Response
    {
        $status = $request->query('status', 'pending');

        if (! in_array($status, self::STATUSES, true)) {
            $status = 'pending';
        }

        $approvals = ApprovalRequest::query()
            ->with(['requester:id,name', 'reviewer:id,name'])
            ->when($status !== 'all', fn($q) => $q->where('status', $status))
            // pending selalu di atas, lalu yang terbaru
            ->orderByRaw("status = 'pending' desc")
            ->latest()
            ->paginate(15)
            ->withQueryString()
            ->through(fn(ApprovalRequest $a) => $this->transform($a));

        return Inertia::render('approvals/index', [
            'approvals' => $approvals,
            'filters'   => ['status' => $status],
            'counts'    => [
                'pending'  => ApprovalRequest::where('status', 'pending')->count(),
                'approved' => ApprovalRequest::where('status', 'approved')->count(),
                'rejected' => ApprovalRequest::where('status', 'rejected')->count(),
            ],
        ]);
    }

    /**
     * Pengajuan milik user yang sedang login.
     */
    public function mine(Request $request): Response
    {
        $approvals = ApprovalRequest::query()
            ->where('requested_by', $request->user()->id)
            ->with('reviewer:id,name')
            ->latest()
            ->paginate(15)
            ->withQueryString()
            ->through(fn(ApprovalRequest $a) => $this->transform($a));

        return Inertia::render('approvals/mine', [
            'approvals' => $approvals,
        ]);
    }

    public function approve(Request $request, ApprovalRequest $approvalRequest, ApprovalService $service): RedirectResponse
    {
        try {
            $service->approve($approvalRequest, $request->user());
        } catch (ValidationException $e) {
            // contoh: slug sudah dipakai konten lain saat approve
            return back()->withErrors($e->errors());
        } catch (HttpException $e) {
            return back()->with(
                'error',
                $e->getStatusCode() === 422
                    ? 'Pengajuan ini sudah diproses sebelumnya.'
                    : 'Kamu tidak punya akses untuk menyetujui pengajuan ini.'
            );
        } catch (\Throwable $e) {
            report($e);

            return back()->with('error', 'Gagal menyetujui pengajuan. Data mungkin sudah berubah atau dihapus.');
        }

        return back()->with('success', 'Pengajuan disetujui dan konten sudah tayang.');
    }

    public function reject(Request $request, ApprovalRequest $approvalRequest, ApprovalService $service): RedirectResponse
    {
        $data = $request->validate([
            'note' => ['required', 'string', 'max:1000'],
        ], [
            'note.required' => 'Alasan penolakan wajib diisi.',
        ]);

        try {
            $service->reject($approvalRequest, $request->user(), $data['note']);
        } catch (HttpException $e) {
            return back()->with('error', 'Pengajuan ini sudah diproses sebelumnya.');
        }

        return back()->with('success', 'Pengajuan ditolak.');
    }

    /**
     * Bentuk data yang dikirim ke frontend.
     */
    private function transform(ApprovalRequest $a): array
    {
        return [
            'id'           => $a->id,
            'model'        => $this->modelLabel($a->model_type),
            'model_id'     => $a->model_id,
            'action'       => $a->action,
            'status'       => $a->status,
            'payload'      => $this->withFileUrls($a->payload),
            'original'     => $this->withFileUrls($a->original),
            'note'         => $a->note,
            'requested_by' => $a->requester?->name,
            'reviewed_by'  => $a->reviewer?->name,
            'reviewed_at'  => $a->reviewed_at?->toDateTimeString(),
            'created_at'   => $a->created_at->toDateTimeString(),
        ];
    }

    /**
     * Ubah path file (mis. pending/news/abc.jpg) menjadi URL agar bisa
     * dipakai sebagai preview di halaman persetujuan.
     */
    private function withFileUrls(?array $data): ?array
    {
        if ($data === null) {
            return null;
        }

        // 1. Ubah path file jadi URL (preview gambar)
        foreach (self::FILE_FIELDS as $field) {
            $path = $data[$field] ?? null;

            if (is_string($path) && $path !== '' && ! str_starts_with($path, 'http')) {
                $data[$field] = asset('storage/' . ltrim($path, '/'));
            }
        }

        // 2. Kolom JSON dari snapshot "original" terbaca sebagai string, ubah jadi array
        foreach (['competencies', 'curriculum', 'career_prospects', 'facilities', 'admission_requirements', 'missions'] as $field) {
            if (isset($data[$field]) && is_string($data[$field])) {
                $data[$field] = json_decode($data[$field], true) ?? [];
            }
        }

        return $data;
    }

    private function modelLabel(string $class): string
    {
        return match (class_basename($class)) {
            'Program'     => 'Program Studi',
            'Faculty'     => 'Fakultas',
            'Service'     => 'Layanan',
            'News'        => 'Berita',
            'Testimonial' => 'Testimonial',
            'Stat'        => 'Statistik',
            'HeroPhoto'   => 'Foto Beranda',
            default       => class_basename($class),
        };
    }
}
