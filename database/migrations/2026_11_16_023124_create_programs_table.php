<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('programs', function (Blueprint $table) {
            $table->id();
            $table->string('slug')->unique();
            $table->string('name');
            $table->string('degree', 10);            // D3, D4, S1, S2, S3
            $table->string('accreditation', 30);     // Unggul, Baik Sekali, Baik
            $table->text('description');

            // Konten halaman detail
            $table->string('hero_image')->nullable();
            $table->text('overview')->nullable();
            $table->text('vision')->nullable();
            $table->json('mission')->nullable();     // daftar poin misi
            $table->string('duration', 30)->nullable();
            $table->unsignedSmallInteger('credits')->nullable();

            // Kepala program studi
            $table->string('head_name')->nullable();
            $table->string('head_title')->nullable();
            $table->string('head_photo')->nullable();

            // Data terstruktur (JSON)
            $table->json('competencies')->nullable();
            $table->json('curriculum')->nullable();
            $table->json('career_prospects')->nullable();
            $table->json('facilities')->nullable();
            $table->json('admission_requirements')->nullable();

            // Kontak
            $table->string('contact_email')->nullable();
            $table->string('contact_phone', 30)->nullable();

            // Statistik & pengaturan
            $table->unsignedInteger('student_count')->default(0);
            $table->unsignedSmallInteger('sort_order')->default(0);
            $table->boolean('is_active')->default(true);

            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('programs');
    }
};
