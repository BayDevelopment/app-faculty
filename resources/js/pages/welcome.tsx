import { Head, Link, router } from "@inertiajs/react";
import {
    ArrowRight,
    BookOpen,
    Building2,
    Calendar,
    ChevronLeft,
    ChevronRight,
    FlaskConical,
    GraduationCap,
    Handshake,
    ImageOff,
    Mail,
    MapPin,
    Microscope,
    Newspaper,
    PackageOpen,
    Play,
    Phone,
    Quote,
    Users,
    type LucideIcon,
} from "lucide-react";
import {
    useCallback,
    useEffect,
    useRef,
    useState,
    type ReactNode,
} from "react";
import RichText from "@/components/rich-text";
import Blob from "@/components/blob";
import Pagination from "@/components/pagination";
import Reveal from "@/components/reveal";
import PublicLayout from "@/layouts/public-layout";

/* ------------------------------------------------------------------ */
/*  TYPES                                                               */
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
    icon?: string | null;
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
    category: string | null;
    image: string | null;
    youtube_id?: string | null;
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
    id?: number;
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
    testimonials?: Paginated<Testimonial> | Testimonial[] | null;
};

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

/* ------------------------------------------------------------------ */
/*  HELPERS                                                             */
/* ------------------------------------------------------------------ */

const formatDate = (d: string) =>
    new Date(d).toLocaleDateString("id-ID", {
        day: "numeric",
        month: "short",
        year: "numeric",
    });
const formatNumber = (n: number) => n.toLocaleString("id-ID");

/** Jeda bergilir per kolom, supaya baris bawah tidak menunggu terlalu lama. */
const stagger = (i: number, cols = 3) => (i % cols) * 110;

/** Sembunyikan gambar yang gagal dimuat agar tidak muncul ikon rusak. */
const hideBroken = (e: React.SyntheticEvent<HTMLImageElement>) => {
    e.currentTarget.style.visibility = "hidden";
};

/** Ubah path dari database (mis. "news/abc.jpg") menjadi URL. URL jadi dibiarkan. */
const storageUrl = (path: string) => {
    if (/^(https?:)?\/\//.test(path) || path.startsWith("/")) return path;

    return path.startsWith("storage/") ? `/${path}` : `/storage/${path}`;
};

/** Menerima array biasa maupun hasil paginate Laravel. */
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

/** Pindah halaman tanpa reload penuh dan tanpa loncat ke atas. */
function goToPage(
    param: "prodi_page" | "layanan_page" | "alumni_page",
    prop: "programs" | "services" | "testimonials",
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

/* Gaya bersama: kartu putih datar, garis tipis, sudut sedang. */
const cardCls =
    "rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-white/[0.04] shadow-sm transition hover:border-indigo-300 dark:hover:border-indigo-400/50 hover:shadow-md";
/** Jumlah kata alumni per halaman (dipakai bila controller mengirim array). */
const ALUMNI_PER_PAGE = 6;
const arrowCls =
    "grid h-11 w-11 shrink-0 place-items-center rounded-full bg-white dark:bg-slate-800 text-indigo-900 dark:text-slate-100 shadow-lg ring-1 ring-slate-200 dark:ring-white/10 transition hover:bg-indigo-50 dark:hover:bg-white/10 disabled:pointer-events-none disabled:opacity-40";
const sectionCls = "py-14 sm:py-16 lg:py-20";
const wrapCls = "mx-auto max-w-7xl px-4 sm:px-6 lg:px-8";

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
    const ref = useRef<HTMLSpanElement>(null);

    useEffect(() => {
        const element = ref.current;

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
        let frame: number;

        const animate = (now: number) => {
            if (startTime === null) startTime = now;

            const progress = Math.min((now - startTime) / duration, 1);

            setCount(Math.floor((1 - Math.pow(1 - progress, 3)) * value));

            if (progress < 1) frame = requestAnimationFrame(animate);
            else setCount(value);
        };

        frame = requestAnimationFrame(animate);

        return () => cancelAnimationFrame(frame);
    }, [started, value, duration]);

    return <span ref={ref}>{formatNumber(count)}</span>;
}

/** Judul section: garis aksen di kiri, subjudul, dan tautan opsional di kanan. */
function SectionHeading({
    title,
    text,
    center = false,
    action,
}: {
    title: string;
    text?: string;
    center?: boolean;
    action?: { href: string; label: string };
}) {
    return (
        <Reveal
            className={`flex flex-wrap items-end justify-between gap-4 ${
                center ? "mx-auto max-w-2xl text-center" : ""
            }`}
        >
            <div className="max-w-2xl">
                <h2
                    className={`text-2xl font-bold tracking-tight text-indigo-950 dark:text-white sm:text-3xl ${
                        center ? "" : "border-l-4 border-teal-500 pl-4"
                    }`}
                >
                    {title}
                </h2>
                {text && (
                    <p
                        className={`mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-300 sm:text-base ${
                            center ? "" : "pl-5"
                        }`}
                    >
                        {text}
                    </p>
                )}
            </div>

            {action && (
                <Link
                    href={action.href}
                    className="group inline-flex items-center gap-2 text-sm font-semibold text-indigo-700 dark:text-indigo-300 hover:text-indigo-900 dark:hover:text-white"
                >
                    {action.label}
                    <ArrowRight className="h-4 w-4 transition group-hover:translate-x-1" />
                </Link>
            )}
        </Reveal>
    );
}

/** Tombol layanan: tidak aktif bila url kosong atau "#". */
function ServiceLink({ url }: { url?: string | null }) {
    if (!url || url === "#") {
        return (
            <span className="mt-5 inline-flex w-fit rounded-lg bg-slate-100 dark:bg-white/10 px-4 py-2 text-sm font-semibold text-slate-500 dark:text-slate-400">
                Segera hadir
            </span>
        );
    }

    const cls =
        "group mt-5 inline-flex w-fit items-center gap-2 rounded-lg border border-indigo-200 dark:border-white/15 px-4 py-2 text-sm font-semibold text-indigo-700 dark:text-indigo-300 transition hover:border-indigo-700 hover:bg-indigo-700 hover:text-white";
    const content = (
        <>
            Pergi sekarang
            <ArrowRight className="h-4 w-4 transition group-hover:translate-x-1" />
        </>
    );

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

    if (url.startsWith("#")) {
        return (
            <a href={url} className={cls}>
                {content}
            </a>
        );
    }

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
            className={`${className} grid place-items-center text-base font-bold text-indigo-700 dark:text-indigo-300`}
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

    // Ikon koran = controller tidak mengirim gambar (src kosong).
    // Ikon merah  = URL ada tapi gagal dimuat; arahkan kursor untuk melihat URL-nya.
    return (
        <span
            role="img"
            aria-label={alt}
            title={src ? `Gambar gagal dimuat: ${src}` : "Belum ada gambar"}
            className={`absolute inset-0 grid place-items-center ${
                src
                    ? "bg-rose-50 dark:bg-rose-500/15 text-rose-400"
                    : "bg-indigo-50 dark:bg-indigo-500/15 text-indigo-300"
            }`}
        >
            {src ? (
                <ImageOff className="h-10 w-10" strokeWidth={1.5} />
            ) : (
                <Newspaper className="h-10 w-10" strokeWidth={1.5} />
            )}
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
        <main className="theme-public grid min-h-screen place-items-center bg-slate-50 dark:bg-slate-950 px-6">
            <div className="mx-auto max-w-xl text-center">
                {/* Ikon "upss, kosong" */}
                <div className="relative mx-auto grid h-28 w-28 place-items-center sm:h-32 sm:w-32">
                    <span
                        aria-hidden
                        className="absolute inset-0 rounded-full bg-indigo-100 dark:bg-indigo-500/15"
                    />
                    <span
                        aria-hidden
                        className="absolute inset-3 rounded-full border-2 border-dashed border-indigo-300 dark:border-indigo-400/40"
                    />
                    <PackageOpen
                        aria-hidden
                        strokeWidth={1.5}
                        className="relative h-14 w-14 animate-pulse text-indigo-600 motion-reduce:animate-none dark:text-indigo-300 sm:h-16 sm:w-16"
                    />
                </div>

                <p className="mt-6 text-lg font-bold text-teal-600 dark:text-teal-400">
                    Upss!
                </p>

                {university && (
                    <p className="mt-3 inline-flex items-center gap-2 rounded-full border border-indigo-200 dark:border-white/15 bg-white dark:bg-white/[0.04] px-3 py-1 text-sm font-medium text-indigo-800 dark:text-indigo-200">
                        <span className="h-2 w-2 rounded-full bg-amber-500" />
                        {university}
                    </p>
                )}

                <h1 className="mt-4 text-2xl font-extrabold tracking-tight text-indigo-950 dark:text-white sm:text-4xl">
                    Konten belum tersedia
                </h1>
                <p className="mt-4 text-base leading-relaxed text-slate-600 dark:text-slate-300">
                    Admin belum memposting konten di website
                    {name ? ` ${name}` : ""} ini. Silakan kembali lagi nanti.
                </p>
            </div>
        </main>
    );
}

/* Hanya tag ini yang dirender; tag lain dan semua atribut dibuang (aman dari XSS). */
const QUOTE_TAGS = ["p", "strong", "em", "u"] as const;
const ENTITIES: Record<string, string> = {
    "&amp;": "&",
    "&lt;": "<",
    "&gt;": ">",
    "&quot;": '"',
    "&#39;": "'",
    "&nbsp;": " ",
};

type QuoteNode = {
    tag: (typeof QUOTE_TAGS)[number] | null;
    children: ReactNode[];
};

/** Ubah HTML dari editor admin menjadi elemen React, tanpa dangerouslySetInnerHTML. */
function renderQuote(html: string): ReactNode[] {
    const stack: QuoteNode[] = [{ tag: null, children: [] }];
    let key = 0;

    const close = () => {
        const { tag: Tag, children } = stack.pop() as QuoteNode;

        if (!Tag) return;

        stack[stack.length - 1].children.push(
            <Tag
                key={key++}
                className={Tag === "p" ? "mb-3 last:mb-0" : undefined}
            >
                {children.length ? children : <br />}
            </Tag>,
        );
    };

    for (const part of html.split(/(<\/?[a-z][^<>]*>)/i)) {
        const match = part.match(/^<(\/?)([a-z0-9]+)/i);

        if (!match) {
            if (part) {
                stack[stack.length - 1].children.push(
                    part.replace(
                        /&(amp|lt|gt|quot|#39|nbsp);/g,
                        (e) => ENTITIES[e],
                    ),
                );
            }
            continue;
        }

        const closing = match[1] === "/";
        const name = match[2].toLowerCase();
        const tag = QUOTE_TAGS.find((t) => t === name);

        if (name === "br") {
            stack[stack.length - 1].children.push(<br key={key++} />);
        } else if (tag && !closing) {
            stack.push({ tag, children: [] });
        } else if (tag && stack.some((n) => n.tag === tag)) {
            while (stack[stack.length - 1].tag !== tag) close();
            close();
        }
    }

    while (stack.length > 1) close();

    return stack[0].children;
}

const CLAMP: Record<number, string> = {
    2: "line-clamp-2",
    3: "line-clamp-3",
    4: "line-clamp-4",
    5: "line-clamp-5",
    6: "line-clamp-6",
};

/**
 * Teks yang dipotong setelah `lines` baris. Tombol "Selengkapnya" hanya muncul
 * bila teks benar-benar terpotong; setelah dibuka, tombol jadi "Sembunyikan".
 */
function ClampText({
    text,
    lines = 3,
    className = "",
    textClassName = "",
    buttonClassName = "",
}: {
    text: ReactNode;
    lines?: 2 | 3 | 4 | 5 | 6;
    className?: string;
    textClassName?: string;
    buttonClassName?: string;
}) {
    const ref = useRef<HTMLDivElement>(null);
    const [expanded, setExpanded] = useState(false);
    const [overflowing, setOverflowing] = useState(false);

    useEffect(() => {
        const el = ref.current;

        if (!el) return;

        const check = () => {
            // saat terbuka tidak diukur ulang, supaya tombol tidak hilang
            if (!expanded)
                setOverflowing(el.scrollHeight > el.clientHeight + 1);
        };

        check();

        const observer = new ResizeObserver(check);
        observer.observe(el);

        return () => observer.disconnect();
    }, [text, lines, expanded]);

    return (
        <div className={className}>
            <div
                ref={ref}
                className={`${textClassName} ${expanded ? "" : CLAMP[lines]}`}
            >
                {text}
            </div>

            {(overflowing || expanded) && (
                <button
                    type="button"
                    aria-expanded={expanded}
                    onClick={() => setExpanded((v) => !v)}
                    className={`mt-2 inline-flex items-center gap-1 text-sm font-semibold underline-offset-4 hover:underline ${buttonClassName}`}
                >
                    {expanded ? "Sembunyikan" : "Selengkapnya"}
                </button>
            )}
        </div>
    );
}

/** Galeri kegiatan (tabel hero_photos): kartu lonjong yang melebar saat di-hover. */
function ActivityGallery({ photos }: { photos: HeroPhoto[] }) {
    const trackRef = useRef<HTMLDivElement>(null);
    const [active, setActive] = useState(0);
    const [canPrev, setCanPrev] = useState(false);
    const [canNext, setCanNext] = useState(false);

    const sorted = [...photos].sort((a, b) => a.posisi - b.posisi);

    /** Panah hanya muncul bila isi melebihi lebar container. */
    const updateArrows = useCallback(() => {
        const el = trackRef.current;

        if (!el) return;

        setCanPrev(el.scrollLeft > 4);
        setCanNext(el.scrollLeft + el.clientWidth < el.scrollWidth - 4);
    }, []);

    useEffect(() => {
        const el = trackRef.current;

        if (!el) return;

        updateArrows();

        const observer = new ResizeObserver(updateArrows);
        observer.observe(el);
        window.addEventListener("resize", updateArrows);

        return () => {
            observer.disconnect();
            window.removeEventListener("resize", updateArrows);
        };
    }, [updateArrows, sorted.length]);

    if (sorted.length === 0) return null;

    const scrollByPage = (dir: 1 | -1) => {
        const el = trackRef.current;

        if (!el) return;

        el.scrollBy({ left: dir * el.clientWidth * 0.7, behavior: "smooth" });
    };

    /** Klik/fokus keyboard: aktifkan kartu dan pastikan terlihat penuh. */
    const activate = (i: number, e: { currentTarget: HTMLElement }) => {
        setActive(i);
        e.currentTarget.scrollIntoView({
            behavior: "smooth",
            inline: "nearest",
            block: "nearest",
        });
    };

    return (
        <section
            id="kegiatan"
            className={`bg-white dark:bg-slate-900 ${sectionCls}`}
        >
            <div className={wrapCls}>
                <SectionHeading
                    title="Kegiatan mahasiswa"
                    text="Suasana praktikum, diskusi, dan kegiatan di fakultas."
                />

                <Reveal className="relative mt-8 sm:mt-10">
                    <div
                        ref={trackRef}
                        onScroll={updateArrows}
                        onTransitionEnd={updateArrows}
                        className="flex snap-x snap-mandatory gap-3 overflow-x-auto scroll-smooth pb-1 [-ms-overflow-style:none] [scrollbar-width:none] sm:snap-none sm:gap-4 [&::-webkit-scrollbar]:hidden"
                    >
                        {sorted.map((p, i) => {
                            const isActive = i === active;

                            return (
                                <figure
                                    key={p.id ?? `${p.posisi}-${i}`}
                                    tabIndex={0}
                                    onMouseEnter={() => setActive(i)}
                                    onFocus={(e) => activate(i, e)}
                                    onClick={(e) => activate(i, e)}
                                    className={`group relative h-[22rem] shrink-0 snap-start overflow-hidden rounded-2xl bg-indigo-100 dark:bg-indigo-500/20 outline-none transition-[width] duration-500 ease-out focus-visible:ring-4 focus-visible:ring-indigo-500/40 sm:h-[26rem] ${
                                        isActive
                                            ? "w-[78vw] sm:w-[26rem] lg:w-[30rem]"
                                            : "w-[78vw] sm:w-24 lg:w-32"
                                    }`}
                                >
                                    <img
                                        src={p.url}
                                        alt={p.alt ?? "Kegiatan fakultas"}
                                        loading="lazy"
                                        decoding="async"
                                        onError={hideBroken}
                                        className={`absolute inset-0 h-full w-full object-cover transition duration-700 ${
                                            isActive
                                                ? "scale-100"
                                                : "sm:scale-110 sm:brightness-75"
                                        }`}
                                    />

                                    {p.alt && (
                                        <figcaption
                                            aria-hidden
                                            className={`absolute inset-x-0 bottom-0 bg-gradient-to-t from-indigo-950/85 to-transparent p-4 pt-14 text-sm font-medium text-white transition duration-500 sm:p-5 sm:pt-16 ${
                                                isActive
                                                    ? "opacity-100"
                                                    : "sm:translate-y-2 sm:opacity-0"
                                            }`}
                                        >
                                            {p.alt}
                                        </figcaption>
                                    )}
                                </figure>
                            );
                        })}
                    </div>

                    {canPrev && (
                        <button
                            type="button"
                            aria-label="Foto sebelumnya"
                            onClick={() => scrollByPage(-1)}
                            className="absolute top-1/2 left-2 grid h-11 w-11 -translate-y-1/2 place-items-center rounded-full bg-white dark:bg-slate-800 text-indigo-900 dark:text-slate-100 shadow-lg ring-1 ring-slate-200 dark:ring-white/10 transition hover:bg-indigo-50 dark:hover:bg-white/10 sm:-left-5"
                        >
                            <ChevronLeft className="h-5 w-5" />
                        </button>
                    )}

                    {canNext && (
                        <button
                            type="button"
                            aria-label="Foto berikutnya"
                            onClick={() => scrollByPage(1)}
                            className="absolute top-1/2 right-2 grid h-11 w-11 -translate-y-1/2 place-items-center rounded-full bg-white dark:bg-slate-800 text-indigo-900 dark:text-slate-100 shadow-lg ring-1 ring-slate-200 dark:ring-white/10 transition hover:bg-indigo-50 dark:hover:bg-white/10 sm:-right-5"
                        >
                            <ChevronRight className="h-5 w-5" />
                        </button>
                    )}
                </Reveal>
            </div>
        </section>
    );
}

/* ------------------------------------------------------------------ */
/*  HALAMAN                                                             */
/* ------------------------------------------------------------------ */

export default function Welcome(props: Props) {
    const [alumniPage, setAlumniPage] = useState(1);

    // Data HANYA dari database. Kosong => pesan "admin belum memposting konten".
    const faculty = props.faculty ?? null;
    const heroPhotos = props.heroPhotos ?? [];
    const stats = props.stats ?? [];
    const programs = toPage(props.programs ?? []);
    const services = toPage(props.services ?? []);
    const news = props.news ?? [];
    const testimonials = toPage(props.testimonials ?? []);

    // Array biasa dipotong di browser; hasil paginate() sudah dipotong server.
    const serverPaged = !Array.isArray(props.testimonials ?? []);
    const alumniLast = serverPaged
        ? testimonials.last_page
        : Math.max(1, Math.ceil(testimonials.total / ALUMNI_PER_PAGE));
    const alumniCurrent = serverPaged
        ? testimonials.current_page
        : Math.min(alumniPage, alumniLast);
    const alumniStart = (alumniCurrent - 1) * ALUMNI_PER_PAGE;
    const alumni = serverPaged
        ? testimonials.data
        : testimonials.data.slice(alumniStart, alumniStart + ALUMNI_PER_PAGE);

    const goToAlumni = (page: number) =>
        serverPaged
            ? goToPage("alumni_page", "testimonials", page)
            : setAlumniPage(page);

    const isEmpty =
        heroPhotos.length === 0 &&
        stats.length === 0 &&
        programs.data.length === 0 &&
        services.data.length === 0 &&
        news.length === 0 &&
        testimonials.data.length === 0;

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
        <div className="theme-public">
            <PublicLayout faculty={faculty}>
                <Head title={faculty.name} />

                {/* ============ HERO ============ */}
                <section
                    id="beranda"
                    className="relative overflow-hidden bg-gradient-to-b from-sky-50 dark:from-slate-950 to-white dark:to-slate-900"
                >
                    {/* blob dekorasi */}
                    <Blob className="-top-24 -left-32 h-[28rem] w-[28rem] bg-gradient-to-br from-indigo-400/40 to-sky-300/30" />
                    <Blob className="top-10 right-[-8rem] h-[30rem] w-[30rem] bg-gradient-to-br from-teal-300/40 to-emerald-200/30" />
                    <Blob className="bottom-[-6rem] left-1/3 h-72 w-72 bg-gradient-to-br from-amber-200/50 to-orange-200/30" />

                    <div
                        className={`${wrapCls} relative grid items-center gap-10 pt-28 pb-24 sm:pt-32 lg:gap-14 lg:pt-36 lg:pb-28 ${
                            faculty.hero_image ? "lg:grid-cols-2" : ""
                        }`}
                    >
                        <div className="min-w-0">
                            <Reveal>
                                <p className="inline-flex max-w-full items-center gap-2 rounded-full border border-indigo-200 dark:border-white/15 bg-white dark:bg-white/[0.04] px-3 py-1 text-xs font-semibold text-indigo-800 dark:text-indigo-200 sm:text-sm">
                                    <span className="h-2 w-2 shrink-0 rounded-full bg-teal-500" />
                                    <span className="truncate">
                                        {faculty.university}
                                    </span>
                                </p>
                            </Reveal>

                            <Reveal delay={120}>
                                <h1 className="mt-5 text-3xl leading-[1.15] font-extrabold tracking-tight text-indigo-950 dark:text-white sm:text-4xl lg:text-5xl">
                                    {faculty.tagline}
                                </h1>
                            </Reveal>

                            <Reveal delay={240}>
                                <RichText
                                    content={faculty.description}
                                    tone="light"
                                    collapsible
                                    collapsedHeight={150}
                                    className="max-w-xl text-base sm:text-lg [&_div]:text-slate-600! [&_p]:text-slate-600! [&_h1]:text-indigo-950! [&_h2]:text-indigo-950! [&_h3]:text-indigo-950! [&_strong]:text-indigo-950! [&_a]:text-indigo-700! dark:[&_div]:text-slate-300! dark:[&_p]:text-slate-300! dark:[&_h1]:text-white! dark:[&_h2]:text-white! dark:[&_h3]:text-white! dark:[&_strong]:text-white! dark:[&_a]:text-indigo-300!"
                                />
                            </Reveal>

                            <Reveal
                                delay={360}
                                className="mt-8 flex flex-col gap-3 sm:flex-row"
                            >
                                <a
                                    href="#prodi"
                                    className="inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-700 px-6 py-3 text-sm font-semibold text-white transition hover:bg-indigo-800"
                                >
                                    Lihat program studi
                                    <ArrowRight className="h-4 w-4" />
                                </a>
                                <a
                                    href="#visi-misi"
                                    className="inline-flex items-center justify-center rounded-xl border border-slate-300 dark:border-white/15 bg-white dark:bg-white/[0.04] px-6 py-3 text-sm font-semibold text-slate-700 dark:text-slate-200 transition hover:border-indigo-300 dark:hover:border-indigo-400/50 hover:text-indigo-700 dark:hover:text-indigo-300"
                                >
                                    Kenali fakultas
                                </a>
                            </Reveal>
                        </div>

                        {faculty.hero_image && (
                            <Reveal
                                delay={200}
                                className="mx-auto w-full max-w-md sm:max-w-xl lg:max-w-none"
                            >
                                <img
                                    src={storageUrl(faculty.hero_image)}
                                    alt={faculty.name}
                                    onError={hideBroken}
                                    className="h-auto w-full"
                                />

                                {/* ikon kampus melayang di bawah gambar */}
                                <div
                                    aria-hidden
                                    className="mt-4 flex items-end justify-center gap-5 sm:gap-8"
                                >
                                    {[BookOpen, GraduationCap, Microscope].map(
                                        (Icon, i) => (
                                            <span
                                                key={i}
                                                style={{
                                                    animationDelay: `${i * 0.6}s`,
                                                }}
                                                className={`animate-float grid place-items-center rounded-2xl shadow-lg ${
                                                    i === 1
                                                        ? "h-16 w-16 bg-indigo-800 text-teal-300"
                                                        : "h-14 w-14 bg-white text-indigo-700 ring-1 ring-teal-300 dark:bg-slate-800 dark:text-teal-300"
                                                }`}
                                            >
                                                <Icon className="h-7 w-7" />
                                            </span>
                                        ),
                                    )}
                                </div>
                            </Reveal>
                        )}
                    </div>
                </section>

                {/* ============ RINGKASAN (kartu menumpuk di hero) ============ */}
                {stats.length > 0 && (
                    <section
                        aria-label="Ringkasan fakultas"
                        className="relative z-10 -mt-14 pb-14 sm:-mt-16 sm:pb-16"
                    >
                        <div className={wrapCls}>
                            <Reveal>
                                <div className="overflow-hidden rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-slate-900 shadow-lg">
                                    <div className="flex flex-wrap items-center justify-between gap-2 border-b-4 border-teal-500 bg-indigo-800 px-5 py-4 text-white sm:px-6">
                                        <h2 className="text-base font-bold sm:text-lg">
                                            Ringkasan Fakultas
                                        </h2>
                                        <span className="inline-flex items-center gap-2 text-xs font-medium text-indigo-100">
                                            <span className="h-2 w-2 rounded-full bg-teal-300" />
                                            Update berkala
                                        </span>
                                    </div>

                                    <div className="grid grid-cols-2 divide-slate-200 dark:divide-white/10 lg:grid-cols-4 lg:divide-x [&>*]:border-b [&>*]:border-slate-200 dark:[&>*]:border-white/10 lg:[&>*]:border-b-0 [&>*:nth-child(odd)]:border-r lg:[&>*:nth-child(odd)]:border-r-0">
                                        {stats.map((s) => (
                                            <article
                                                key={s.id}
                                                className="flex flex-col justify-between gap-4 p-5 sm:p-6"
                                            >
                                                <div className="flex items-start justify-between gap-3">
                                                    <p className="min-w-0 text-xs leading-snug font-medium text-slate-500 dark:text-slate-400 sm:text-sm">
                                                        {s.label}
                                                    </p>
                                                    {s.image ? (
                                                        <img
                                                            src={s.image}
                                                            alt=""
                                                            onError={hideBroken}
                                                            className="h-9 w-9 shrink-0 rounded-lg bg-indigo-50 dark:bg-indigo-500/15 object-cover"
                                                        />
                                                    ) : (
                                                        <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-indigo-50 dark:bg-indigo-500/15 text-indigo-600 dark:text-indigo-300">
                                                            {(() => {
                                                                const Icon =
                                                                    ICONS[
                                                                        s.icon ??
                                                                            ""
                                                                    ] ??
                                                                    Building2;

                                                                return (
                                                                    <Icon className="h-[18px] w-[18px]" />
                                                                );
                                                            })()}
                                                        </span>
                                                    )}
                                                </div>
                                                <p className="text-3xl leading-none font-extrabold tracking-tight text-indigo-950 dark:text-white tabular-nums sm:text-4xl">
                                                    <AnimatedNumber
                                                        value={s.value}
                                                    />
                                                    {s.suffix}
                                                </p>
                                            </article>
                                        ))}
                                    </div>
                                </div>
                            </Reveal>
                        </div>
                    </section>
                )}

                {/* ============ VISI & MISI ============ */}
                <section
                    id="visi-misi"
                    className={`bg-slate-50 dark:bg-slate-950 ${sectionCls}`}
                >
                    <div className={wrapCls}>
                        <SectionHeading
                            title="Visi dan misi"
                            text="Arah yang kami tuju dan cara kami mencapainya."
                        />

                        <div className="mt-8 grid gap-6 sm:mt-10 lg:grid-cols-5 lg:gap-8">
                            <Reveal className="lg:col-span-2">
                                <div className="h-full rounded-2xl border-t-4 border-teal-500 bg-indigo-800 p-6 text-white sm:p-8">
                                    <h3 className="text-sm font-semibold text-teal-300">
                                        Visi
                                    </h3>
                                    <ClampText
                                        text={faculty.vision}
                                        lines={5}
                                        className="mt-3"
                                        textClassName="text-lg leading-relaxed font-medium break-words sm:text-xl"
                                        buttonClassName="text-teal-200 hover:text-white"
                                    />
                                </div>
                            </Reveal>

                            <div className="lg:col-span-3">
                                <Reveal>
                                    <h3 className="mb-4 text-lg font-bold text-indigo-950 dark:text-white">
                                        Misi
                                    </h3>
                                </Reveal>
                                <ol className="space-y-3">
                                    {(faculty.missions ?? []).map((m, i) => (
                                        <Reveal as="li" key={i} delay={i * 110}>
                                            <div
                                                className={`${cardCls} flex gap-4 p-4 sm:p-5`}
                                            >
                                                <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-teal-500 text-sm font-bold text-indigo-950">
                                                    {i + 1}
                                                </span>
                                                <ClampText
                                                    text={m}
                                                    lines={3}
                                                    className="min-w-0 flex-1"
                                                    textClassName="leading-relaxed break-words text-slate-700 dark:text-slate-200"
                                                    buttonClassName="text-indigo-700 dark:text-indigo-300 hover:text-indigo-900 dark:hover:text-white"
                                                />
                                            </div>
                                        </Reveal>
                                    ))}
                                </ol>
                            </div>
                        </div>
                    </div>
                </section>

                {/* ============ PROGRAM STUDI ============ */}
                {programs.data.length > 0 && (
                    <section
                        id="prodi"
                        className={`bg-white dark:bg-slate-900 ${sectionCls}`}
                    >
                        <div className={wrapCls}>
                            <SectionHeading
                                title="Program studi"
                                text="Pilih jalur belajar yang sesuai dengan minat dan rencana kariermu."
                            />

                            <div
                                className={`mt-8 grid gap-5 sm:mt-10 sm:grid-cols-2 ${
                                    programs.data.length > 2
                                        ? "lg:grid-cols-3"
                                        : ""
                                }`}
                            >
                                {programs.data.map((p, i) => (
                                    <Reveal
                                        key={p.id}
                                        delay={stagger(i)}
                                        className="h-full"
                                    >
                                        <article
                                            className={`${cardCls} flex h-full flex-col p-5 sm:p-6`}
                                        >
                                            {/* BADGE */}
                                            <div className="flex flex-wrap items-center gap-2">
                                                <span className="rounded-md bg-indigo-50 px-2.5 py-1 text-xs font-semibold text-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-300">
                                                    {p.degree}
                                                </span>

                                                <span className="rounded-md bg-amber-50 px-2.5 py-1 text-xs font-semibold text-amber-800 dark:bg-amber-500/15 dark:text-amber-300">
                                                    Akreditasi {p.accreditation}
                                                </span>
                                            </div>

                                            {/* NAMA PRODI */}
                                            <h3 className="mt-4 text-xl font-bold text-indigo-950 dark:text-white">
                                                <Link
                                                    href={`/prodi/${p.slug}`}
                                                    className="transition hover:text-indigo-700 dark:hover:text-indigo-300"
                                                >
                                                    {p.name}
                                                </Link>
                                            </h3>

                                            {/* DESKRIPSI RTE */}
                                            <RichText
                                                content={p.description}
                                                tone="light"
                                                collapsible
                                                collapsedHeight={110}
                                                className="mt-2 flex-1"
                                            />

                                            {/* FOOTER CARD */}
                                            <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4 text-sm dark:border-white/10">
                                                <span className="flex items-center gap-1.5 text-slate-500 dark:text-slate-400">
                                                    <Users className="h-4 w-4" />
                                                    {formatNumber(
                                                        p.student_count,
                                                    )}{" "}
                                                    mahasiswa
                                                </span>

                                                <Link
                                                    href={`/prodi/${p.slug}`}
                                                    className="group inline-flex items-center gap-1 font-semibold text-indigo-700 transition hover:text-indigo-900 dark:text-indigo-300 dark:hover:text-white"
                                                >
                                                    Lihat detail
                                                    <ArrowRight className="h-4 w-4 transition group-hover:translate-x-1" />
                                                </Link>
                                            </div>
                                        </article>
                                    </Reveal>
                                ))}
                            </div>

                            {programs.last_page > 1 && (
                                <Pagination
                                    current={programs.current_page}
                                    last={programs.last_page}
                                    from={programs.from}
                                    to={programs.to}
                                    total={programs.total}
                                    label="program studi"
                                    onChange={(page) =>
                                        goToPage("prodi_page", "programs", page)
                                    }
                                />
                            )}
                        </div>
                    </section>
                )}

                {/* ============ KEGIATAN ============ */}
                <ActivityGallery photos={heroPhotos} />

                {/* ============ LAYANAN ============ */}
                {services.data.length > 0 && (
                    <section
                        id="layanan"
                        className={`bg-slate-50 dark:bg-slate-950 ${sectionCls}`}
                    >
                        <div className={wrapCls}>
                            <SectionHeading
                                title="Layanan fakultas"
                                text="Urusan akademik dan fasilitas yang bisa kamu akses kapan saja."
                            />

                            <div className="mt-8 grid gap-5 sm:mt-10 sm:grid-cols-2 lg:grid-cols-3">
                                {services.data.map((s, i) => {
                                    const Icon = ICONS[s.icon] ?? Building2;

                                    return (
                                        <Reveal
                                            key={s.id}
                                            delay={stagger(i)}
                                            className="h-full"
                                        >
                                            <article
                                                className={`${cardCls} flex h-full flex-col p-5 sm:p-6`}
                                            >
                                                <span className="grid h-12 w-12 place-items-center rounded-xl bg-indigo-50 dark:bg-indigo-500/15 text-indigo-700 dark:text-indigo-300">
                                                    <Icon className="h-6 w-6" />
                                                </span>
                                                <h3 className="mt-4 text-lg font-bold text-indigo-950 dark:text-white">
                                                    {s.title}
                                                </h3>
                                                <RichText
                                                    content={s.description}
                                                    className="mt-2 flex-1 dark:[&_div]:text-slate-300! dark:[&_p]:text-slate-300! dark:[&_li]:text-slate-300! dark:[&_strong]:text-white!"
                                                />
                                                <ServiceLink url={s.url} />
                                            </article>
                                        </Reveal>
                                    );
                                })}
                            </div>

                            <Pagination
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
                )}

                {/* ============ INFORMASI TERBARU ============ */}
                {news.length > 0 && (
                    <section
                        id="berita"
                        className={`bg-white dark:bg-slate-900 ${sectionCls}`}
                    >
                        <div className={wrapCls}>
                            <SectionHeading
                                title="Informasi terbaru"
                                text="Kabar prestasi, kegiatan, dan kerja sama dari fakultas."
                                action={{
                                    href: "/berita",
                                    label: "Semua berita",
                                }}
                            />

                            <div className="mt-8 grid gap-5 sm:mt-10 sm:grid-cols-2 lg:grid-cols-3">
                                {news.map((n, i) => (
                                    <Reveal
                                        key={n.id}
                                        delay={stagger(i)}
                                        className="h-full"
                                    >
                                        <Link
                                            href={`/berita/${n.slug}`}
                                            className={`${cardCls} group flex h-full flex-col overflow-hidden`}
                                        >
                                            <div className="relative aspect-video w-full overflow-hidden bg-indigo-50 dark:bg-indigo-500/15">
                                                <NewsImage
                                                    src={
                                                        n.image
                                                            ? storageUrl(
                                                                  n.image,
                                                              )
                                                            : n.youtube_id
                                                              ? `https://i.ytimg.com/vi/${n.youtube_id}/hqdefault.jpg`
                                                              : null
                                                    }
                                                    alt={n.title}
                                                    className="absolute inset-0 h-full w-full object-cover transition duration-700 group-hover:scale-105"
                                                />
                                                {n.youtube_id && (
                                                    <span
                                                        title="Berita berisi video"
                                                        className="absolute right-3 bottom-3 grid h-9 w-9 place-items-center rounded-full bg-black/70 text-white"
                                                    >
                                                        <Play className="h-4 w-4 fill-current" />
                                                    </span>
                                                )}
                                            </div>

                                            <div className="flex flex-1 flex-col p-5">
                                                <p className="flex flex-wrap items-center gap-x-2 text-xs font-semibold text-slate-500 dark:text-slate-400">
                                                    {n.category && (
                                                        <span className="text-indigo-700 dark:text-indigo-300">
                                                            {n.category}
                                                        </span>
                                                    )}
                                                    {n.category &&
                                                        n.published_at && (
                                                            <span aria-hidden>
                                                                •
                                                            </span>
                                                        )}
                                                    {n.published_at && (
                                                        <span className="inline-flex items-center gap-1">
                                                            <Calendar className="h-3.5 w-3.5" />
                                                            {formatDate(
                                                                n.published_at,
                                                            )}
                                                        </span>
                                                    )}
                                                </p>
                                                <h3 className="mt-2 line-clamp-2 text-lg leading-snug font-bold break-words text-indigo-950 dark:text-white transition group-hover:text-indigo-700 dark:group-hover:text-indigo-300">
                                                    {n.title}
                                                </h3>
                                                <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                                                    {n.excerpt}
                                                </p>
                                            </div>
                                        </Link>
                                    </Reveal>
                                ))}
                            </div>
                        </div>
                    </section>
                )}

                {/* ============ KATA ALUMNI ============ */}
                {alumni.length > 0 && (
                    <section
                        id="alumni"
                        className={`bg-slate-50 dark:bg-slate-950 ${sectionCls}`}
                    >
                        <div className={wrapCls}>
                            <SectionHeading
                                title="Kata alumni"
                                text="Cerita lulusan yang sudah bekerja dan berwirausaha."
                            />

                            <div className="relative">
                                {/* HP: geser ke samping. Tablet: 2 kolom. Desktop: 3 kolom. */}
                                <div
                                    key={alumniCurrent}
                                    className="mt-8 flex snap-x snap-mandatory gap-4 overflow-x-auto pb-2 [scrollbar-width:none] sm:mt-10 sm:grid sm:grid-cols-2 sm:gap-5 sm:overflow-visible sm:pb-0 lg:grid-cols-3 [&::-webkit-scrollbar]:hidden"
                                >
                                    {alumni.map((t, i) => (
                                        <Reveal
                                            key={t.id}
                                            delay={stagger(i)}
                                            className={`min-w-0 shrink-0 snap-start sm:w-auto ${
                                                alumni.length > 1
                                                    ? "w-[85%]"
                                                    : "w-full"
                                            }`}
                                        >
                                            <figure
                                                className={`${cardCls} flex h-full flex-col p-5 sm:p-6`}
                                            >
                                                <Quote className="h-7 w-7 shrink-0 text-teal-500" />
                                                <blockquote className="mt-4 flex-1">
                                                    <ClampText
                                                        text={renderQuote(
                                                            t.quote,
                                                        )}
                                                        lines={4}
                                                        textClassName="leading-relaxed break-words whitespace-pre-line text-slate-700 dark:text-slate-200"
                                                        buttonClassName="text-indigo-700 dark:text-indigo-300 hover:text-indigo-900 dark:hover:text-white"
                                                    />
                                                </blockquote>
                                                <figcaption className="mt-5 flex items-center gap-3 border-t border-slate-100 dark:border-white/10 pt-4">
                                                    <Avatar
                                                        src={t.photo}
                                                        name={t.name}
                                                        className="h-12 w-12 shrink-0 rounded-full bg-indigo-100 dark:bg-indigo-500/20 ring-4 ring-indigo-50 dark:ring-white/10"
                                                    />
                                                    <div className="min-w-0">
                                                        <p className="font-bold break-words text-indigo-950 dark:text-white">
                                                            {t.name}
                                                        </p>
                                                        <p className="text-sm break-words text-slate-500 dark:text-slate-400">
                                                            {[t.job, t.company]
                                                                .filter(Boolean)
                                                                .join(", ")}
                                                        </p>
                                                        <p className="text-sm break-words text-slate-500 dark:text-slate-400">
                                                            {t.batch}
                                                        </p>
                                                    </div>
                                                </figcaption>
                                            </figure>
                                        </Reveal>
                                    ))}
                                </div>

                                {/* HP: tombol di bawah kartu. Tablet/desktop: di sisi kiri dan kanan. */}
                                {alumniLast > 1 && (
                                    <nav
                                        aria-label="Halaman kata alumni"
                                        className="mt-6 flex items-center justify-center gap-4"
                                    >
                                        <button
                                            type="button"
                                            aria-label="Alumni sebelumnya"
                                            disabled={alumniCurrent <= 1}
                                            onClick={() =>
                                                goToAlumni(alumniCurrent - 1)
                                            }
                                            className={`${arrowCls} sm:absolute sm:top-1/2 sm:-left-5 sm:-translate-y-1/2`}
                                        >
                                            <ChevronLeft className="h-5 w-5" />
                                        </button>
                                        <span
                                            aria-live="polite"
                                            className="text-sm text-slate-500 dark:text-slate-400 tabular-nums"
                                        >
                                            {formatNumber(alumniCurrent)} /{" "}
                                            {formatNumber(alumniLast)}
                                        </span>
                                        <button
                                            type="button"
                                            aria-label="Alumni berikutnya"
                                            disabled={
                                                alumniCurrent >= alumniLast
                                            }
                                            onClick={() =>
                                                goToAlumni(alumniCurrent + 1)
                                            }
                                            className={`${arrowCls} sm:absolute sm:top-1/2 sm:-right-5 sm:-translate-y-1/2`}
                                        >
                                            <ChevronRight className="h-5 w-5" />
                                        </button>
                                    </nav>
                                )}
                            </div>
                        </div>
                    </section>
                )}

                {/* ============ LOKASI & KONTAK ============ */}
                <section
                    id="lokasi"
                    className={`bg-white dark:bg-slate-900 ${sectionCls}`}
                >
                    <div className={wrapCls}>
                        <SectionHeading
                            title="Lokasi kampus"
                            text="Kunjungi kami langsung atau hubungi untuk informasi lebih lanjut."
                        />

                        <div className="mt-8 grid gap-6 sm:mt-10 lg:grid-cols-5 lg:items-stretch lg:gap-8">
                            <Reveal className="w-full lg:col-span-2">
                                <div className="flex h-full flex-col gap-5 rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-white/[0.04] p-5 shadow-sm sm:p-6 lg:p-7">
                                    {[
                                        {
                                            icon: MapPin,
                                            label: "Alamat",
                                            tone: "bg-indigo-50 dark:bg-indigo-500/15 text-indigo-700 dark:text-indigo-300",
                                            body: (
                                                <>
                                                    <p className="mt-1 text-sm leading-relaxed break-words text-slate-600 dark:text-slate-300 sm:text-base">
                                                        {faculty.university}
                                                    </p>
                                                    <p className="text-sm leading-relaxed break-words text-slate-600 dark:text-slate-300 sm:text-base">
                                                        {faculty.address}
                                                    </p>
                                                </>
                                            ),
                                        },
                                        {
                                            icon: Mail,
                                            label: "Email",
                                            tone: "bg-teal-50 dark:bg-teal-500/15 text-teal-700 dark:text-teal-300",
                                            body: (
                                                <a
                                                    href={`mailto:${faculty.email}`}
                                                    className="mt-1 block text-sm leading-relaxed break-all text-slate-600 dark:text-slate-300 transition hover:text-indigo-700 dark:hover:text-indigo-300 sm:text-base"
                                                >
                                                    {faculty.email}
                                                </a>
                                            ),
                                        },
                                        {
                                            icon: Phone,
                                            label: "Telepon",
                                            tone: "bg-amber-50 dark:bg-amber-500/15 text-amber-700 dark:text-amber-300",
                                            body: (
                                                <p className="mt-1 text-sm leading-relaxed text-slate-600 dark:text-slate-300 sm:text-base">
                                                    {faculty.phone}
                                                </p>
                                            ),
                                        },
                                    ].map(
                                        ({ icon: Icon, label, tone, body }) => (
                                            <div
                                                key={label}
                                                className="flex items-start gap-3 sm:gap-4"
                                            >
                                                <span
                                                    className={`grid h-10 w-10 shrink-0 place-items-center rounded-xl sm:h-11 sm:w-11 ${tone}`}
                                                >
                                                    <Icon className="h-5 w-5" />
                                                </span>
                                                <div className="min-w-0">
                                                    <p className="font-bold text-indigo-950 dark:text-white">
                                                        {label}
                                                    </p>
                                                    {body}
                                                </div>
                                            </div>
                                        ),
                                    )}

                                    <a
                                        href={MAP_LINK}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="mt-auto inline-flex w-full items-center justify-center gap-2 rounded-xl bg-teal-500 px-5 py-3 text-sm font-semibold text-indigo-950 transition hover:bg-teal-400 sm:w-fit"
                                    >
                                        Buka di Google Maps
                                        <ArrowRight className="h-4 w-4" />
                                    </a>
                                </div>
                            </Reveal>

                            <Reveal
                                delay={150}
                                className="w-full lg:col-span-3"
                            >
                                <div className="w-full overflow-hidden rounded-2xl border border-slate-200 dark:border-white/10 bg-slate-100 dark:bg-white/10 shadow-sm">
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
        </div>
    );
}
