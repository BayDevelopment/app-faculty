<?php

namespace App\Http\Controllers;

use App\Models\ApprovalRequest;
use App\Services\ApprovalService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Inertia\Response;
use Symfony\Component\HttpKernel\Exception\HttpException;

class ApprovalController extends Controller
{
    /** Kolom file di semua tabel konten (sama dengan ApprovalService). */
    private const FILE_FIELDS = [
        'image',
        'hero_image',
        'photo',
        'head_photo',
        'gambar',
    ];

    private const STATUSES = [
        'pending',
        'approved',
        'rejected',
        'all',
    ];

    /**
     * Daftar semua pengajuan untuk Super Admin.
     */
    public function index(Request $request): Response
    {
        $status = $request->query('status', 'pending');

        if (! in_array($status, self::STATUSES, true)) {
            $status = 'pending';
        }

        $approvals = ApprovalRequest::query()
            ->with([
                'requester:id,name',
                'reviewer:id,name',
            ])
            ->when(
                $status !== 'all',
                fn($q) => $q->where('status', $status)
            )
            ->orderByRaw("status = 'pending' desc")
            ->latest()
            ->paginate(15)
            ->withQueryString()
            ->through(
                fn(ApprovalRequest $a) => $this->transform($a)
            );

        return Inertia::render('approvals/index', [
            'approvals' => $approvals,

            'filters' => [
                'status' => $status,
            ],

            'counts' => [
                'pending' => ApprovalRequest::where(
                    'status',
                    'pending'
                )->count(),

                'approved' => ApprovalRequest::where(
                    'status',
                    'approved'
                )->count(),

                'rejected' => ApprovalRequest::where(
                    'status',
                    'rejected'
                )->count(),
            ],
        ]);
    }

    /**
     * Daftar pengajuan milik user yang sedang login.
     *
     * Halaman ini digunakan oleh Operator.
     */
    public function mine(Request $request): Response
    {
        $userId = $request->user()->id;

        /*
         * Query dasar hanya mengambil pengajuan
         * milik user yang sedang login.
         */
        $query = ApprovalRequest::query()
            ->where('requested_by', $userId);

        $approvals = (clone $query)
            ->with('reviewer:id,name')
            ->latest()
            ->paginate(15)
            ->withQueryString()
            ->through(
                fn(ApprovalRequest $a) => $this->transform($a)
            );

        return Inertia::render('approvals/mine', [
            'approvals' => $approvals,

            /*
             * Statistik khusus pengajuan milik Operator.
             */
            'counts' => [
                'pending' => (clone $query)
                    ->where('status', 'pending')
                    ->count(),

                'approved' => (clone $query)
                    ->where('status', 'approved')
                    ->count(),

                'rejected' => (clone $query)
                    ->where('status', 'rejected')
                    ->count(),
            ],
        ]);
    }

    /**
     * Approve pengajuan.
     */
    public function approve(
        Request $request,
        ApprovalRequest $approvalRequest,
        ApprovalService $service
    ): RedirectResponse {
        try {
            $service->approve(
                $approvalRequest,
                $request->user()
            );
        } catch (ValidationException $e) {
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

            return back()->with(
                'error',
                'Gagal menyetujui pengajuan. Data mungkin sudah berubah atau dihapus.'
            );
        }

        return back()->with(
            'success',
            'Pengajuan disetujui dan konten sudah tayang.'
        );
    }

    /**
     * Reject pengajuan.
     */
    public function reject(
        Request $request,
        ApprovalRequest $approvalRequest,
        ApprovalService $service
    ): RedirectResponse {
        $data = $request->validate(
            [
                'note' => [
                    'required',
                    'string',
                    'max:1000',
                ],
            ],
            [
                'note.required' => 'Alasan penolakan wajib diisi.',
            ]
        );

        try {
            $service->reject(
                $approvalRequest,
                $request->user(),
                $data['note']
            );
        } catch (HttpException $e) {
            return back()->with(
                'error',
                'Pengajuan ini sudah diproses sebelumnya.'
            );
        }

        return back()->with(
            'success',
            'Pengajuan ditolak.'
        );
    }

    /**
     * Bentuk data yang dikirim ke frontend.
     */
    private function transform(ApprovalRequest $a): array
    {
        return [
            'id' => $a->id,

            'model' => $this->modelLabel(
                $a->model_type
            ),

            'model_id' => $a->model_id,

            'action' => $a->action,

            'status' => $a->status,

            'payload' => $this->withFileUrls(
                $a->payload
            ),

            'original' => $this->withFileUrls(
                $a->original
            ),

            'note' => $a->note,

            'requested_by' => $a->requester?->name,

            'reviewed_by' => $a->reviewer?->name,

            'reviewed_at' => $a->reviewed_at
                ?->toDateTimeString(),

            'created_at' => $a->created_at
                ->toDateTimeString(),
        ];
    }

    /**
     * Ubah path file menjadi URL agar bisa
     * digunakan untuk preview gambar di frontend.
     */
    private function withFileUrls(?array $data): ?array
    {
        if ($data === null) {
            return null;
        }

        /*
         * Ubah path file menjadi URL.
         */
        foreach (self::FILE_FIELDS as $field) {
            $path = $data[$field] ?? null;

            if (
                is_string($path)
                && $path !== ''
                && ! str_starts_with($path, 'http')
            ) {
                $data[$field] = asset(
                    'storage/' . ltrim($path, '/')
                );
            }
        }

        /*
         * Ubah kolom JSON yang tersimpan sebagai string
         * menjadi array.
         */
        foreach (
            [
                'competencies',
                'curriculum',
                'career_prospects',
                'facilities',
                'admission_requirements',
                'missions',
            ] as $field
        ) {
            if (
                isset($data[$field])
                && is_string($data[$field])
            ) {
                $data[$field] = json_decode(
                    $data[$field],
                    true
                ) ?? [];
            }
        }

        return $data;
    }

    /**
     * Label model untuk frontend.
     */
    private function modelLabel(string $class): string
    {
        return match (class_basename($class)) {
            'Program' => 'Program Studi',
            'Faculty' => 'Fakultas',
            'Service' => 'Layanan',
            'News' => 'Berita',
            'Testimonial' => 'Testimonial',
            'Stat' => 'Statistik',
            'HeroPhoto' => 'Foto Beranda',
            default => class_basename($class),
        };
    }
}
