import { Head, Link, router } from "@inertiajs/react";
import {
    ArrowRight,
    BookOpen,
    Building2,
    Calendar,
    ChevronRight,
    FlaskConical,
    GraduationCap,
    Handshake,
    Mail,
    MapPin,
    Microscope,
    Newspaper,
    Phone,
    Quote,
    Users,
    type LucideIcon,
} from "lucide-react";
import { useEffect, useState } from "react";
import RichText from "@/components/rich-text";
import Blob from "@/components/blob";
import Pagination from "@/components/pagination";
import Reveal from "@/components/reveal";
import PublicLayout from "@/layouts/public-layout";

/* ------------------------------------------------------------------ */
/*  TYPES — sesuaikan dengan kolom tabel                                */
/* ------------------------------------------------------------------ */

type Faculty = {
    name: string;
    university: string;
    tagline: string;
    description: string;
    hero_image: string | null;
    vision: string;
    missions: string[];
    address: string;
    email: string;
    phone: string;
};

type Stat = {
    id: number;
    label: string;
    value: number;
    suffix?: string | null;
    image?: string | null;
};

type Program = {
    id: number;
    slug: string;
    name: string;
    degree: string;
    accreditation: string;
    description: string;
    student_count: number;
};

type Service = {
    id: number;
    title: string;
    description: string;
    icon: string;
    url?: string | null;
};

type News = {
    id: number;
    slug: string;
    title: string;
    excerpt: string;
    category: string;
    image: string | null;
    published_at: string | null;
};

type Testimonial = {
    id: number;
    name: string;
    batch: string;
    job: string;
    company: string;
    quote: string;
    photo: string | null;
};

type HeroPhoto = {
    posisi: number;
    url: string;
    alt: string | null;
};

/** Bentuk data dari `->paginate()` Laravel (hanya field yang dipakai). */
type Paginated<T> = {
    data: T[];
    current_page: number;
    last_page: number;
    total: number;
    from: number | null;
    to: number | null;
};

type Props = {
    faculty?: Faculty | null;
    heroPhotos?: HeroPhoto[] | null;
    stats?: Stat[] | null;
    programs?: Paginated<Program> | Program[] | null;
    services?: Paginated<Service> | Service[] | null;
    news?: News[] | null;
    testimonials?: Testimonial[] | null;
};

/**
 * false = data HANYA dari database. Kalau kosong / belum di-seed, tampil
 * pesan "admin belum memposting konten".
 * true  = pakai data contoh di bawah (hanya untuk mencoba tampilan).
 */
const USE_SAMPLE_DATA = false;

/* ------------------------------------------------------------------ */
/*  DATA CONTOH — dipakai selama controller belum mengirim props        */
/* ------------------------------------------------------------------ */

const img = (id: string, w = 1200) =>
    `https://images.unsplash.com/${id}?auto=format&fit=crop&w=${w}&q=80`;

const DEFAULT_FACULTY: Faculty = {
    name: "Fakultas Teknik",
    university: "Universitas Al-Khairiyah",
    tagline:
        "Belajar teknik lewat praktik, siap bekerja di industri dan proses produksi.",
    description:
        "Fakultas Teknik Universitas Al-Khairiyah menyelenggarakan program studi Teknik Industri dan Teknik Kimia dengan praktikum laboratorium, kunjungan industri, dan proyek bersama mitra.",
    hero_image: img("photo-1523240795612-9a054b0db644"),
    vision: "Menjadi fakultas teknik yang unggul dalam pendidikan, riset terapan, dan kerja sama dengan industri, berlandaskan nilai-nilai keislaman.",
    missions: [
        "Menyelenggarakan pembelajaran berbasis proyek dan praktik laboratorium yang relevan dengan kebutuhan industri.",
        "Mengembangkan riset terapan di bidang sistem produksi dan proses kimia yang bermanfaat bagi masyarakat dan dunia usaha.",
        "Memperluas kerja sama dengan industri, pemerintah, dan perguruan tinggi lain.",
        "Membangun budaya akademik yang jujur, berakhlak, dan mendorong mahasiswa berwirausaha.",
    ],
    // TODO: ganti dengan alamat resmi kampus
    address: "Cilegon, Banten",
    email: "teknik@alkhairiyah.ac.id",
    phone: "(0254) 123 456",
};

const DEFAULT_HERO_PHOTOS: HeroPhoto[] = [
    {
        posisi: 1,
        url: img("photo-1523240795612-9a054b0db644", 1200),
        alt: "Mahasiswa berdiskusi di kampus",
    },
    {
        posisi: 2,
        url: img("photo-1532094349884-543bc11b234d", 700),
        alt: "Praktikum di laboratorium",
    },
    {
        posisi: 3,
        url: img("photo-1522202176988-66273c2fd55f", 700),
        alt: "Mahasiswa belajar kelompok",
    },
    {
        posisi: 4,
        url: img("photo-1581091226825-a6a2a5aee158", 900),
        alt: "Mahasiswa memakai peralatan laboratorium",
    },
];

const DEFAULT_STATS: Stat[] = [
    {
        id: 1,
        label: "Mitra industri yang bekerja sama",
        value: 120,
        suffix: "+",
        image: null,
    },
    { id: 2, label: "Mahasiswa aktif", value: 3450, suffix: "", image: null },
    { id: 3, label: "Laboratorium", value: 18, suffix: "", image: null },
    { id: 4, label: "Dosen", value: 85, suffix: "", image: null },
];

const DEFAULT_PROGRAMS: Program[] = [
    {
        id: 1,
        slug: "teknik-industri",
        name: "Teknik Industri",
        degree: "S1",
        accreditation: "Baik Sekali",
        description:
            "Perancangan sistem produksi, logistik, ergonomi, dan manajemen mutu untuk pabrik dan perusahaan jasa.",
        student_count: 320,
    },
    {
        id: 2,
        slug: "teknik-kimia",
        name: "Teknik Kimia",
        degree: "S1",
        accreditation: "Baik Sekali",
        description:
            "Proses pengolahan bahan kimia, energi, dan lingkungan dengan praktikum di laboratorium dan kunjungan ke industri.",
        student_count: 280,
    },
];

const DEFAULT_SERVICES: Service[] = [
    {
        id: 1,
        title: "Perpustakaan digital",
        description: "Akses jurnal, e-book, dan skripsi dari mana saja.",
        icon: "book",
        url: "/layanan/perpustakaan",
    },
    {
        id: 2,
        title: "Peminjaman laboratorium",
        description: "Ajukan jadwal dan alat praktikum secara daring.",
        icon: "flask",
        url: "/layanan/laboratorium",
    },
    {
        id: 3,
        title: "Magang dan karier",
        description: "Lowongan magang, bursa kerja, dan konsultasi karier.",
        icon: "handshake",
        url: "/layanan/karier",
    },
    {
        id: 4,
        title: "Layanan akademik",
        description: "KRS, transkrip, surat keterangan, dan cuti akademik.",
        icon: "graduation",
        url: "/layanan/akademik",
    },
    {
        id: 5,
        title: "Riset dan pengabdian",
        description: "Pendaftaran hibah, etika penelitian, dan publikasi.",
        icon: "microscope",
        url: "/layanan/riset",
    },
    {
        id: 6,
        title: "Kemahasiswaan",
        description: "Beasiswa, organisasi, dan konseling mahasiswa.",
        icon: "users",
        url: "/layanan/kemahasiswaan",
    },
];

const DEFAULT_NEWS: News[] = [
    {
        id: 1,
        slug: "kunjungan-industri-teknik-kimia",
        title: "Mahasiswa Teknik Kimia mengikuti kunjungan industri ke pabrik petrokimia",
        excerpt:
            "Mahasiswa melihat langsung proses produksi dan berdiskusi dengan para insinyur di lokasi.",
        category: "Kegiatan",
        image: img("photo-1581093458791-9f3c3900df4b"),
        published_at: "2026-11-10",
    },
    {
        id: 2,
        slug: "kerja-sama-industri-baru",
        title: "Fakultas Teknik menjalin kerja sama magang dengan mitra industri",
        excerpt:
            "Kerja sama mencakup magang, kelas tamu, dan proyek tugas akhir bersama.",
        category: "Kerja sama",
        image: img("photo-1521737604893-d14cc237f11d"),
        published_at: "2026-11-04",
    },
    {
        id: 3,
        slug: "praktikum-laboratorium",
        title: "Praktikum Teknik Industri kini memakai simulasi lini produksi",
        excerpt:
            "Mahasiswa merancang dan menguji tata letak pabrik sebelum menerapkannya di proyek akhir.",
        category: "Akademik",
        image: img("photo-1581092918056-0c4c3acd3789"),
        published_at: "2026-10-28",
    },
];

const DEFAULT_TESTIMONIALS: Testimonial[] = [
    {
        id: 1,
        name: "Rina Maharani",
        batch: "Alumni Teknik Industri",
        job: "Staf Perencanaan Produksi",
        company: "Perusahaan Manufaktur",
        quote: "Proyek tata letak pabrik di kampus sangat membantu saya saat mulai bekerja di bagian perencanaan produksi.",
        photo: img("photo-1494790108377-be9c29b29330", 300),
    },
    {
        id: 2,
        name: "Dimas Prakoso",
        batch: "Alumni Teknik Kimia",
        job: "Analis Laboratorium",
        company: "Perusahaan Kimia",
        quote: "Praktikum di laboratorium membuat saya terbiasa dengan prosedur dan alat yang dipakai di industri.",
        photo: img("photo-1500648767791-00dcc994a43e", 300),
    },
    {
        id: 3,
        name: "Sari Wulandari",
        batch: "Alumni Teknik Industri",
        job: "Pendiri",
        company: "Usaha Rintisan Logistik",
        quote: "Dosen pembimbing membantu saya mengembangkan tugas akhir menjadi usaha yang kini berjalan.",
        photo: img("photo-1438761681033-6461ffad8d80", 300),
    },
];

const ICONS: Record<string, LucideIcon> = {
    book: BookOpen,
    flask: FlaskConical,
    handshake: Handshake,
    graduation: GraduationCap,
    microscope: Microscope,
    users: Users,
    building: Building2,
};

/* Lokasi kampus untuk peta (tanpa API key). Ubah query bila pin kurang tepat. */
const MAP_QUERY = "Universitas Al-Khairiyah, Cilegon, Banten";
const MAP_EMBED = `https://www.google.com/maps?q=${encodeURIComponent(MAP_QUERY)}&output=embed`;
const MAP_LINK = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(MAP_QUERY)}`;

/** Susunan galeri mengikuti `posisi`: 1 besar kiri, 2 kanan atas, 3 kanan tengah, 4 lebar bawah. */
const GALLERY_LAYOUT: Record<number, string> = {
    1: "col-span-2 aspect-[4/3] sm:row-span-2 sm:aspect-auto",
    2: "aspect-square sm:aspect-[4/3]",
    3: "aspect-square sm:aspect-[4/3]",
    4: "col-span-2 aspect-[16/9] sm:col-span-3 sm:aspect-[21/9]",
};

/* ------------------------------------------------------------------ */
/*  HELPERS                                                             */
/* ------------------------------------------------------------------ */

const formatDate = (d: string) =>
    new Date(d).toLocaleDateString("id-ID", {
        day: "numeric",
        month: "long",
        year: "numeric",
    });
const formatNumber = (n: number) => n.toLocaleString("id-ID");

/** Jeda bergilir per kolom, supaya baris bawah tidak menunggu terlalu lama. */
const stagger = (i: number, cols = 3) => (i % cols) * 110;

/** Sembunyikan gambar yang gagal dimuat agar tidak muncul ikon rusak. */
const hideBroken = (e: React.SyntheticEvent<HTMLImageElement>) => {
    e.currentTarget.style.visibility = "hidden";
};

/** hero_image di tabel faculties hanya berisi path (mis. "faculties/abc.jpg"). */
const storageUrl = (path: string) =>
    /^(https?:)?\/\//.test(path) || path.startsWith("/")
        ? path
        : `/storage/${path}`;

/** Menerima array biasa (data contoh) maupun hasil paginate Laravel. */
function toPage<T>(value: Paginated<T> | T[]): Paginated<T> {
    if (Array.isArray(value)) {
        return {
            data: value,
            current_page: 1,
            last_page: 1,
            total: value.length,
            from: value.length ? 1 : null,
            to: value.length || null,
        };
    }
    return value;
}

/** Pindah halaman tanpa reload penuh dan tanpa loncat ke atas; halaman milik section lain dipertahankan. */
function goToPage(
    param: "prodi_page" | "layanan_page",
    prop: "programs" | "services",
    page: number,
) {
    const query = Object.fromEntries(
        new URLSearchParams(window.location.search),
    );
    if (page <= 1) delete query[param];
    else query[param] = String(page);

    router.get("/", query, {
        only: [prop],
        preserveScroll: true,
        preserveState: true,
        replace: true,
    });
}

/* ------------------------------------------------------------------ */
/*  KOMPONEN KECIL                                                      */
/* ------------------------------------------------------------------ */

function AnimatedNumber({
    value,
    duration = 1800,
}: {
    value: number;
    duration?: number;
}) {
    const [count, setCount] = useState(0);
    const [started, setStarted] = useState(false);

    useEffect(() => {
        const element = document.getElementById(`stat-${value}`);

        if (!element) return;

        const observer = new IntersectionObserver(
            ([entry]) => {
                if (entry.isIntersecting && !started) {
                    setStarted(true);
                    observer.disconnect();
                }
            },
            { threshold: 0.3 },
        );

        observer.observe(element);

        return () => observer.disconnect();
    }, [value, started]);

    useEffect(() => {
        if (!started) return;

        let startTime: number | null = null;
        let animationFrame: number;

        const animate = (currentTime: number) => {
            if (startTime === null) {
                startTime = currentTime;
            }

            const progress = Math.min((currentTime - startTime) / duration, 1);

            // Ease-out agar awal cepat lalu melambat
            const easedProgress = 1 - Math.pow(1 - progress, 3);

            setCount(Math.floor(easedProgress * value));

            if (progress < 1) {
                animationFrame = requestAnimationFrame(animate);
            } else {
                setCount(value);
            }
        };

        animationFrame = requestAnimationFrame(animate);

        return () => cancelAnimationFrame(animationFrame);
    }, [started, value, duration]);

    return <span id={`stat-${value}`}>{formatNumber(count)}</span>;
}

function SectionHeading({
    title,
    text,
    center = false,
}: {
    title: string;
    text?: string;
    center?: boolean;
}) {
    return (
        <Reveal
            className={center ? "mx-auto max-w-2xl text-center" : "max-w-2xl"}
        >
            <h2 className="text-2xl font-bold tracking-tight text-indigo-950 sm:text-3xl lg:text-4xl">
                {title}
            </h2>
            {text && (
                <p className="mt-3 text-sm leading-relaxed text-slate-600 sm:text-base">
                    {text}
                </p>
            )}
        </Reveal>
    );
}

/** Tombol layanan: tidak tampil bila url kosong atau "#". */
function ServiceLink({ url }: { url?: string | null }) {
    if (!url || url === "#") {
        return (
            <span className="mt-6 inline-flex w-fit rounded-xl bg-white/10 px-4 py-2.5 text-sm font-semibold text-indigo-300">
                Segera hadir
            </span>
        );
    }

    const cls =
        "mt-6 inline-flex w-fit items-center gap-2 rounded-xl bg-white px-4 py-2.5 text-sm font-semibold text-indigo-900 transition hover:bg-teal-300 hover:text-indigo-950";

    const content = (
        <>
            Pergi sekarang
            <ArrowRight className="h-4 w-4 transition group-hover:translate-x-1" />
        </>
    );

    // link ke situs lain: <a> biasa, buka di tab baru
    if (/^https?:\/\//i.test(url)) {
        return (
            <a
                href={url}
                target="_blank"
                rel="noopener noreferrer"
                className={cls}
            >
                {content}
            </a>
        );
    }

    // anchor di halaman yang sama, mis. "#kontak"
    if (url.startsWith("#")) {
        return (
            <a href={url} className={cls}>
                {content}
            </a>
        );
    }

    // path internal, mis. "/layanan/akademik": navigasi Inertia
    return (
        <Link href={url} className={cls}>
            {content}
        </Link>
    );
}

/** Foto alumni; tanpa foto (atau gagal dimuat) tampil inisial nama. */
function Avatar({
    src,
    name,
    alt,
    className,
}: {
    src?: string | null;
    name: string;
    alt?: string;
    className: string;
}) {
    const [failed, setFailed] = useState(false);

    if (src && !failed) {
        return (
            <img
                src={src}
                alt={alt ?? name}
                onError={() => setFailed(true)}
                className={`${className} object-cover`}
            />
        );
    }

    const initials = name
        .split(/\s+/)
        .filter(Boolean)
        .slice(0, 2)
        .map((w) => w[0].toUpperCase())
        .join("");

    return (
        <span
            className={`${className} grid place-items-center text-base font-bold text-indigo-700`}
        >
            {initials}
        </span>
    );
}

/** Gambar berita; bila kosong atau gagal dimuat, tampil placeholder. */
function NewsImage({
    src,
    alt,
    className,
}: {
    src?: string | null;
    alt: string;
    className: string;
}) {
    const [failed, setFailed] = useState(false);

    if (src && !failed) {
        return (
            <img
                src={src}
                alt={alt}
                onError={() => setFailed(true)}
                className={className}
            />
        );
    }

    return (
        <span
            role="img"
            aria-label={alt}
            className="absolute inset-0 grid place-items-center bg-gradient-to-br from-indigo-100 to-teal-100 text-indigo-400"
        >
            <Newspaper className="h-10 w-10" strokeWidth={1.5} />
        </span>
    );
}

/** Tampil bila admin belum memposting konten apa pun. */
function EmptyContent({
    name,
    university,
}: {
    name?: string;
    university?: string;
}) {
    return (
        <main className="relative grid min-h-screen place-items-center overflow-hidden bg-gradient-to-b from-white to-indigo-50 px-6">
            <Blob className="-top-24 -left-32 h-[28rem] w-[28rem] bg-gradient-to-br from-indigo-400/40 to-sky-300/30" />
            <Blob className="-right-32 bottom-0 h-[28rem] w-[28rem] bg-gradient-to-br from-teal-300/40 to-emerald-200/30" />

            <div className="relative mx-auto max-w-xl text-center">
                <div className="flex items-center justify-center gap-4 sm:gap-6">
                    <img
                        src="https://cdn.simpleicons.org/react/61DAFB"
                        alt="React"
                        onError={hideBroken}
                        className="h-12 w-12 animate-[spin_12s_linear_infinite] motion-reduce:animate-none sm:h-16 sm:w-16"
                    />
                    <span className="text-2xl font-light text-slate-400 sm:text-3xl">
                        +
                    </span>
                    <img
                        src="https://cdn.simpleicons.org/laravel/FF2D20"
                        alt="Laravel"
                        onError={hideBroken}
                        className="h-12 w-12 animate-pulse motion-reduce:animate-none sm:h-16 sm:w-16"
                    />
                </div>

                {university && (
                    <p className="mt-8 inline-flex items-center gap-2 rounded-full border border-indigo-200 bg-white/70 px-3 py-1 text-sm font-medium text-indigo-800 backdrop-blur">
                        <span className="h-2 w-2 rounded-full bg-amber-500" />
                        {university}
                    </p>
                )}

                <h1 className="mt-5 text-2xl font-extrabold tracking-tight text-indigo-950 sm:text-4xl">
                    Konten belum tersedia
                </h1>

                <p className="mt-4 text-base leading-relaxed text-slate-600">
                    Admin belum memposting konten di website
                    {name ? ` ${name}` : ""} ini. Silakan kembali lagi nanti.
                </p>
            </div>
        </main>
    );
}

/** Galeri kegiatan dari tabel hero_photos. */
function ActivityGallery({ photos }: { photos: HeroPhoto[] }) {
    if (photos.length === 0) return null;

    const sorted = [...photos].sort((a, b) => a.posisi - b.posisi);
    // Bento hanya dipakai bila posisi 1-4 lengkap, supaya tidak ada kotak bolong
    const bento =
        sorted.length === 4 && sorted.every((p, i) => p.posisi === i + 1);

    return (
        <section id="kegiatan" className="bg-white py-16 sm:py-20 lg:py-28">
            <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
                <SectionHeading
                    title="Kegiatan mahasiswa"
                    text="Suasana praktikum, diskusi, dan kegiatan di fakultas."
                />

                <div
                    className={`mt-10 grid gap-3 sm:mt-12 sm:gap-4 ${
                        bento
                            ? "grid-cols-2 sm:grid-cols-3"
                            : sorted.length === 1
                              ? "grid-cols-1"
                              : sorted.length === 3
                                ? "sm:grid-cols-3"
                                : sorted.length === 2 || sorted.length === 4
                                  ? "sm:grid-cols-2"
                                  : "sm:grid-cols-2 lg:grid-cols-3"
                    }`}
                >
                    {sorted.map((p, i) => (
                        <Reveal
                            key={p.posisi}
                            delay={stagger(i)}
                            className={
                                bento
                                    ? GALLERY_LAYOUT[p.posisi]
                                    : sorted.length === 1
                                      ? "aspect-[4/3] sm:aspect-[21/9]"
                                      : "aspect-[4/3]"
                            }
                        >
                            <figure className="group relative h-full w-full overflow-hidden rounded-2xl bg-indigo-100 sm:rounded-3xl">
                                <img
                                    src={p.url}
                                    alt={p.alt ?? "Kegiatan fakultas"}
                                    loading="lazy"
                                    decoding="async"
                                    onError={hideBroken}
                                    className="absolute inset-0 h-full w-full object-cover transition duration-700 group-hover:scale-105"
                                />
                                {p.alt && (
                                    <figcaption
                                        aria-hidden
                                        className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-indigo-950/80 to-transparent p-3 pt-10 text-xs font-medium text-white sm:p-5 sm:pt-12 sm:text-sm"
                                    >
                                        {p.alt}
                                    </figcaption>
                                )}
                            </figure>
                        </Reveal>
                    ))}
                </div>
            </div>
        </section>
    );
}

/* ------------------------------------------------------------------ */
/*  HALAMAN                                                             */
/* ------------------------------------------------------------------ */

export default function Welcome(props: Props) {
    const [activeTestimonial, setActiveTestimonial] = useState(0);

    // null / tidak dikirim controller => kosong (atau data contoh bila USE_SAMPLE_DATA = true)
    const faculty = props.faculty ?? (USE_SAMPLE_DATA ? DEFAULT_FACULTY : null);
    const heroPhotos =
        props.heroPhotos ?? (USE_SAMPLE_DATA ? DEFAULT_HERO_PHOTOS : []);
    const stats = props.stats ?? (USE_SAMPLE_DATA ? DEFAULT_STATS : []);
    const programs = toPage(
        props.programs ?? (USE_SAMPLE_DATA ? DEFAULT_PROGRAMS : []),
    );
    const services = toPage(
        props.services ?? (USE_SAMPLE_DATA ? DEFAULT_SERVICES : []),
    );
    const news = props.news ?? (USE_SAMPLE_DATA ? DEFAULT_NEWS : []);
    const testimonials =
        props.testimonials ?? (USE_SAMPLE_DATA ? DEFAULT_TESTIMONIALS : []);

    const current = testimonials[activeTestimonial];
    const [featuredNews, ...otherNews] = news;

    // Data fakultas belum ada, atau semua section kosong: tampilkan pesan
    // "admin belum memposting konten". Early return ini aman karena hook
    // (useState) sudah dipanggil di atas.
    const isEmpty =
        !faculty ||
        (heroPhotos.length === 0 &&
            stats.length === 0 &&
            programs.data.length === 0 &&
            services.data.length === 0 &&
            news.length === 0 &&
            testimonials.length === 0);

    if (!faculty || isEmpty) {
        return (
            <>
                <Head title={faculty?.name ?? "Beranda"} />
                <EmptyContent
                    name={faculty?.name}
                    university={faculty?.university}
                />
            </>
        );
    }

    return (
        <PublicLayout faculty={faculty}>
            <Head title={faculty.name} />

            {/* ============ HERO ============ */}
            <section id="beranda" className="relative overflow-hidden">
                <Blob className="-top-24 -left-32 h-[28rem] w-[28rem] bg-gradient-to-br from-indigo-400/50 to-sky-300/40" />
                <Blob className="top-10 right-[-8rem] h-[30rem] w-[30rem] bg-gradient-to-br from-teal-300/50 to-emerald-200/40" />
                <Blob className="bottom-[-6rem] left-1/3 h-72 w-72 bg-gradient-to-br from-amber-200/60 to-orange-200/30" />

                <div
                    className={`relative mx-auto grid max-w-7xl items-center gap-10 px-4 pt-28 pb-20 sm:gap-12 sm:px-6 sm:pt-32 lg:gap-12 lg:px-8 lg:pt-40 lg:pb-32 ${
                        faculty.hero_image ? "lg:grid-cols-2" : ""
                    }`}
                >
                    <div className="min-w-0">
                        <Reveal>
                            <p className="inline-flex max-w-full items-center gap-2 rounded-full border border-indigo-200 bg-white/70 px-3 py-1 text-xs font-medium text-indigo-800 backdrop-blur sm:text-sm">
                                <span className="h-2 w-2 shrink-0 rounded-full bg-teal-500" />
                                <span className="truncate">
                                    {faculty.university}
                                </span>
                            </p>
                        </Reveal>

                        <Reveal delay={120}>
                            <h1 className="mt-5 text-3xl leading-[1.15] font-extrabold tracking-tight text-indigo-950 sm:mt-6 sm:text-4xl lg:text-5xl">
                                {faculty.tagline}
                            </h1>
                        </Reveal>

                        <Reveal delay={240}>
                            <div
                                className="prose prose-base sm:prose-lg prose-headings:text-indigo-950 prose-strong:text-indigo-950 prose-a:text-indigo-700 prose-ul:my-3 prose-ol:my-3 prose-li:my-0 prose-p:my-2 max-w-xl text-slate-600"
                                dangerouslySetInnerHTML={{
                                    __html: faculty.description,
                                }}
                            />
                        </Reveal>

                        <Reveal
                            delay={360}
                            className="mt-8 flex flex-col gap-3 sm:flex-row sm:flex-wrap"
                        >
                            <a
                                href="#prodi"
                                className="inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-700 px-6 py-3 text-sm font-semibold text-white shadow-lg shadow-indigo-700/25 transition hover:bg-indigo-800"
                            >
                                Lihat program studi
                                <ArrowRight className="h-4 w-4" />
                            </a>
                            <a
                                href="#visi-misi"
                                className="inline-flex items-center justify-center rounded-xl border border-slate-300 bg-white/80 px-6 py-3 text-sm font-semibold text-slate-700 backdrop-blur transition hover:border-indigo-300 hover:text-indigo-700"
                            >
                                Kenali fakultas
                            </a>
                        </Reveal>
                    </div>

                    {/* Gambar hero: hanya dari tabel faculties */}
                    {faculty.hero_image && (
                        <Reveal
                            delay={200}
                            className="relative mx-auto w-full max-w-md sm:max-w-xl lg:max-w-none"
                        >
                            <img
                                src={storageUrl(faculty.hero_image)}
                                alt={faculty.name}
                                onError={hideBroken}
                                className="h-auto w-full rounded-2xl sm:rounded-3xl"
                            />
                        </Reveal>
                    )}
                </div>
            </section>

            {/* ============ STATISTIK ============ */}
            <section
                aria-label="Angka fakultas"
                className="relative z-10 -mt-10 pb-16 sm:-mt-12 sm:pb-20 lg:-mt-16"
            >
                <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
                    <Reveal>
                        <div className="rounded-3xl border border-slate-200 bg-white/90 p-4 shadow-xl shadow-indigo-900/10 backdrop-blur sm:p-6 lg:p-8">
                            {/* header */}
                            <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
                                <div className="min-w-0">
                                    <h2 className="text-lg font-bold tracking-tight text-indigo-950 sm:text-xl">
                                        Fakultas dalam angka
                                    </h2>
                                    <p className="mt-0.5 text-xs text-slate-500 sm:text-sm">
                                        Gambaran singkat kondisi fakultas saat
                                        ini.
                                    </p>
                                </div>
                                <span className="inline-flex items-center gap-2 text-[11px] font-bold tracking-[0.18em] text-teal-700 uppercase">
                                    <span className="relative flex h-2 w-2">
                                        <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-teal-400 opacity-60 motion-reduce:animate-none" />
                                        <span className="relative inline-flex h-2 w-2 rounded-full bg-teal-500" />
                                    </span>
                                    Data terkini
                                </span>
                            </div>

                            {/* sel statistik */}
                            <div className="mt-5 grid grid-cols-2 gap-3 sm:mt-6 sm:gap-4 lg:grid-cols-4">
                                {stats.map((s, i) => (
                                    <Reveal
                                        key={s.id}
                                        delay={i * 110}
                                        className="h-full [&:last-child:nth-child(odd)]:col-span-2 lg:[&:last-child:nth-child(odd)]:col-span-1"
                                    >
                                        <article className="group relative flex h-full flex-col justify-between gap-5 overflow-hidden rounded-2xl border border-slate-200 bg-white p-4 transition duration-300 hover:-translate-y-0.5 hover:border-indigo-200 hover:shadow-lg hover:shadow-indigo-900/5 sm:gap-6 sm:p-5">
                                            {/* garis aksen */}
                                            <span className="absolute inset-x-0 top-0 h-0.5 origin-left scale-x-0 bg-gradient-to-r from-indigo-600 to-teal-400 transition-transform duration-500 group-hover:scale-x-100 motion-reduce:transition-none" />

                                            <div className="flex items-start justify-between gap-3">
                                                <p className="min-w-0 text-[11px] leading-snug font-semibold tracking-[0.14em] break-words text-slate-500 uppercase sm:text-xs">
                                                    {s.label}
                                                </p>

                                                {s.image ? (
                                                    <img
                                                        src={s.image}
                                                        alt=""
                                                        onError={hideBroken}
                                                        className="h-8 w-8 shrink-0 rounded-lg bg-indigo-50 object-cover sm:h-9 sm:w-9"
                                                    />
                                                ) : (
                                                    <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-indigo-50 text-indigo-600 transition group-hover:bg-indigo-600 group-hover:text-white sm:h-9 sm:w-9">
                                                        <Building2 className="h-4 w-4 sm:h-[18px] sm:w-[18px]" />
                                                    </span>
                                                )}
                                            </div>

                                            <p className="text-2xl leading-none font-extrabold tracking-tight text-indigo-950 tabular-nums min-[400px]:text-3xl sm:text-4xl">
                                                <AnimatedNumber
                                                    value={s.value}
                                                />
                                                {s.suffix}
                                            </p>
                                        </article>
                                    </Reveal>
                                ))}
                            </div>
                        </div>
                    </Reveal>
                </div>
            </section>

            {/* ============ VISI & MISI ============ */}
            <section
                id="visi-misi"
                className="relative overflow-hidden bg-white py-16 sm:py-20 lg:py-28"
            >
                <Blob className="top-0 -right-24 h-80 w-80 bg-gradient-to-br from-sky-200/60 to-indigo-200/40" />
                <div className="relative mx-auto grid max-w-7xl gap-10 px-4 sm:px-6 lg:grid-cols-5 lg:gap-14 lg:px-8">
                    <div className="lg:col-span-2">
                        <SectionHeading
                            title="Visi dan misi"
                            text="Arah yang kami tuju dan cara kami mencapainya."
                        />
                        <Reveal delay={120} className="mt-8">
                            <div className="rounded-3xl bg-gradient-to-br from-indigo-700 via-indigo-600 to-teal-500 p-6 text-white shadow-xl shadow-indigo-600/20 sm:p-8">
                                <h3 className="text-lg font-bold text-indigo-100">
                                    Visi
                                </h3>
                                <p className="mt-3 text-lg leading-relaxed font-medium sm:text-xl">
                                    {faculty.vision}
                                </p>
                            </div>
                        </Reveal>
                    </div>

                    <div className="lg:col-span-3">
                        <Reveal>
                            <h3 className="mb-5 text-xl font-bold text-indigo-950">
                                Misi
                            </h3>
                        </Reveal>
                        <ul className="space-y-3">
                            {(faculty.missions ?? []).map((m, i) => (
                                <Reveal as="li" key={i} delay={i * 110}>
                                    <div className="flex gap-3 rounded-2xl border border-slate-200 bg-slate-50/70 p-4 sm:gap-4 sm:p-5">
                                        <span className="mt-0.5 grid h-7 w-7 shrink-0 place-items-center rounded-full bg-teal-100 text-teal-700">
                                            <ChevronRight className="h-4 w-4" />
                                        </span>
                                        <p className="min-w-0 leading-relaxed break-words text-slate-700">
                                            {m}
                                        </p>
                                    </div>
                                </Reveal>
                            ))}
                        </ul>
                    </div>
                </div>
            </section>

            {/* ============ PROGRAM STUDI ============ */}
            <section
                id="prodi"
                className="relative overflow-hidden py-16 sm:py-20 lg:py-28"
            >
                <Blob className="top-20 -left-24 h-96 w-96 bg-gradient-to-br from-teal-200/50 to-sky-200/40" />
                <Blob className="right-0 bottom-0 h-80 w-80 bg-gradient-to-br from-amber-200/50 to-rose-100/40" />
                <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
                    <SectionHeading
                        title="Program studi"
                        text="Pilih jalur belajar yang sesuai dengan minat dan rencana kariermu."
                    />

                    <div
                        className={`mt-10 grid gap-5 sm:mt-12 sm:grid-cols-2 sm:gap-6 ${
                            programs.data.length > 2 ? "lg:grid-cols-3" : ""
                        }`}
                    >
                        {programs.data.map((p, i) => (
                            <Reveal
                                key={p.id}
                                delay={stagger(i)}
                                className="h-full"
                            >
                                <Link
                                    href={`/prodi/${p.slug}`}
                                    className="group flex h-full flex-col rounded-3xl border border-white bg-white/80 p-5 shadow-sm backdrop-blur transition hover:-translate-y-1 hover:border-indigo-200 hover:shadow-xl hover:shadow-indigo-900/5 sm:p-7"
                                >
                                    <div className="flex flex-wrap items-center justify-between gap-2">
                                        <span className="rounded-lg bg-indigo-100 px-2.5 py-1 text-sm font-semibold text-indigo-700">
                                            {p.degree}
                                        </span>
                                        <span className="rounded-lg bg-amber-100 px-2.5 py-1 text-sm font-medium text-amber-800">
                                            Akreditasi {p.accreditation}
                                        </span>
                                    </div>
                                    <h3 className="mt-5 text-xl font-bold text-indigo-950">
                                        {p.name}
                                    </h3>
                                    <p className="mt-2 flex-1 leading-relaxed text-slate-600">
                                        {p.description}
                                    </p>
                                    <div className="mt-6 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-4 text-sm">
                                        <span className="flex items-center gap-1.5 text-slate-500">
                                            <Users className="h-4 w-4" />
                                            {formatNumber(p.student_count)}{" "}
                                            mahasiswa
                                        </span>
                                        <span className="flex items-center gap-1 font-semibold text-indigo-700">
                                            Selengkapnya
                                            <ArrowRight className="h-4 w-4 transition group-hover:translate-x-1" />
                                        </span>
                                    </div>
                                </Link>
                            </Reveal>
                        ))}
                    </div>

                    <Pagination
                        label="program studi"
                        current={programs.current_page}
                        last={programs.last_page}
                        total={programs.total}
                        from={programs.from}
                        to={programs.to}
                        onChange={(page) =>
                            goToPage("prodi_page", "programs", page)
                        }
                    />
                </div>
            </section>

            {/* ============ KEGIATAN ============ */}
            <ActivityGallery photos={heroPhotos} />

            {/* ============ LAYANAN ============ */}
            <section
                id="layanan"
                className="relative overflow-hidden bg-gradient-to-b from-indigo-950 to-indigo-900 py-16 sm:py-20 lg:py-28"
            >
                <Blob className="top-10 -left-20 h-96 w-96 bg-gradient-to-br from-indigo-500/40 to-sky-400/20" />
                <Blob className="-right-20 bottom-0 h-96 w-96 bg-gradient-to-br from-teal-400/30 to-emerald-300/10" />
                <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
                    <Reveal className="max-w-2xl">
                        <h2 className="text-2xl font-bold tracking-tight text-white sm:text-3xl lg:text-4xl">
                            Layanan fakultas
                        </h2>
                        <p className="mt-3 text-sm leading-relaxed text-indigo-200 sm:text-base">
                            Urusan akademik dan fasilitas yang bisa kamu akses
                            kapan saja.
                        </p>
                    </Reveal>

                    <div className="mt-10 grid gap-4 sm:mt-12 sm:grid-cols-2 sm:gap-5 lg:grid-cols-3">
                        {services.data.map((s, i) => {
                            const Icon = ICONS[s.icon] ?? Building2;
                            return (
                                <Reveal
                                    key={s.id}
                                    delay={stagger(i)}
                                    className="h-full"
                                >
                                    <article className="group flex h-full flex-col rounded-3xl border border-white/10 bg-white/[0.06] p-5 backdrop-blur transition hover:bg-white/10 sm:p-6">
                                        <span className="grid h-12 w-12 place-items-center rounded-2xl bg-gradient-to-br from-teal-400 to-sky-400 text-indigo-950">
                                            <Icon className="h-6 w-6" />
                                        </span>
                                        <h3 className="mt-5 text-lg font-bold text-white">
                                            {s.title}
                                        </h3>
                                        <RichText
                                            tone="dark"
                                            content={s.description}
                                            className="mt-2 flex-1"
                                        />
                                        <ServiceLink url={s.url} />
                                    </article>
                                </Reveal>
                            );
                        })}
                    </div>

                    <Pagination
                        tone="dark"
                        label="layanan"
                        current={services.current_page}
                        last={services.last_page}
                        total={services.total}
                        from={services.from}
                        to={services.to}
                        onChange={(page) =>
                            goToPage("layanan_page", "services", page)
                        }
                    />
                </div>
            </section>

            {/* ============ BERITA ============ */}
            {featuredNews && (
                <section
                    id="berita"
                    className="bg-gradient-to-b from-white to-indigo-50/70 py-16 sm:py-20 lg:py-28"
                >
                    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
                        <div className="flex flex-wrap items-end justify-between gap-4">
                            <Reveal className="max-w-2xl">
                                <h2 className="text-2xl font-bold tracking-tight text-indigo-950 sm:text-3xl lg:text-4xl">
                                    Berita terbaru
                                </h2>
                                <p className="mt-3 text-sm leading-relaxed text-slate-600 sm:text-base">
                                    Kabar prestasi, kegiatan, dan kerja sama
                                    dari fakultas.
                                </p>
                            </Reveal>

                            <Reveal delay={150}>
                                <Link
                                    href="/berita"
                                    className="group inline-flex items-center gap-2 rounded-xl border border-indigo-200 bg-white px-4 py-2.5 text-sm font-semibold text-indigo-700 transition hover:border-indigo-300 hover:bg-indigo-50"
                                >
                                    Semua berita
                                    <ArrowRight className="h-4 w-4 transition group-hover:translate-x-1" />
                                </Link>
                            </Reveal>
                        </div>

                        <div className="mt-10 grid gap-5 sm:mt-12 sm:gap-6 lg:grid-cols-12">
                            {/* Berita utama: gambar penuh dengan teks di atasnya */}
                            <Reveal className="h-full lg:col-span-7">
                                <Link
                                    href={`/berita/${featuredNews.slug}`}
                                    className="group relative flex h-full min-h-[22rem] flex-col justify-end overflow-hidden rounded-3xl bg-indigo-950 sm:min-h-[26rem] lg:min-h-[34rem]"
                                >
                                    <NewsImage
                                        src={featuredNews.image}
                                        alt={featuredNews.title}
                                        className="absolute inset-0 h-full w-full object-cover transition duration-700 group-hover:scale-105"
                                    />
                                    <div className="absolute inset-0 bg-gradient-to-t from-indigo-950 via-indigo-950/60 to-transparent" />

                                    <div className="relative p-5 sm:p-8">
                                        <div className="flex flex-wrap items-center gap-3">
                                            <span className="rounded-lg bg-teal-300 px-2.5 py-1 text-sm font-semibold text-indigo-950">
                                                {featuredNews.category}
                                            </span>
                                            {featuredNews.published_at && (
                                                <span className="flex items-center gap-1.5 text-sm text-indigo-100">
                                                    <Calendar className="h-4 w-4" />
                                                    {formatDate(
                                                        featuredNews.published_at,
                                                    )}
                                                </span>
                                            )}
                                        </div>

                                        <h3 className="mt-4 text-xl leading-snug font-bold break-words text-white sm:text-2xl lg:text-3xl">
                                            {featuredNews.title}
                                        </h3>
                                        <p className="mt-3 line-clamp-2 max-w-2xl text-sm leading-relaxed text-indigo-100 sm:text-base">
                                            {featuredNews.excerpt}
                                        </p>

                                        <span className="mt-5 inline-flex items-center gap-2 text-sm font-semibold text-white sm:mt-6">
                                            Baca selengkapnya
                                            <ArrowRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-1" />
                                        </span>
                                    </div>
                                </Link>
                            </Reveal>

                            {/* Berita lainnya */}
                            {otherNews.length > 0 && (
                                <div className="flex flex-col gap-4 lg:col-span-5">
                                    {otherNews.map((n, i) => (
                                        <Reveal
                                            key={n.id}
                                            delay={i * 110}
                                            className="flex-1"
                                        >
                                            <Link
                                                href={`/berita/${n.slug}`}
                                                className="group grid h-full grid-cols-[6rem_1fr] items-center gap-3 rounded-3xl border border-slate-200 bg-white p-3 transition hover:-translate-y-0.5 hover:border-indigo-200 hover:shadow-xl hover:shadow-indigo-900/5 sm:grid-cols-[9rem_1fr] sm:gap-5"
                                            >
                                                <div className="relative aspect-square overflow-hidden rounded-2xl bg-indigo-100">
                                                    <NewsImage
                                                        src={n.image}
                                                        alt={n.title}
                                                        className="h-full w-full object-cover transition duration-700 group-hover:scale-105"
                                                    />
                                                </div>

                                                <div className="min-w-0 py-1 pr-2">
                                                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                                                        <span className="rounded-lg bg-indigo-100 px-2 py-0.5 text-xs font-semibold text-indigo-700">
                                                            {n.category}
                                                        </span>
                                                        {n.published_at && (
                                                            <span className="flex items-center gap-1 text-xs text-slate-500">
                                                                <Calendar className="h-3.5 w-3.5" />
                                                                {formatDate(
                                                                    n.published_at,
                                                                )}
                                                            </span>
                                                        )}
                                                    </div>

                                                    <h3 className="mt-2 line-clamp-3 text-sm leading-snug font-bold break-words text-indigo-950 transition group-hover:text-indigo-700 sm:text-base">
                                                        {n.title}
                                                    </h3>
                                                </div>
                                            </Link>
                                        </Reveal>
                                    ))}
                                </div>
                            )}
                        </div>
                    </div>
                </section>
            )}

            {/* ============ KOMENTAR ALUMNI ============ */}
            {current && (
                <section
                    id="alumni"
                    className="relative overflow-hidden bg-white py-16 sm:py-20 lg:py-28"
                >
                    <Blob className="bottom-0 -left-20 h-96 w-96 bg-gradient-to-br from-amber-200/50 to-teal-200/40" />
                    <Blob className="top-0 -right-24 h-80 w-80 bg-gradient-to-br from-indigo-200/60 to-sky-200/40" />
                    <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
                        <SectionHeading
                            center
                            title="Kata alumni"
                            text="Cerita lulusan yang sudah bekerja dan berwirausaha."
                        />

                        <div className="mx-auto mt-10 max-w-3xl sm:mt-12">
                            <Reveal delay={100}>
                                <figure
                                    key={current.id}
                                    className="rounded-3xl border border-slate-200 bg-white/80 p-6 shadow-lg shadow-indigo-900/5 backdrop-blur sm:p-10"
                                >
                                    <Quote className="h-7 w-7 text-teal-500 sm:h-8 sm:w-8" />
                                    <blockquote className="mt-4 text-lg leading-relaxed text-slate-800 sm:text-xl md:text-2xl">
                                        {current.quote}
                                    </blockquote>
                                    <figcaption className="mt-6 flex items-center gap-4 sm:mt-8">
                                        <Avatar
                                            src={current.photo}
                                            name={current.name}
                                            className="h-12 w-12 shrink-0 rounded-full bg-indigo-100 ring-4 ring-indigo-100 sm:h-14 sm:w-14"
                                        />
                                        <div className="min-w-0">
                                            <p className="font-bold text-indigo-950">
                                                {current.name}
                                            </p>
                                            <p className="text-sm text-slate-500">
                                                {current.job}, {current.company}
                                            </p>
                                            <p className="text-sm text-slate-500">
                                                {current.batch}
                                            </p>
                                        </div>
                                    </figcaption>
                                </figure>
                            </Reveal>

                            <Reveal delay={220}>
                                <div
                                    className="mt-6 flex flex-wrap justify-center gap-3"
                                    role="tablist"
                                    aria-label="Pilih testimoni"
                                >
                                    {testimonials.map((t, i) => (
                                        <button
                                            key={t.id}
                                            type="button"
                                            role="tab"
                                            aria-selected={
                                                i === activeTestimonial
                                            }
                                            aria-label={`Testimoni ${t.name}`}
                                            onClick={() =>
                                                setActiveTestimonial(i)
                                            }
                                            className={`h-12 w-12 overflow-hidden rounded-full bg-indigo-100 ring-2 transition sm:h-14 sm:w-14 ${
                                                i === activeTestimonial
                                                    ? "scale-110 ring-indigo-600"
                                                    : "opacity-60 ring-transparent hover:opacity-100"
                                            }`}
                                        >
                                            <Avatar
                                                src={t.photo}
                                                name={t.name}
                                                alt=""
                                                className="h-full w-full bg-indigo-100"
                                            />
                                        </button>
                                    ))}
                                </div>
                            </Reveal>
                        </div>
                    </div>
                </section>
            )}

            {/* ============ LOKASI ============ */}
            <section
                id="lokasi"
                className="relative overflow-hidden py-16 sm:py-20 lg:py-28"
            >
                <Blob className="top-10 -left-24 h-80 w-80 bg-gradient-to-br from-teal-200/50 to-sky-200/40" />

                <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
                    <SectionHeading
                        title="Lokasi kampus"
                        text="Kunjungi kami langsung atau hubungi untuk informasi lebih lanjut."
                    />
                    <div className="mt-8 grid grid-cols-1 gap-6 sm:mt-10 lg:mt-12 lg:grid-cols-5 lg:items-stretch lg:gap-8">
                        {/* INFORMASI LOKASI */}
                        <Reveal className="w-full lg:col-span-2">
                            <div className="flex h-full flex-col gap-5 rounded-3xl border border-slate-200 bg-white/80 p-5 shadow-sm backdrop-blur sm:p-6 lg:p-7">
                                {/* Alamat */}
                                <div className="flex items-start gap-3 sm:gap-4">
                                    <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-indigo-100 text-indigo-700 sm:h-11 sm:w-11">
                                        <MapPin className="h-5 w-5" />
                                    </span>

                                    <div className="min-w-0">
                                        <p className="font-bold text-indigo-950">
                                            Alamat
                                        </p>

                                        <p className="mt-1 text-sm leading-relaxed break-words text-slate-600 sm:text-base">
                                            {faculty.university}
                                        </p>

                                        <p className="text-sm leading-relaxed break-words text-slate-600 sm:text-base">
                                            {faculty.address}
                                        </p>
                                    </div>
                                </div>

                                {/* Email */}
                                <div className="flex items-start gap-3 sm:gap-4">
                                    <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-teal-100 text-teal-700 sm:h-11 sm:w-11">
                                        <Mail className="h-5 w-5" />
                                    </span>

                                    <div className="min-w-0">
                                        <p className="font-bold text-indigo-950">
                                            Email
                                        </p>

                                        <a
                                            href={`mailto:${faculty.email}`}
                                            className="mt-1 block text-sm leading-relaxed break-all text-slate-600 transition hover:text-indigo-700 sm:text-base"
                                        >
                                            {faculty.email}
                                        </a>
                                    </div>
                                </div>

                                {/* Telepon */}
                                <div className="flex items-start gap-3 sm:gap-4">
                                    <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-amber-100 text-amber-700 sm:h-11 sm:w-11">
                                        <Phone className="h-5 w-5" />
                                    </span>

                                    <div className="min-w-0">
                                        <p className="font-bold text-indigo-950">
                                            Telepon
                                        </p>

                                        <p className="mt-1 text-sm leading-relaxed text-slate-600 sm:text-base">
                                            {faculty.phone}
                                        </p>
                                    </div>
                                </div>

                                {/* Tombol Google Maps */}
                                <a
                                    href={MAP_LINK}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="mt-auto inline-flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-700 px-5 py-3 text-sm font-semibold text-white transition hover:bg-indigo-800 sm:w-fit"
                                >
                                    Buka di Google Maps
                                    <ArrowRight className="h-4 w-4" />
                                </a>
                            </div>
                        </Reveal>

                        {/* GOOGLE MAPS */}
                        <Reveal delay={150} className="w-full lg:col-span-3">
                            <div className="w-full overflow-hidden rounded-3xl border border-slate-200 bg-slate-100 shadow-lg shadow-indigo-900/5">
                                {/* aspect ratio responsive */}
                                <div className="relative aspect-[4/3] w-full sm:aspect-video lg:aspect-[16/9]">
                                    <iframe
                                        title="Peta lokasi Universitas Al-Khairiyah"
                                        src={MAP_EMBED}
                                        className="absolute inset-0 h-full w-full border-0"
                                        loading="lazy"
                                        referrerPolicy="no-referrer-when-downgrade"
                                        allowFullScreen
                                    />
                                </div>
                            </div>
                        </Reveal>
                    </div>
                </div>
            </section>
        </PublicLayout>
    );
}
