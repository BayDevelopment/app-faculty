<?php

use App\Http\Controllers\Admin\NewsController as AdminNewsController;
use App\Http\Controllers\ApprovalController;
use App\Http\Controllers\DashboardController;
use App\Http\Controllers\FacultyController;
use App\Http\Controllers\HeroPhotoController;
use App\Http\Controllers\HomeController;
use App\Http\Controllers\NewsController;
use App\Http\Controllers\ProgramController;
use App\Http\Controllers\ServiceController;
use App\Http\Controllers\StatController;
use App\Http\Controllers\TestimonialController;
use App\Http\Controllers\UserController;
use Illuminate\Support\Facades\Route;

/*
|--------------------------------------------------------------------------
| Publik
|--------------------------------------------------------------------------
*/

Route::get('/', HomeController::class)
    ->name('home');

Route::get('/prodi/{program:slug}', [ProgramController::class, 'show'])
    ->name('prodi.show');

Route::get('/berita', [NewsController::class, 'index'])
    ->name('berita.index');

Route::get('/berita/{news:slug}', [NewsController::class, 'show'])
    ->name('berita.show');


/*
|--------------------------------------------------------------------------
| Semua User yang Sudah Login
|--------------------------------------------------------------------------
|
| Super Admin dan Operator dapat mengakses halaman pengelolaan konten.
|
| Super Admin:
|   -> perubahan dapat langsung disimpan
|
| Operator:
|   -> perubahan diajukan melalui approval_requests
|
*/

Route::middleware(['auth', 'verified', 'active'])->group(function () {

    /*
    |--------------------------------------------------------------------------
    | Dashboard
    |--------------------------------------------------------------------------
    */

    Route::get('/dashboard', DashboardController::class)
        ->name('dashboard');


    /*
    |--------------------------------------------------------------------------
    | Program Studi
    |--------------------------------------------------------------------------
    */

    Route::resource('prodi', ProgramController::class)
        ->parameters([
            'prodi' => 'program',
        ])
        ->names('programs')
        ->except([
            'create',
            'show',
            'edit',
            'destroy',
        ]);


    /*
    |--------------------------------------------------------------------------
    | Layanan
    |--------------------------------------------------------------------------
    */

    Route::resource('layanan', ServiceController::class)
        ->parameters([
            'layanan' => 'service',
        ])
        ->names('services')
        ->except([
            'create',
            'show',
            'edit',
            'destroy',
        ]);


    /*
    |--------------------------------------------------------------------------
    | Berita
    |--------------------------------------------------------------------------
    */

    Route::resource('kelola-berita', AdminNewsController::class)
        ->parameters([
            'kelola-berita' => 'news',
        ])
        ->names('admin.news')
        ->except([
            'create',
            'show',
            'edit',
            'destroy',
        ]);


    /*
    |--------------------------------------------------------------------------
    | Testimonial
    |--------------------------------------------------------------------------
    */

    Route::resource('testimonial', TestimonialController::class)
        ->names('testimonials')
        ->except([
            'create',
            'show',
            'edit',
            'destroy',
        ]);


    /*
    |--------------------------------------------------------------------------
    | Statistik
    |--------------------------------------------------------------------------
    */

    Route::resource('statistik', StatController::class)
        ->parameters([
            'statistik' => 'stat',
        ])
        ->names('stats')
        ->except([
            'create',
            'show',
            'edit',
            'destroy',
        ]);


    /*
    |--------------------------------------------------------------------------
    | Fakultas
    |--------------------------------------------------------------------------
    |
    | Super Admin dan Operator dapat melihat, menambah, dan mengubah.
    | Hak akses proses penyimpanan ditentukan oleh Controller.
    |
    */

    Route::get('/fakultas', [FacultyController::class, 'index'])
        ->name('faculties.index');

    Route::post('/fakultas', [FacultyController::class, 'store'])
        ->name('faculties.store');

    Route::put('/fakultas/{faculty}', [FacultyController::class, 'update'])
        ->name('faculties.update');


    /*
    |--------------------------------------------------------------------------
    | Foto Beranda
    |--------------------------------------------------------------------------
    */

    Route::get('/foto-beranda', [HeroPhotoController::class, 'index'])
        ->name('hero-photos.index');

    Route::post('/foto-beranda', [HeroPhotoController::class, 'store'])
        ->name('hero-photos.store');

    Route::put('/foto-beranda/{heroPhoto}', [HeroPhotoController::class, 'update'])
        ->name('hero-photos.update');


    /*
    |--------------------------------------------------------------------------
    | Pengajuan Saya
    |--------------------------------------------------------------------------
    |
    | Setiap user hanya melihat pengajuan miliknya sendiri.
    |
    | Controller:
    | ApprovalController@mine
    |
    | View:
    | resources/js/pages/approvals/mine.tsx
    |
    */

    Route::get('/pengajuan-saya', [ApprovalController::class, 'mine'])
        ->name('approvals.mine');
});


/*
|--------------------------------------------------------------------------
| Khusus Super Admin
|--------------------------------------------------------------------------
|
| Semua route di dalam group ini hanya dapat diakses oleh user
| dengan role superadmin.
|
*/

Route::middleware([
    'auth',
    'verified',
    'active',
    'superadmin',
])->group(function () {

    /*
    |--------------------------------------------------------------------------
    | Hapus Program Studi
    |--------------------------------------------------------------------------
    */

    Route::delete('/prodi/{program}', [ProgramController::class, 'destroy'])
        ->name('programs.destroy');


    /*
    |--------------------------------------------------------------------------
    | Hapus Layanan
    |--------------------------------------------------------------------------
    */

    Route::delete('/layanan/{service}', [ServiceController::class, 'destroy'])
        ->name('services.destroy');


    /*
    |--------------------------------------------------------------------------
    | Hapus Berita
    |--------------------------------------------------------------------------
    */

    Route::delete('/kelola-berita/{news}', [AdminNewsController::class, 'destroy'])
        ->name('admin.news.destroy');


    /*
    |--------------------------------------------------------------------------
    | Hapus Testimonial
    |--------------------------------------------------------------------------
    */

    Route::delete('/testimonial/{testimonial}', [TestimonialController::class, 'destroy'])
        ->name('testimonials.destroy');


    /*
    |--------------------------------------------------------------------------
    | Hapus Statistik
    |--------------------------------------------------------------------------
    */

    Route::delete('/statistik/{stat}', [StatController::class, 'destroy'])
        ->name('stats.destroy');


    /*
    |--------------------------------------------------------------------------
    | Hapus Fakultas
    |--------------------------------------------------------------------------
    */

    Route::delete('/fakultas/{faculty}', [FacultyController::class, 'destroy'])
        ->name('faculties.destroy');


    /*
    |--------------------------------------------------------------------------
    | Hapus Foto Beranda
    |--------------------------------------------------------------------------
    */

    Route::delete('/foto-beranda/{heroPhoto}', [HeroPhotoController::class, 'destroy'])
        ->name('hero-photos.destroy');


    /*
    |--------------------------------------------------------------------------
    | Kelola User
    |--------------------------------------------------------------------------
    */

    Route::resource('users', UserController::class)
        ->names('users')
        ->except([
            'create',
            'show',
            'edit',
        ]);


    /*
    |--------------------------------------------------------------------------
    | Persetujuan
    |--------------------------------------------------------------------------
    |
    | Halaman ini khusus Super Admin.
    |
    | View:
    | resources/js/pages/approvals/index.tsx
    |
    */

    Route::get('/persetujuan', [ApprovalController::class, 'index'])
        ->name('approvals.index');

    Route::post(
        '/persetujuan/{approvalRequest}/approve',
        [ApprovalController::class, 'approve']
    )->name('approvals.approve');

    Route::post(
        '/persetujuan/{approvalRequest}/reject',
        [ApprovalController::class, 'reject']
    )->name('approvals.reject');
});


/*
|--------------------------------------------------------------------------
| Settings
|--------------------------------------------------------------------------
*/

require __DIR__ . '/settings.php';
