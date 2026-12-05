<?php

namespace Tests\Feature;

use App\Models\ApprovalRequest;
use App\Models\Faculty;
use App\Models\HeroPhoto;
use App\Models\Service;
use App\Models\Stat;
use App\Models\Testimonial;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use PHPUnit\Framework\Attributes\DataProvider;
use Tests\TestCase;

class ApprovalFlowTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();

        Storage::fake('public');
    }

    /* ------------------------------------------------------------------
     | Helper User
     * ------------------------------------------------------------------ */

    private function superadmin(): User
    {
        return User::factory()->create([
            'role' => 'superadmin',
            'status' => 'active',
        ]);
    }

    private function operator(): User
    {
        return User::factory()->create([
            'role' => 'operator',
            'status' => 'active',
        ]);
    }

    /* ---------------------------- Helper ------------------------------ */

    private function serviceData(array $override = []): array
    {
        return array_merge([
            'title' => 'Perpustakaan',
            'description' => 'Layanan baca',
            'icon' => 'book',
            'url' => null,
            'sort_order' => 1,
            'is_active' => true,
        ], $override);
    }

    private function makeService(): Service
    {
        return Service::forceCreate(
            $this->serviceData([
                'title' => 'Lama',
            ])
        );
    }

    private function approve(ApprovalRequest $request)
    {
        return $this->actingAs($this->superadmin())
            ->post(route('approvals.approve', $request));
    }

    private function reject(
        ApprovalRequest $request,
        string $note = 'Belum sesuai'
    ) {
        return $this->actingAs($this->superadmin())
            ->post(
                route('approvals.reject', $request),
                ['note' => $note]
            );
    }

    private function lastRequest(): ApprovalRequest
    {
        return ApprovalRequest::query()
            ->latest('id')
            ->firstOrFail();
    }

    /* ------------------------- Tambah & edit -------------------------- */

    public function test_tambah_oleh_operator_tayang_setelah_disetujui(): void
    {
        $this->actingAs($this->operator())
            ->post(
                route('services.store'),
                $this->serviceData()
            )
            ->assertSessionHasNoErrors();

        $this->assertDatabaseCount('services', 0);

        $this->assertSame(
            'pending',
            $this->lastRequest()->status
        );

        $this->approve($this->lastRequest())
            ->assertSessionHas('success');

        $this->assertDatabaseHas('services', [
            'title' => 'Perpustakaan',
        ]);

        $this->assertSame(
            'approved',
            $this->lastRequest()->status
        );
    }

    public function test_edit_oleh_operator_tidak_mengubah_data_sebelum_disetujui(): void
    {
        $service = $this->makeService();

        $this->actingAs($this->operator())
            ->put(
                route('services.update', $service),
                $this->serviceData([
                    'title' => 'Baru',
                ])
            )
            ->assertSessionHasNoErrors();

        // Data asli belum berubah sebelum approval.
        $this->assertSame(
            'Lama',
            $service->fresh()->title
        );

        $this->approve($this->lastRequest());

        // Setelah approval baru berubah.
        $this->assertSame(
            'Baru',
            $service->fresh()->title
        );
    }

    public function test_superadmin_menyimpan_langsung_tanpa_pengajuan(): void
    {
        $this->actingAs($this->superadmin())
            ->post(
                route('services.store'),
                $this->serviceData()
            )
            ->assertSessionHasNoErrors();

        $this->assertDatabaseCount('services', 1);

        $this->assertDatabaseCount(
            'approval_requests',
            0
        );
    }

    /* ----------------------------- Hapus ------------------------------ */

    public static function deleteRoutes(): array
    {
        // Nama route + id sembarang:
        // middleware harus menolak sebelum controller.
        return [
            'prodi' => ['programs.destroy'],
            'layanan' => ['services.destroy'],
            'berita' => ['admin.news.destroy'],
            'testimonial' => ['testimonials.destroy'],
            'statistik' => ['stats.destroy'],
            'fakultas' => ['faculties.destroy'],
            'foto beranda' => ['hero-photos.destroy'],
        ];
    }

    #[DataProvider('deleteRoutes')]
    public function test_route_hapus_dijaga_middleware_superadmin(
        string $name
    ): void {
        $route = app('router')
            ->getRoutes()
            ->getByName($name);

        $this->assertNotNull(
            $route,
            "Route {$name} tidak ada"
        );

        $this->assertContains(
            'superadmin',
            $route->gatherMiddleware()
        );
    }

    public function test_operator_tidak_bisa_menghapus(): void
    {
        $service = $this->makeService();

        $this->actingAs($this->operator())
            ->delete(
                route('services.destroy', $service)
            )
            ->assertForbidden();

        $this->assertDatabaseHas(
            'services',
            ['id' => $service->id]
        );
    }

    public function test_superadmin_bisa_menghapus(): void
    {
        $service = $this->makeService();

        $this->actingAs($this->superadmin())
            ->delete(
                route('services.destroy', $service)
            );

        $this->assertDatabaseMissing(
            'services',
            ['id' => $service->id]
        );
    }

    /* --------------------------- Persetujuan -------------------------- */

    public function test_operator_tidak_bisa_menyetujui_atau_menolak(): void
    {
        $operator = $this->operator();

        $this->actingAs($operator)
            ->post(
                route('services.store'),
                $this->serviceData()
            );

        $request = $this->lastRequest();

        $this->actingAs($operator)
            ->post(
                route('approvals.approve', $request)
            )
            ->assertForbidden();

        $this->actingAs($operator)
            ->post(
                route('approvals.reject', $request),
                ['note' => 'x']
            )
            ->assertForbidden();

        $this->assertSame(
            'pending',
            $request->fresh()->status
        );
    }

    public function test_tolak_wajib_alasan(): void
    {
        $this->actingAs($this->operator())
            ->post(
                route('services.store'),
                $this->serviceData()
            );

        $request = $this->lastRequest();

        $this->reject($request, '')
            ->assertSessionHasErrors('note');

        $this->assertSame(
            'pending',
            $request->fresh()->status
        );
    }

    public function test_tolak_tidak_mengubah_data(): void
    {
        $service = $this->makeService();

        $this->actingAs($this->operator())
            ->put(
                route('services.update', $service),
                $this->serviceData([
                    'title' => 'Baru',
                ])
            );

        $this->reject($this->lastRequest());

        $this->assertSame(
            'Lama',
            $service->fresh()->title
        );

        $this->assertSame(
            'rejected',
            $this->lastRequest()->status
        );

        $this->assertSame(
            'Belum sesuai',
            $this->lastRequest()->note
        );
    }

    public function test_pengajuan_dobel_untuk_data_yang_sama_ditolak(): void
    {
        $service = $this->makeService();

        $operator = $this->operator();

        $this->actingAs($operator)
            ->put(
                route('services.update', $service),
                $this->serviceData()
            );

        $this->actingAs($operator)
            ->put(
                route('services.update', $service),
                $this->serviceData()
            )
            ->assertSessionHasErrors('approval');

        $this->assertDatabaseCount(
            'approval_requests',
            1
        );
    }

    public function test_pengajuan_tidak_bisa_diproses_dua_kali(): void
    {
        $this->actingAs($this->operator())
            ->post(
                route('services.store'),
                $this->serviceData()
            );

        $request = $this->lastRequest();

        $this->approve($request);

        $this->approve($request)
            ->assertSessionHas('error');

        $this->assertDatabaseCount(
            'services',
            1
        );
    }

    /* ------------------------------ File ------------------------------ */

    private function testimonialData(array $override = []): array
    {
        return array_merge([
            'name' => 'Rina',
            'batch' => '2017',
            'job' => 'Staf',
            'company' => 'PT Contoh',
            'quote' => '<p>Bagus</p>',
            'sort_order' => 1,
            'is_active' => true,
        ], $override);
    }

    private function makeTestimonialWithPhoto(): Testimonial
    {
        Storage::disk('public')->put(
            'testimonials/lama.jpg',
            'x'
        );

        return Testimonial::forceCreate(
            $this->testimonialData([
                'photo' => 'testimonials/lama.jpg',
            ])
        );
    }

    private function submitNewPhoto(
        Testimonial $testimonial
    ): string {
        $this->actingAs($this->operator())
            ->put(
                route('testimonials.update', $testimonial),
                $this->testimonialData([
                    'photo' => UploadedFile::fake()->image('baru.jpg'),
                ])
            )
            ->assertSessionHasNoErrors();

        return $this->lastRequest()->payload['photo'];
    }

    public function test_foto_baru_pindah_dan_foto_lama_terhapus_saat_disetujui(): void
    {
        $testimonial = $this->makeTestimonialWithPhoto();

        $pending = $this->submitNewPhoto($testimonial);

        $this->assertStringStartsWith(
            'pending/',
            $pending
        );

        // Pengganti assertExists().
        $this->assertTrue(
            Storage::disk('public')->exists($pending)
        );

        $this->assertTrue(
            Storage::disk('public')->exists(
                'testimonials/lama.jpg'
            )
        );

        $this->approve($this->lastRequest());

        $final = $testimonial
            ->fresh()
            ->getRawOriginal('photo');

        // Pengganti assertExists().
        $this->assertTrue(
            Storage::disk('public')->exists($final)
        );

        // Pengganti assertMissing().
        $this->assertFalse(
            Storage::disk('public')->exists($pending)
        );

        $this->assertFalse(
            Storage::disk('public')->exists(
                'testimonials/lama.jpg'
            )
        );

        $this->assertSame(
            $final,
            $this->lastRequest()->payload['photo']
        );
    }

    public function test_foto_pending_dihapus_saat_ditolak(): void
    {
        $testimonial = $this->makeTestimonialWithPhoto();

        $pending = $this->submitNewPhoto($testimonial);

        $this->reject($this->lastRequest());

        // Pengganti assertMissing().
        $this->assertFalse(
            Storage::disk('public')->exists($pending)
        );

        // Foto lama harus tetap ada.
        $this->assertTrue(
            Storage::disk('public')->exists(
                'testimonials/lama.jpg'
            )
        );
    }

    public function test_edit_tanpa_ganti_foto_mempertahankan_foto_lama(): void
    {
        $testimonial = $this->makeTestimonialWithPhoto();

        $this->actingAs($this->operator())
            ->put(
                route('testimonials.update', $testimonial),
                $this->testimonialData([
                    'name' => 'Rina M',
                ])
            );

        $this->approve($this->lastRequest());

        $this->assertSame(
            'testimonials/lama.jpg',
            $testimonial->fresh()->getRawOriginal('photo')
        );

        $this->assertTrue(
            Storage::disk('public')->exists(
                'testimonials/lama.jpg'
            )
        );
    }

    public function test_statistik_ganti_gambar_ke_ikon_menghapus_file_lama(): void
    {
        Storage::disk('public')->put(
            'stats/lama.jpg',
            'x'
        );

        $data = [
            'label' => 'Mahasiswa',
            'value' => 10,
            'sort_order' => 1,
            'is_active' => true,
        ];

        $stat = Stat::forceCreate(
            $data + [
                'image' => 'stats/lama.jpg',
            ]
        );

        $this->actingAs($this->operator())
            ->put(
                route('stats.update', $stat),
                $data + [
                    'icon' => 'users',
                ]
            )
            ->assertSessionHasNoErrors();

        // Sebelum approval foto lama masih ada.
        $this->assertTrue(
            Storage::disk('public')->exists(
                'stats/lama.jpg'
            )
        );

        $this->approve($this->lastRequest());

        $this->assertNull(
            $stat->fresh()->getRawOriginal('image')
        );

        // Setelah approval foto lama harus terhapus.
        $this->assertFalse(
            Storage::disk('public')->exists(
                'stats/lama.jpg'
            )
        );
    }

    /* ---------------------- Foto beranda & fakultas ------------------- */

    public function test_posisi_foto_beranda_dihitung_saat_disetujui(): void
    {
        $operator = $this->operator();

        foreach (['a.jpg', 'b.jpg'] as $name) {
            $this->actingAs($operator)
                ->post(
                    route('hero-photos.store'),
                    [
                        'gambar' => UploadedFile::fake()->image($name),
                    ]
                )
                ->assertSessionHasNoErrors();
        }

        $this->assertDatabaseCount(
            'hero_photos',
            0
        );

        ApprovalRequest::query()
            ->orderBy('id')
            ->get()
            ->each(
                fn($r) => $this->approve($r)
            );

        $this->assertSame(
            [1, 2],
            HeroPhoto::orderBy('posisi')
                ->pluck('posisi')
                ->map(fn($p) => (int) $p)
                ->all()
        );
    }

    public function test_tambah_fakultas_oleh_operator_menunggu_persetujuan(): void
    {
        $this->actingAs($this->operator())
            ->post(
                route('faculties.store'),
                [
                    'name' => 'Fakultas Teknik',
                    'university' => 'Universitas Contoh',
                    'tagline' => 'Maju',
                    'description' => 'Deskripsi',
                    'hero_image' => UploadedFile::fake()->image('hero.jpg'),
                    'vision' => 'Visi',
                    'missions' => ['Misi satu'],
                    'address' => 'Jalan Contoh',
                    'email' => 'ft@example.com',
                    'phone' => '021000000',
                ]
            )
            ->assertSessionHasNoErrors();

        $this->assertDatabaseCount(
            'faculties',
            0
        );

        $this->approve($this->lastRequest())
            ->assertSessionHas('success');

        $this->assertSame(
            ['Misi satu'],
            Faculty::firstOrFail()->missions
        );
    }
}
