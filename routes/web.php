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

Route::get('/', HomeController::class)->name('home');

Route::get('/prodi/{program:slug}', [ProgramController::class, 'show'])
    ->name('prodi.show');

Route::get('/berita', [NewsController::class, 'index'])
    ->name('berita.index');

Route::get('/berita/{news:slug}', [NewsController::class, 'show'])
    ->name('berita.show');

/*
|--------------------------------------------------------------------------
| Semua user login (superadmin + operator)
| Controller yang menentukan: superadmin langsung simpan,
| operator diajukan ke approval_requests.
|--------------------------------------------------------------------------
*/
Route::middleware(['auth', 'verified', 'active'])->group(function () {
    Route::get('/dashboard', DashboardController::class)->name('dashboard');

    Route::resource('prodi', ProgramController::class)
        ->parameters(['prodi' => 'program'])
        ->names('programs')
        ->except(['create', 'show', 'edit', 'destroy']);

    Route::resource('layanan', ServiceController::class)
        ->parameters(['layanan' => 'service'])
        ->names('services')
        ->except(['create', 'show', 'edit', 'destroy']);

    Route::resource('kelola-berita', AdminNewsController::class)
        ->parameters(['kelola-berita' => 'news'])
        ->names('admin.news')
        ->except(['create', 'show', 'edit', 'destroy']);

    Route::resource('testimonial', TestimonialController::class)
        ->names('testimonials')
        ->except(['create', 'show', 'edit', 'destroy']);

    Route::resource('statistik', StatController::class)
        ->parameters(['statistik' => 'stat'])
        ->names('stats')
        ->except(['create', 'show', 'edit', 'destroy']);

    // Fakultas & foto beranda: operator tambah & edit lewat persetujuan
    Route::get('/fakultas', [FacultyController::class, 'index'])->name('faculties.index');
    Route::post('/fakultas', [FacultyController::class, 'store'])->name('faculties.store');
    Route::put('/fakultas/{faculty}', [FacultyController::class, 'update'])->name('faculties.update');

    Route::get('/foto-beranda', [HeroPhotoController::class, 'index'])->name('hero-photos.index');
    Route::post('/foto-beranda', [HeroPhotoController::class, 'store'])->name('hero-photos.store');
    Route::put('/foto-beranda/{heroPhoto}', [HeroPhotoController::class, 'update'])->name('hero-photos.update');

    // Pengajuan milik user yang login
    Route::get('/pengajuan-saya', [ApprovalController::class, 'mine'])->name('approvals.mine');
});

/*
|--------------------------------------------------------------------------
| Khusus superadmin
|--------------------------------------------------------------------------
*/
Route::middleware(['auth', 'verified', 'active', 'superadmin'])->group(function () {
    // Hapus konten: hanya superadmin
    Route::delete('/prodi/{program}', [ProgramController::class, 'destroy'])->name('programs.destroy');
    Route::delete('/layanan/{service}', [ServiceController::class, 'destroy'])->name('services.destroy');
    Route::delete('/kelola-berita/{news}', [AdminNewsController::class, 'destroy'])->name('admin.news.destroy');
    Route::delete('/testimonial/{testimonial}', [TestimonialController::class, 'destroy'])->name('testimonials.destroy');
    Route::delete('/statistik/{stat}', [StatController::class, 'destroy'])->name('stats.destroy');

    // Hapus fakultas & foto beranda
    Route::delete('/fakultas/{faculty}', [FacultyController::class, 'destroy'])->name('faculties.destroy');

    Route::delete('/foto-beranda/{heroPhoto}', [HeroPhotoController::class, 'destroy'])->name('hero-photos.destroy');

    // Kelola user
    Route::resource('users', UserController::class)
        ->names('users')
        ->except(['create', 'show', 'edit']);

    // Persetujuan
    Route::get('/persetujuan', [ApprovalController::class, 'index'])->name('approvals.index');
    Route::post('/persetujuan/{approvalRequest}/approve', [ApprovalController::class, 'approve'])->name('approvals.approve');
    Route::post('/persetujuan/{approvalRequest}/reject', [ApprovalController::class, 'reject'])->name('approvals.reject');
});

require __DIR__ . '/settings.php';
