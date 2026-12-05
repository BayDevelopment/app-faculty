<?php

namespace App\Services;

use App\Models\ApprovalRequest;
use App\Models\HeroPhoto;
use App\Models\User;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;

class ApprovalService
{
    /** Kolom file di semua tabel konten. */
    private const FILE_FIELDS = ['image', 'hero_image', 'photo', 'head_photo', 'gambar'];

    public function submit(
        string $modelClass,
        string $action,
        ?array $payload,
        User $user,
        ?Model $record = null
    ): ApprovalRequest {
        if (
            $record && ApprovalRequest::pending()
            ->where('model_type', $modelClass)
            ->where('model_id', $record->id)
            ->exists()
        ) {
            throw ValidationException::withMessages([
                'approval' => 'Data ini masih punya pengajuan yang menunggu persetujuan.',
            ]);
        }

        return ApprovalRequest::create([
            'model_type'   => $modelClass,
            'model_id'     => $record?->id,
            'action'       => $action,
            'payload'      => $payload,
            // getAttributes() = data mentah, tanpa accessor (mis. URL gambar)
            'original'     => $record?->getAttributes(),
            'requested_by' => $user->id,
        ]);
    }

    public function approve(ApprovalRequest $req, User $reviewer): void
    {
        abort_unless($reviewer->isSuperAdmin(), 403);
        abort_unless($req->status === 'pending', 422);

        $class   = $req->model_type;
        $payload = $req->payload ?? [];
        $moved   = []; // [dari => ke], untuk rollback kalau DB gagal

        $this->assertSlugAvailable($class, $req, $payload);

        // Pindahkan file dari pending/ ke folder final
        foreach (self::FILE_FIELDS as $field) {
            $path = $payload[$field] ?? null;

            if (is_string($path) && str_starts_with($path, 'pending/')) {
                $final = Str::after($path, 'pending/');
                Storage::disk('public')->move($path, $final);
                $moved[$path] = $final;
                $payload[$field] = $final;
            }
        }

        try {
            DB::transaction(function () use ($req, $reviewer, $class, $payload) {
                $oldFiles = [];

                // Urutan foto beranda ditentukan saat disetujui supaya tidak bentrok
                if ($req->action === 'create' && $class === HeroPhoto::class) {
                    $payload['posisi'] = (HeroPhoto::max('posisi') ?? 0) + 1;
                }

                match ($req->action) {
                    'create' => $class::create($payload),

                    'update' => (function () use ($class, $req, $payload, &$oldFiles) {
                        $record = $class::findOrFail($req->model_id);

                        foreach (self::FILE_FIELDS as $field) {
                            // Diganti atau dikosongkan (mis. gambar diganti ikon)
                            if (
                                array_key_exists($field, $payload)
                                && $payload[$field] !== $record->getRawOriginal($field)
                            ) {
                                $oldFiles[] = $record->getRawOriginal($field);
                            }
                        }

                        $record->update($payload);
                    })(),

                    'delete' => (function () use ($class, $req, &$oldFiles) {
                        $record = $class::findOrFail($req->model_id);

                        foreach (self::FILE_FIELDS as $field) {
                            $oldFiles[] = $record->getRawOriginal($field);
                        }

                        $record->delete();
                    })(),
                };

                $req->update([
                    'payload'     => $req->action === 'delete' ? $req->payload : $payload,
                    'status'      => 'approved',
                    'reviewed_by' => $reviewer->id,
                    'reviewed_at' => now(),
                ]);

                // Hapus file lama hanya setelah semua berhasil
                DB::afterCommit(fn() => collect($oldFiles)->each(fn($f) => $this->deleteFile($f)));
            });
        } catch (\Throwable $e) {
            // DB gagal: kembalikan file ke folder pending supaya pengajuan masih utuh
            foreach ($moved as $from => $to) {
                Storage::disk('public')->move($to, $from);
            }
            throw $e;
        }
    }

    public function reject(ApprovalRequest $req, User $reviewer, ?string $note = null): void
    {
        abort_unless($reviewer->isSuperAdmin(), 403);
        abort_unless($req->status === 'pending', 422);

        // Buang file pending milik pengajuan ini
        foreach ($req->payload ?? [] as $value) {
            if (is_string($value) && str_starts_with($value, 'pending/')) {
                Storage::disk('public')->delete($value);
            }
        }

        $req->update([
            'status'      => 'rejected',
            'reviewed_by' => $reviewer->id,
            'reviewed_at' => now(),
            'note'        => $note,
        ]);
    }

    /** Cek ulang slug karena bisa bentrok sejak pengajuan dibuat. */
    private function assertSlugAvailable(string $class, ApprovalRequest $req, array $payload): void
    {
        if (empty($payload['slug']) || ! in_array($req->action, ['create', 'update'], true)) {
            return;
        }

        $exists = $class::where('slug', $payload['slug'])
            ->when($req->action === 'update', fn($q) => $q->whereKeyNot($req->model_id))
            ->exists();

        if ($exists) {
            throw ValidationException::withMessages([
                'approval' => 'Slug sudah dipakai konten lain. Tolak pengajuan ini dan minta operator mengajukan ulang.',
            ]);
        }
    }

    private function deleteFile(?string $path): void
    {
        if ($path && ! str_starts_with($path, 'http')) {
            Storage::disk('public')->delete($path);
        }
    }
}
