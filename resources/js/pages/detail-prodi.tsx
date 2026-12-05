import { Head, Link } from "@inertiajs/react";
import {
    ArrowRight,
    Award,
    BookOpen,
    Briefcase,
    Building2,
    CheckCircle2,
    ChevronRight,
    Clock,
    GraduationCap,
    Mail,
    Phone,
    Users,
    type LucideIcon,
} from "lucide-react";
import { useEffect, useState, type KeyboardEvent } from "react";
import Blob from "@/components/blob";
import Reveal from "@/components/reveal";
import RichText, { stripTags } from "@/components/rich-text";
import PublicLayout from "@/layouts/public-layout";

/* ------------------------------------------------------------------ */
/*  TYPES — sesuai kolom tabel `programs`                               */
/* ------------------------------------------------------------------ */

type Semester = { semester: string; courses: string[] };

type ProgramDetail = {
    id: number;
    slug: string;
    name: string;
    degree: string;
    accreditation: string;
    description: string | null;
    student_count: number | null;
    hero_image: string | null;
    overview: string | null;
    vision: string | null;
    duration: string | null;
    credits: number | null;
    head_name: string | null;
    head_title: string | null;
    head_photo: string | null;
    competencies: string[] | null;
    curriculum: Semester[] | null;
    career_prospects: string[] | null;
    facilities: string[] | null;
    admission_requirements: string[] | null;
    contact_email: string | null;
    contact_phone: string | null;
};

type RelatedProgram = Pick<
    ProgramDetail,
    | "id"
    | "slug"
    | "name"
    | "degree"
    | "accreditation"
    | "description"
    | "student_count"
>;

type Props = {
    program: ProgramDetail;
    related?: RelatedProgram[];
};

const formatNumber = (n: number) => n.toLocaleString("id-ID");

/** Admin bisa mengisi "1" atau "Semester 1"; keduanya tampil "Semester 1". */
const semesterLabel = (value: string) =>
    /^\d+$/.test(String(value).trim()) ? `Semester ${value}` : value;

const CARD =
    "rounded-2xl border border-slate-200 bg-white dark:border-white/10 dark:bg-white/[0.04]";

function SectionHeading({ title, text }: { title: string; text?: string }) {
    return (
        <Reveal className="mb-6">
            <h2 className="text-2xl font-extrabold tracking-tight text-indigo-950 sm:text-3xl dark:text-white">
                {title}
            </h2>
            {text && (
                <p className="mt-2 text-slate-600 dark:text-slate-300">
                    {text}
                </p>
            )}
        </Reveal>
    );
}

/* ------------------------------------------------------------------ */
/*  HALAMAN                                                             */
/* ------------------------------------------------------------------ */

export default function DetailProdi({ program, related = [] }: Props) {
    const competencies = program.competencies ?? [];
    const curriculum = program.curriculum ?? [];
    const careers = program.career_prospects ?? [];
    const facilities = program.facilities ?? [];
    const requirements = program.admission_requirements ?? [];

    const [activeSemester, setActiveSemester] = useState(0);

    useEffect(() => {
        setActiveSemester(0);
    }, [program.id]);

    const safeIndex =
        curriculum.length > 0
            ? Math.min(activeSemester, curriculum.length - 1)
            : 0;
    const semester = curriculum[safeIndex];
    const courses = semester?.courses ?? [];

    const metaDescription = stripTags(program.description ?? "").slice(0, 160);

    const hasRegistrationInfo =
        requirements.length > 0 ||
        !!program.contact_email ||
        !!program.contact_phone;

    const facts: { icon: LucideIcon; label: string; value: string }[] = [
        program.duration
            ? { icon: Clock, label: "Lama studi", value: program.duration }
            : null,
        program.credits
            ? {
                  icon: BookOpen,
                  label: "Beban studi",
                  value: `${program.credits} SKS`,
              }
            : null,
        {
            icon: Users,
            label: "Mahasiswa aktif",
            value: formatNumber(program.student_count ?? 0),
        },
        { icon: Award, label: "Akreditasi", value: program.accreditation },
    ].filter(
        (f): f is { icon: LucideIcon; label: string; value: string } =>
            f !== null,
    );

    /** Navigasi tab dengan panah kiri/kanan, Home, dan End. */
    const onTabKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
        const last = curriculum.length - 1;
        let next = safeIndex;

        if (e.key === "ArrowRight")
            next = safeIndex >= last ? 0 : safeIndex + 1;
        else if (e.key === "ArrowLeft")
            next = safeIndex <= 0 ? last : safeIndex - 1;
        else if (e.key === "Home") next = 0;
        else if (e.key === "End") next = last;
        else return;

        e.preventDefault();
        setActiveSemester(next);
        requestAnimationFrame(() =>
            document.getElementById(`tab-semester-${next}`)?.focus(),
        );
    };

    return (
        <PublicLayout>
            <Head title={`Program Studi ${program.name}`}>
                {metaDescription && (
                    <meta name="description" content={metaDescription} />
                )}
            </Head>

            {/* ============ HERO ============ */}
            <section className="relative overflow-hidden">
                <Blob className="-top-24 -left-32 h-[26rem] w-[26rem] bg-gradient-to-br from-indigo-400/50 to-sky-300/40 dark:opacity-30" />
                <Blob className="top-10 right-[-8rem] h-[28rem] w-[28rem] bg-gradient-to-br from-teal-300/50 to-emerald-200/40 dark:opacity-30" />
                <Blob className="bottom-[-6rem] left-1/3 h-64 w-64 bg-gradient-to-br from-amber-200/60 to-orange-200/30 dark:opacity-20" />

                <div className="relative mx-auto grid max-w-7xl items-center gap-10 px-4 pt-28 pb-28 sm:px-6 lg:grid-cols-2 lg:gap-12 lg:px-8 lg:pt-36 lg:pb-32">
                    <div className="min-w-0">
                        <Reveal>
                            <nav
                                aria-label="Breadcrumb"
                                className="flex flex-wrap items-center gap-1.5 text-sm text-slate-500 dark:text-slate-400"
                            >
                                <a
                                    href="/#beranda"
                                    className="hover:text-indigo-700 dark:hover:text-white"
                                >
                                    Beranda
                                </a>
                                <ChevronRight className="h-3.5 w-3.5" />
                                <a
                                    href="/#prodi"
                                    className="hover:text-indigo-700 dark:hover:text-white"
                                >
                                    Program studi
                                </a>
                                <ChevronRight className="h-3.5 w-3.5" />
                                <span
                                    aria-current="page"
                                    className="font-medium text-indigo-900 dark:text-white"
                                >
                                    {program.name}
                                </span>
                            </nav>
                        </Reveal>

                        <Reveal
                            delay={100}
                            className="mt-6 flex flex-wrap gap-2"
                        >
                            <span className="rounded-lg bg-indigo-100 px-3 py-1 text-sm font-semibold text-indigo-700 dark:bg-indigo-400/15 dark:text-indigo-200">
                                {program.degree}
                            </span>
                            <span className="rounded-lg bg-amber-100 px-3 py-1 text-sm font-medium text-amber-800 dark:bg-amber-400/15 dark:text-amber-200">
                                Akreditasi {program.accreditation}
                            </span>
                        </Reveal>

                        <Reveal delay={200}>
                            <h1 className="mt-5 text-4xl leading-[1.15] font-extrabold tracking-tight break-words text-indigo-950 sm:text-5xl dark:text-white">
                                {program.name}
                            </h1>
                        </Reveal>

                        <Reveal delay={300} className="min-w-0">
                            <RichText
                                content={program.description}
                                tone="light"
                                collapsible
                                collapsedHeight={150}
                                className="mt-5 max-w-xl min-w-0 text-lg"
                            />
                        </Reveal>

                        <Reveal
                            delay={400}
                            className="mt-8 flex flex-wrap gap-3"
                        >
                            {curriculum.length > 0 && (
                                <a
                                    href="#kurikulum"
                                    className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-700 px-6 py-3 text-sm font-semibold text-white shadow-lg shadow-indigo-700/25 transition hover:bg-indigo-800 sm:w-auto dark:bg-indigo-500 dark:hover:bg-indigo-400"
                                >
                                    Lihat kurikulum
                                    <ArrowRight className="h-4 w-4" />
                                </a>
                            )}
                            {program.contact_email && (
                                <a
                                    href={`mailto:${program.contact_email}`}
                                    className="inline-flex w-full items-center justify-center rounded-xl border border-slate-300 bg-white/80 px-6 py-3 text-sm font-semibold text-slate-700 backdrop-blur transition hover:border-indigo-300 hover:text-indigo-700 sm:w-auto dark:border-white/15 dark:bg-white/5 dark:text-slate-200 dark:hover:border-white/30 dark:hover:text-white"
                                >
                                    Hubungi program studi
                                </a>
                            )}
                        </Reveal>
                    </div>

                    <Reveal delay={250}>
                        {program.hero_image ? (
                            <img
                                src={program.hero_image}
                                alt={`Kegiatan mahasiswa ${program.name}`}
                                className="aspect-[4/3] w-full rounded-3xl object-cover shadow-xl"
                            />
                        ) : (
                            <div className="grid aspect-[4/3] w-full place-items-center rounded-3xl bg-gradient-to-br from-indigo-600 to-teal-500 text-white shadow-xl">
                                <GraduationCap className="h-16 w-16" />
                            </div>
                        )}
                    </Reveal>
                </div>
            </section>

            {/* ============ FAKTA SINGKAT ============ */}
            {facts.length > 0 && (
                <section
                    aria-label="Fakta singkat"
                    className="relative z-10 -mt-14 lg:-mt-16"
                >
                    <div className="mx-auto grid max-w-7xl grid-cols-2 gap-3 px-4 sm:gap-4 sm:px-6 lg:grid-cols-4 lg:px-8">
                        {facts.map((f, i) => (
                            <Reveal
                                key={f.label}
                                delay={i * 100}
                                className="h-full"
                            >
                                <div
                                    className={`flex h-full flex-col items-start gap-3 p-4 shadow-sm sm:flex-row sm:items-center sm:gap-4 sm:p-5 ${CARD}`}
                                >
                                    <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-indigo-100 to-teal-100 text-indigo-700 sm:h-12 sm:w-12 dark:from-indigo-400/20 dark:to-teal-400/20 dark:text-indigo-200">
                                        <f.icon className="h-5 w-5 sm:h-6 sm:w-6" />
                                    </span>
                                    <div className="min-w-0">
                                        <p className="text-base leading-tight font-bold break-words text-indigo-950 sm:text-lg dark:text-white">
                                            {f.value}
                                        </p>
                                        <p className="text-sm text-slate-500 dark:text-slate-400">
                                            {f.label}
                                        </p>
                                    </div>
                                </div>
                            </Reveal>
                        ))}
                    </div>
                </section>
            )}

            {/* ============ ISI UTAMA ============ */}
            <section className="py-16 lg:py-24">
                <div className="mx-auto grid max-w-7xl gap-12 px-4 sm:px-6 lg:grid-cols-3 lg:px-8">
                    <div className="min-w-0 space-y-16 lg:col-span-2">
                        {/* Tentang & visi */}
                        <div>
                            <SectionHeading title="Tentang program studi" />
                            <Reveal delay={80} className="min-w-0">
                                <RichText
                                    content={
                                        program.overview || program.description
                                    }
                                    tone="light"
                                    collapsible
                                    collapsedHeight={300}
                                    className="mt-1 min-w-0"
                                />
                            </Reveal>
                            {program.vision && (
                                <Reveal delay={160} className="mt-8">
                                    <div className="rounded-3xl bg-gradient-to-br from-indigo-700 via-indigo-600 to-teal-500 p-7 text-white shadow-xl shadow-indigo-600/20">
                                        <h3 className="text-base font-bold text-indigo-100">
                                            Visi program studi
                                        </h3>
                                        <p className="mt-2 text-lg leading-relaxed font-medium">
                                            {program.vision}
                                        </p>
                                    </div>
                                </Reveal>
                            )}
                        </div>

                        {/* Kompetensi */}
                        {competencies.length > 0 && (
                            <div>
                                <SectionHeading
                                    title="Kompetensi lulusan"
                                    text="Kemampuan yang akan kamu kuasai saat lulus."
                                />
                                <div className="grid gap-4 sm:grid-cols-2">
                                    {competencies.map((c, i) => (
                                        <Reveal
                                            key={`${i}-${c}`}
                                            delay={(i % 2) * 100}
                                            className="h-full"
                                        >
                                            <div
                                                className={`flex h-full gap-3 p-5 ${CARD}`}
                                            >
                                                <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-teal-600 dark:text-teal-300" />
                                                <p className="leading-relaxed text-slate-700 dark:text-slate-200">
                                                    {c}
                                                </p>
                                            </div>
                                        </Reveal>
                                    ))}
                                </div>
                            </div>
                        )}

                        {/* Kurikulum */}
                        {curriculum.length > 0 && (
                            <div id="kurikulum" className="scroll-mt-24">
                                <SectionHeading
                                    title="Kurikulum"
                                    text="Pilih semester untuk melihat mata kuliahnya."
                                />
                                <Reveal delay={80}>
                                    <div
                                        role="tablist"
                                        aria-label="Pilih semester"
                                        onKeyDown={onTabKeyDown}
                                        className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-2"
                                    >
                                        {curriculum.map((s, i) => {
                                            const selected = i === safeIndex;
                                            return (
                                                <button
                                                    key={`${s.semester}-${i}`}
                                                    id={`tab-semester-${i}`}
                                                    type="button"
                                                    role="tab"
                                                    tabIndex={selected ? 0 : -1}
                                                    aria-selected={selected}
                                                    aria-controls={
                                                        selected
                                                            ? `panel-semester-${i}`
                                                            : undefined
                                                    }
                                                    onClick={() =>
                                                        setActiveSemester(i)
                                                    }
                                                    className={`shrink-0 rounded-xl px-4 py-2.5 text-sm font-semibold transition focus-visible:ring-4 focus-visible:ring-indigo-500/30 focus-visible:outline-none ${
                                                        selected
                                                            ? "bg-indigo-700 text-white shadow-md shadow-indigo-700/20 dark:bg-indigo-500"
                                                            : "border border-slate-200 bg-white text-slate-600 hover:border-indigo-300 hover:text-indigo-700 dark:border-white/10 dark:bg-white/[0.04] dark:text-slate-300 dark:hover:border-indigo-400 dark:hover:text-white"
                                                    }`}
                                                >
                                                    {semesterLabel(s.semester)}
                                                </button>
                                            );
                                        })}
                                    </div>

                                    {semester && (
                                        <div
                                            key={safeIndex}
                                            id={`panel-semester-${safeIndex}`}
                                            role="tabpanel"
                                            aria-labelledby={`tab-semester-${safeIndex}`}
                                            className="mt-4"
                                        >
                                            {courses.length > 0 ? (
                                                <ul className="grid gap-3 sm:grid-cols-2">
                                                    {courses.map(
                                                        (course, i) => (
                                                            <li
                                                                key={`${i}-${course}`}
                                                                className={`flex items-center gap-3 p-4 ${CARD}`}
                                                            >
                                                                <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-indigo-50 text-indigo-600 dark:bg-indigo-400/15 dark:text-indigo-200">
                                                                    <BookOpen className="h-4 w-4" />
                                                                </span>
                                                                <span className="min-w-0 font-medium break-words text-slate-700 dark:text-slate-200">
                                                                    {course}
                                                                </span>
                                                            </li>
                                                        ),
                                                    )}
                                                </ul>
                                            ) : (
                                                <p className="rounded-2xl border border-dashed border-slate-200 bg-slate-50 p-5 text-sm text-slate-500 dark:border-white/10 dark:bg-white/[0.03] dark:text-slate-400">
                                                    Daftar mata kuliah untuk
                                                    semester ini belum tersedia.
                                                </p>
                                            )}
                                        </div>
                                    )}
                                </Reveal>
                            </div>
                        )}

                        {/* Prospek karier */}
                        {careers.length > 0 && (
                            <div>
                                <SectionHeading
                                    title="Prospek karier"
                                    text="Jalur kerja yang biasa ditempuh lulusan."
                                />
                                <Reveal
                                    delay={80}
                                    className="flex flex-wrap gap-3"
                                >
                                    {careers.map((c, i) => (
                                        <span
                                            key={`${i}-${c}`}
                                            className="inline-flex items-center gap-2 rounded-xl border border-teal-200 bg-teal-50 px-4 py-2.5 text-sm font-medium text-teal-900 dark:border-teal-400/30 dark:bg-teal-400/10 dark:text-teal-100"
                                        >
                                            <Briefcase className="h-4 w-4 shrink-0 text-teal-600 dark:text-teal-300" />
                                            {c}
                                        </span>
                                    ))}
                                </Reveal>
                            </div>
                        )}

                        {/* Fasilitas */}
                        {facilities.length > 0 && (
                            <div>
                                <SectionHeading title="Fasilitas" />
                                <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                                    {facilities.map((f, i) => (
                                        <Reveal
                                            key={`${i}-${f}`}
                                            delay={(i % 3) * 100}
                                            className="h-full"
                                        >
                                            <div
                                                className={`h-full p-5 ${CARD}`}
                                            >
                                                <span className="grid h-11 w-11 place-items-center rounded-xl bg-gradient-to-br from-teal-400 to-sky-400 text-indigo-950">
                                                    <Building2 className="h-5 w-5" />
                                                </span>
                                                <p className="mt-4 leading-relaxed text-slate-700 dark:text-slate-200">
                                                    {f}
                                                </p>
                                            </div>
                                        </Reveal>
                                    ))}
                                </div>
                            </div>
                        )}
                    </div>

                    {/* ===== Kolom samping ===== */}
                    <aside className="min-w-0 space-y-6 self-start lg:sticky lg:top-24">
                        {program.head_name && (
                            <Reveal>
                                <div
                                    className={`rounded-3xl p-6 ${CARD.replace("rounded-2xl", "")}`}
                                >
                                    <h3 className="font-bold text-indigo-950 dark:text-white">
                                        Ketua program studi
                                    </h3>
                                    <div className="mt-4 flex items-center gap-4">
                                        {program.head_photo ? (
                                            <img
                                                src={program.head_photo}
                                                alt={program.head_name}
                                                className="h-16 w-16 shrink-0 rounded-full object-cover ring-4 ring-indigo-100 dark:ring-indigo-400/20"
                                            />
                                        ) : (
                                            <span className="grid h-16 w-16 shrink-0 place-items-center rounded-full bg-indigo-100 text-indigo-600 dark:bg-indigo-400/15 dark:text-indigo-200">
                                                <GraduationCap className="h-7 w-7" />
                                            </span>
                                        )}
                                        <div className="min-w-0">
                                            <p className="font-semibold break-words text-slate-800 dark:text-slate-100">
                                                {program.head_name}
                                            </p>
                                            {program.head_title && (
                                                <p className="text-sm text-slate-500 dark:text-slate-400">
                                                    {program.head_title}
                                                </p>
                                            )}
                                        </div>
                                    </div>
                                </div>
                            </Reveal>
                        )}

                        {hasRegistrationInfo && (
                            <Reveal delay={120}>
                                <div className="rounded-3xl bg-gradient-to-b from-indigo-950 to-indigo-900 p-6 text-indigo-100 dark:ring-1 dark:ring-white/10">
                                    <h3 className="text-lg font-bold text-white">
                                        Informasi pendaftaran
                                    </h3>

                                    {requirements.length > 0 && (
                                        <ul className="mt-4 space-y-3 text-sm">
                                            {requirements.map((r, i) => (
                                                <li
                                                    key={`${i}-${r}`}
                                                    className="flex gap-3"
                                                >
                                                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-teal-300" />
                                                    <span className="leading-relaxed">
                                                        {r}
                                                    </span>
                                                </li>
                                            ))}
                                        </ul>
                                    )}

                                    {(program.contact_email ||
                                        program.contact_phone) && (
                                        <div
                                            className={`space-y-2.5 text-sm ${
                                                requirements.length > 0
                                                    ? "mt-5 border-t border-white/10 pt-5"
                                                    : "mt-4"
                                            }`}
                                        >
                                            {program.contact_email && (
                                                <a
                                                    href={`mailto:${program.contact_email}`}
                                                    className="flex items-center gap-3 hover:text-white"
                                                >
                                                    <Mail className="h-4 w-4 shrink-0 text-teal-300" />
                                                    <span className="break-all">
                                                        {program.contact_email}
                                                    </span>
                                                </a>
                                            )}
                                            {program.contact_phone && (
                                                <a
                                                    href={`tel:${program.contact_phone.replace(/[^\d+]/g, "")}`}
                                                    className="flex items-center gap-3 hover:text-white"
                                                >
                                                    <Phone className="h-4 w-4 shrink-0 text-teal-300" />
                                                    {program.contact_phone}
                                                </a>
                                            )}
                                        </div>
                                    )}

                                    {program.contact_email && (
                                        <a
                                            href={`mailto:${program.contact_email}`}
                                            className="mt-6 flex items-center justify-center gap-2 rounded-xl bg-white px-4 py-3 text-sm font-semibold text-indigo-900 transition hover:bg-teal-300 hover:text-indigo-950"
                                        >
                                            Tanya program studi
                                            <ArrowRight className="h-4 w-4" />
                                        </a>
                                    )}
                                </div>
                            </Reveal>
                        )}
                    </aside>
                </div>
            </section>

            {/* ============ PROGRAM STUDI LAIN ============ */}
            {related.length > 0 && (
                <section className="relative overflow-hidden bg-white py-16 lg:py-24 dark:bg-slate-900/60">
                    <Blob className="top-0 -right-24 h-80 w-80 bg-gradient-to-br from-sky-200/60 to-indigo-200/40 dark:opacity-20" />
                    <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
                        <div className="flex flex-wrap items-end justify-between gap-4">
                            <SectionHeading
                                title="Program studi lainnya"
                                text="Bandingkan dengan jalur belajar lain di fakultas ini."
                            />
                            <Reveal delay={120} className="mb-6">
                                <a
                                    href="/#prodi"
                                    className="inline-flex items-center gap-2 text-sm font-semibold text-indigo-700 hover:text-indigo-900 dark:text-indigo-300 dark:hover:text-white"
                                >
                                    Semua program studi
                                    <ArrowRight className="h-4 w-4" />
                                </a>
                            </Reveal>
                        </div>

                        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                            {related.map((p, i) => {
                                const href = `/prodi/${encodeURIComponent(p.slug)}`;

                                return (
                                    <Reveal
                                        key={p.id}
                                        delay={(i % 3) * 110}
                                        className="h-full"
                                    >
                                        <article className="group flex h-full flex-col rounded-3xl border border-slate-200 bg-slate-50/60 p-6 transition hover:-translate-y-1 hover:border-indigo-200 hover:bg-white hover:shadow-xl hover:shadow-indigo-900/5 dark:border-white/10 dark:bg-white/[0.04] dark:hover:border-indigo-400/40 dark:hover:bg-white/[0.07] dark:hover:shadow-none">
                                            <div className="flex flex-wrap items-center justify-between gap-2">
                                                <span className="rounded-lg bg-indigo-100 px-2.5 py-1 text-sm font-semibold text-indigo-700 dark:bg-indigo-400/15 dark:text-indigo-200">
                                                    {p.degree}
                                                </span>
                                                <span className="rounded-lg bg-amber-100 px-2.5 py-1 text-sm font-medium text-amber-800 dark:bg-amber-400/15 dark:text-amber-200">
                                                    Akreditasi {p.accreditation}
                                                </span>
                                            </div>

                                            <h3 className="mt-4 text-lg font-bold text-indigo-950 dark:text-white">
                                                <Link
                                                    href={href}
                                                    className="transition hover:text-indigo-700 dark:hover:text-indigo-300"
                                                >
                                                    {p.name}
                                                </Link>
                                            </h3>

                                            <p className="mt-2 line-clamp-3 min-w-0 flex-1 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                                                {stripTags(p.description ?? "")}
                                            </p>

                                            <Link
                                                href={href}
                                                className="mt-5 inline-flex items-center gap-1 text-sm font-semibold text-indigo-700 transition hover:text-indigo-900 dark:text-indigo-300 dark:hover:text-white"
                                            >
                                                Lihat detail
                                                <ArrowRight className="h-4 w-4 transition group-hover:translate-x-1" />
                                            </Link>
                                        </article>
                                    </Reveal>
                                );
                            })}
                        </div>
                    </div>
                </section>
            )}
        </PublicLayout>
    );
}
