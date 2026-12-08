import { Head, Link } from "@inertiajs/react";
import {
    ArrowLeft,
    ArrowRight,
    Calendar,
    Check,
    ChevronRight,
    Clock,
    Newspaper,
    Play,
    Share2,
    Tag,
} from "lucide-react";
import { useMemo, useState } from "react";
import RichText from "@/components/rich-text";
import Blob from "@/components/blob";
import Reveal from "@/components/reveal";
import PublicLayout from "@/layouts/public-layout";

/* ------------------------------------------------------------------ */
/* TYPES                                                              */
/* ------------------------------------------------------------------ */

type News = {
    id: number;
    slug: string;
    title: string;
    excerpt: string;
    category: string | null;
    image: string | null;
    youtube_id?: string | null;
    youtube_url?: string | null;
    published_at: string | null;
};

type NewsDetail = News & {
    content: string | null;
};

type Props = {
    news: NewsDetail;
    related?: News[];
};

/* ------------------------------------------------------------------ */
/* HELPERS                                                            */
/* ------------------------------------------------------------------ */

const formatDate = (date: string) =>
    new Date(date).toLocaleDateString("id-ID", {
        day: "numeric",
        month: "long",
        year: "numeric",
    });

// Buang tag HTML supaya hitungan kata akurat
const stripHtml = (value: string) =>
    value
        .replace(/<[^>]*>/g, " ")
        .replace(/&nbsp;/g, " ")
        .trim();

const getReadingTime = (text: string) => {
    const clean = stripHtml(text);
    const words = clean === "" ? 0 : clean.split(/\s+/).length;

    return Math.max(1, Math.ceil(words / 200));
};

/** ID video dari youtube_id, atau diambil dari youtube_url. */
const videoIdOf = (item: News) =>
    item.youtube_id ||
    item.youtube_url?.match(
        /(?:youtu\.be\/|[?&]v=|embed\/|shorts\/|live\/)([\w-]{11})/,
    )?.[1] ||
    null;

/** Gambar utama dulu; bila kosong, pakai thumbnail video YouTube. */
const coverOf = (item: News) => {
    const id = videoIdOf(item);

    return (
        item.image || (id ? `https://i.ytimg.com/vi/${id}/hqdefault.jpg` : null)
    );
};

/** Pemutar YouTube, selalu 16:9 mengikuti lebar induknya. */
function YoutubePlayer({ id, title }: { id: string; title: string }) {
    return (
        <div className="aspect-video w-full bg-black">
            <iframe
                key={id}
                src={`https://www.youtube-nocookie.com/embed/${id}?rel=0`}
                title={title}
                loading="lazy"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                referrerPolicy="strict-origin-when-cross-origin"
                allowFullScreen
                className="h-full w-full border-0"
            />
        </div>
    );
}

/** Penanda bahwa berita berisi video. */
function VideoBadge() {
    return (
        <span
            title="Berita berisi video"
            className="pointer-events-none absolute right-2 bottom-2 grid h-8 w-8 place-items-center rounded-full bg-black/70 text-white shadow-md backdrop-blur-sm"
        >
            <Play className="h-3.5 w-3.5 fill-current" />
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
                loading="lazy"
                onError={() => setFailed(true)}
                className={className}
            />
        );
    }

    return (
        <span
            role="img"
            aria-label={alt}
            className="absolute inset-0 grid place-items-center bg-gradient-to-br from-indigo-100 to-teal-100 text-indigo-400 dark:from-indigo-900 dark:to-slate-800 dark:text-teal-300"
        >
            <Newspaper className="h-10 w-10" strokeWidth={1.5} />
        </span>
    );
}

// Ukuran artikel di atas gaya bawaan RichText. Warna terang dan gelap
// keduanya ditimpa agar teks selalu terbaca.
const ARTICLE_CLASS = [
    "text-base leading-8",
    "[&_div]:text-slate-700! [&_p]:mb-5! [&_p]:text-slate-700! [&_li]:mb-2! [&_li]:text-slate-700!",
    "[&_h1]:mt-10! [&_h1]:mb-4! [&_h1]:text-3xl! [&_h1]:text-indigo-950!",
    "[&_h2]:mt-10! [&_h2]:mb-4! [&_h2]:text-2xl! [&_h2]:text-indigo-950!",
    "[&_h3]:mt-8! [&_h3]:mb-3! [&_h3]:text-xl! [&_h3]:text-indigo-950!",
    "[&_h4]:text-indigo-950! [&_strong]:text-indigo-950!",
    "[&_a]:font-medium [&_a]:text-indigo-700!",
    "[&_blockquote]:my-6 [&_blockquote]:border-l-4! [&_blockquote]:border-indigo-300! [&_blockquote]:italic",

    // Mode gelap
    "dark:[&_div]:text-slate-200! dark:[&_p]:text-slate-200! dark:[&_li]:text-slate-200!",
    "dark:[&_h1]:text-white! dark:[&_h2]:text-white! dark:[&_h3]:text-white!",
    "dark:[&_h4]:text-white! dark:[&_strong]:text-white!",
    "dark:[&_a]:text-teal-300!",
    "dark:[&_blockquote]:border-teal-400! dark:[&_blockquote]:text-slate-300!",
].join(" ");

/* ------------------------------------------------------------------ */
/* HEADING                                                            */
/* ------------------------------------------------------------------ */

function Heading({ title, text }: { title: string; text?: string }) {
    return (
        <Reveal className="mb-6">
            <h2 className="text-2xl font-bold tracking-tight text-indigo-950 sm:text-3xl dark:text-white">
                {title}
            </h2>

            {text && (
                <p className="mt-2 leading-relaxed text-slate-600 dark:text-slate-300">
                    {text}
                </p>
            )}
        </Reveal>
    );
}

/* ------------------------------------------------------------------ */
/* PAGE                                                               */
/* ------------------------------------------------------------------ */

export default function DetailBerita({ news, related = [] }: Props) {
    const [copied, setCopied] = useState(false);

    const content = news.content?.trim() ?? "";
    const [featuredRelated, ...otherRelated] = related;

    // Ada video: tampil di atas, foto pindah ke dalam artikel.
    const videoId = videoIdOf(news);
    const shareImage = coverOf(news);

    // Waktu baca dihitung dari isi berita (fallback ke excerpt)
    const readingTime = useMemo(
        () => getReadingTime(content !== "" ? content : news.excerpt),
        [content, news.excerpt],
    );

    const handleShare = async () => {
        const url = window.location.href;

        // Pakai share sheet bawaan perangkat kalau tersedia (HP)
        if (navigator.share) {
            try {
                await navigator.share({
                    title: news.title,
                    text: news.excerpt,
                    url,
                });

                return;
            } catch {
                // dibatalkan pengguna, lanjut ke salin tautan
            }
        }

        try {
            await navigator.clipboard.writeText(url);
            setCopied(true);
            setTimeout(() => setCopied(false), 2000);
        } catch {
            /* clipboard tidak tersedia */
        }
    };

    return (
        <PublicLayout>
            <Head title={news.title}>
                <meta name="description" content={news.excerpt} />
                <meta property="og:title" content={news.title} />
                <meta property="og:description" content={news.excerpt} />
                {shareImage && (
                    <meta property="og:image" content={shareImage} />
                )}
            </Head>

            {/* ====================================================== */}
            {/* HERO BERITA                                            */}
            {/* ====================================================== */}

            <section className="relative overflow-hidden">
                <Blob className="-top-24 -left-32 h-[26rem] w-[26rem] bg-gradient-to-br from-indigo-400/50 to-sky-300/40" />

                <Blob className="top-10 right-[-8rem] h-[28rem] w-[28rem] bg-gradient-to-br from-teal-300/50 to-emerald-200/40" />

                <Blob className="bottom-[-6rem] left-1/3 h-64 w-64 bg-gradient-to-br from-amber-200/60 to-orange-200/30" />

                <div className="relative mx-auto max-w-7xl px-4 pt-28 pb-20 sm:px-6 lg:px-8 lg:pt-32 lg:pb-24">
                    {/* Breadcrumb */}
                    <Reveal>
                        <nav
                            aria-label="Breadcrumb"
                            className="flex flex-wrap items-center gap-1.5 text-sm text-slate-500 dark:text-slate-300"
                        >
                            <Link
                                href="/#beranda"
                                className="transition hover:text-indigo-700 dark:hover:text-teal-300"
                            >
                                Beranda
                            </Link>

                            <ChevronRight className="h-3.5 w-3.5" />

                            <Link
                                href="/berita"
                                className="transition hover:text-indigo-700 dark:hover:text-teal-300"
                            >
                                Berita
                            </Link>

                            <ChevronRight className="h-3.5 w-3.5" />

                            <span className="line-clamp-1 max-w-[18rem] font-medium text-indigo-900 sm:max-w-md dark:text-white">
                                {news.title}
                            </span>
                        </nav>
                    </Reveal>

                    {/* Category */}
                    {news.category && (
                        <Reveal delay={100} className="mt-8">
                            <Link
                                href={`/berita?category=${encodeURIComponent(news.category)}`}
                                className="inline-flex items-center gap-2 rounded-lg bg-indigo-100 px-3 py-1.5 text-sm font-semibold text-indigo-700 transition hover:bg-indigo-200 dark:bg-white/10 dark:text-teal-300 dark:hover:bg-white/20"
                            >
                                <Tag className="h-4 w-4" />
                                {news.category}
                            </Link>
                        </Reveal>
                    )}

                    {/* Title */}
                    <Reveal delay={180}>
                        <h1 className="mt-5 max-w-5xl text-4xl leading-[1.12] font-extrabold tracking-tight text-indigo-950 sm:text-5xl lg:text-6xl dark:text-white">
                            {news.title}
                        </h1>
                    </Reveal>

                    {/* Meta */}
                    <Reveal delay={260}>
                        <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-3 text-sm text-slate-500 dark:text-slate-300">
                            {news.published_at && (
                                <div className="flex items-center gap-2">
                                    <Calendar className="h-4 w-4 text-indigo-600 dark:text-teal-300" />

                                    <span>{formatDate(news.published_at)}</span>
                                </div>
                            )}

                            <div className="flex items-center gap-2">
                                <Clock className="h-4 w-4 text-indigo-600 dark:text-teal-300" />

                                <span>± {readingTime} menit baca</span>
                            </div>
                        </div>
                    </Reveal>
                </div>
            </section>

            {/* ====================================================== */}
            {/* MEDIA UTAMA (GAMBAR / VIDEO)                           */}
            {/* ====================================================== */}

            <section className="relative z-10 -mt-4 pb-16">
                <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
                    <Reveal delay={320}>
                        <div
                            className={`overflow-hidden rounded-2xl bg-gradient-to-br from-indigo-100 via-sky-100 to-teal-100 shadow-xl ring-1 shadow-indigo-900/10 ring-slate-200 sm:rounded-3xl dark:from-indigo-900 dark:via-slate-800 dark:to-slate-900 dark:ring-white/10 ${
                                // video dibatasi lebarnya agar tidak terlalu tinggi di desktop
                                videoId ? "mx-auto max-w-5xl" : ""
                            }`}
                        >
                            {videoId ? (
                                <YoutubePlayer
                                    id={videoId}
                                    title={news.title}
                                />
                            ) : news.image ? (
                                <img
                                    src={news.image}
                                    alt={news.title}
                                    className="aspect-[16/9] w-full object-cover"
                                />
                            ) : (
                                <div className="flex aspect-[16/9] w-full items-center justify-center">
                                    <Newspaper className="h-20 w-20 text-indigo-300 dark:text-teal-300" />
                                </div>
                            )}
                        </div>
                    </Reveal>
                </div>
            </section>

            {/* ====================================================== */}
            {/* ISI BERITA                                             */}
            {/* ====================================================== */}

            <section className="relative overflow-hidden pb-20 lg:pb-28">
                <Blob className="top-20 -left-32 h-96 w-96 bg-gradient-to-br from-sky-200/40 to-indigo-200/30" />

                <div className="relative mx-auto grid max-w-7xl gap-12 px-4 sm:px-6 lg:grid-cols-3 lg:px-8">
                    {/* =============================== */}
                    {/* ARTIKEL                         */}
                    {/* =============================== */}

                    <article className="min-w-0 lg:col-span-2">
                        <Reveal>
                            <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:p-10 dark:border-white/10 dark:bg-slate-900">
                                {/* Lead */}
                                <div className="border-l-4 border-indigo-600 pl-5 dark:border-teal-400">
                                    <p className="text-lg leading-relaxed font-medium text-slate-700 sm:text-xl dark:text-slate-100">
                                        {news.excerpt}
                                    </p>
                                </div>

                                {/* Isi dari database */}
                                <div className="mt-8">
                                    {content === "" ? (
                                        <p className="text-slate-500 dark:text-slate-400">
                                            Isi lengkap berita belum tersedia.
                                        </p>
                                    ) : (
                                        <RichText
                                            content={content}
                                            className={ARTICLE_CLASS}
                                        />
                                    )}
                                </div>

                                {/* Foto berita (posisi atas dipakai video) */}
                                {videoId && news.image && (
                                    <img
                                        src={news.image}
                                        alt={news.title}
                                        loading="lazy"
                                        className="mt-10 w-full rounded-2xl ring-1 ring-slate-200 dark:ring-white/10"
                                    />
                                )}
                            </div>
                        </Reveal>

                        {/* Back */}
                        <Reveal delay={120} className="mt-8">
                            <Link
                                href="/berita"
                                className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-5 py-3 text-sm font-semibold text-slate-700 transition hover:border-indigo-300 hover:text-indigo-700 dark:border-white/15 dark:bg-slate-900 dark:text-slate-200 dark:hover:border-teal-400 dark:hover:text-teal-300"
                            >
                                <ArrowLeft className="h-4 w-4" />
                                Kembali ke berita
                            </Link>
                        </Reveal>
                    </article>

                    {/* =============================== */}
                    {/* SIDEBAR                         */}
                    {/* =============================== */}

                    <aside className="space-y-6 self-start lg:sticky lg:top-24">
                        {/* Info berita */}
                        <Reveal>
                            <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm dark:border-white/10 dark:bg-slate-900">
                                <h3 className="font-bold text-indigo-950 dark:text-white">
                                    Informasi berita
                                </h3>

                                <div className="mt-5 space-y-4">
                                    <div className="flex gap-3">
                                        <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-indigo-100 text-indigo-700 dark:bg-white/10 dark:text-indigo-200">
                                            <Tag className="h-5 w-5" />
                                        </span>

                                        <div>
                                            <p className="text-xs text-slate-500 dark:text-slate-400">
                                                Kategori
                                            </p>

                                            <p className="mt-0.5 font-semibold text-slate-800 dark:text-slate-100">
                                                {news.category ?? "—"}
                                            </p>
                                        </div>
                                    </div>

                                    {news.published_at && (
                                        <div className="flex gap-3">
                                            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-teal-100 text-teal-700 dark:bg-white/10 dark:text-teal-300">
                                                <Calendar className="h-5 w-5" />
                                            </span>

                                            <div>
                                                <p className="text-xs text-slate-500 dark:text-slate-400">
                                                    Dipublikasikan
                                                </p>

                                                <p className="mt-0.5 font-semibold text-slate-800 dark:text-slate-100">
                                                    {formatDate(
                                                        news.published_at,
                                                    )}
                                                </p>
                                            </div>
                                        </div>
                                    )}

                                    <div className="flex gap-3">
                                        <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-amber-100 text-amber-700 dark:bg-white/10 dark:text-amber-300">
                                            <Clock className="h-5 w-5" />
                                        </span>

                                        <div>
                                            <p className="text-xs text-slate-500 dark:text-slate-400">
                                                Waktu baca
                                            </p>

                                            <p className="mt-0.5 font-semibold text-slate-800 dark:text-slate-100">
                                                ± {readingTime} menit
                                            </p>
                                        </div>
                                    </div>
                                </div>

                                {/* Bagikan */}
                                <button
                                    type="button"
                                    onClick={handleShare}
                                    className="mt-6 flex w-full items-center justify-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm font-semibold text-slate-700 transition hover:border-indigo-300 hover:bg-indigo-50 hover:text-indigo-700 dark:border-white/10 dark:bg-white/5 dark:text-slate-200 dark:hover:border-teal-400 dark:hover:bg-white/10 dark:hover:text-teal-300"
                                >
                                    {copied ? (
                                        <>
                                            <Check className="h-4 w-4" />
                                            Tautan disalin
                                        </>
                                    ) : (
                                        <>
                                            <Share2 className="h-4 w-4" />
                                            Bagikan berita
                                        </>
                                    )}
                                </button>
                            </div>
                        </Reveal>

                        {/* CTA */}
                        <Reveal delay={120}>
                            <div className="rounded-3xl bg-gradient-to-b from-indigo-950 to-indigo-900 p-6 text-indigo-100 dark:border dark:border-white/10">
                                <div className="grid h-12 w-12 place-items-center rounded-2xl bg-white/10">
                                    <Newspaper className="h-6 w-6 text-teal-300" />
                                </div>

                                <h3 className="mt-5 text-lg font-bold text-white">
                                    Temukan berita lainnya
                                </h3>

                                <p className="mt-2 text-sm leading-relaxed text-indigo-200">
                                    Lihat berbagai informasi terbaru, kegiatan,
                                    prestasi, dan kerja sama fakultas.
                                </p>

                                <Link
                                    href="/berita"
                                    className="mt-6 flex items-center justify-center gap-2 rounded-xl bg-white px-4 py-3 text-sm font-semibold text-indigo-900 transition hover:bg-teal-300 hover:text-indigo-950"
                                >
                                    Semua berita
                                    <ArrowRight className="h-4 w-4" />
                                </Link>
                            </div>
                        </Reveal>
                    </aside>
                </div>
            </section>

            {/* ====================================================== */}
            {/* BERITA LAINNYA                                         */}
            {/* ====================================================== */}

            {featuredRelated && (
                <section className="relative overflow-hidden bg-white py-16 lg:py-24 dark:bg-slate-950">
                    <Blob className="top-0 -right-24 h-80 w-80 bg-gradient-to-br from-sky-200/60 to-indigo-200/40" />

                    <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
                        <div className="flex flex-wrap items-end justify-between gap-4">
                            <Heading
                                title="Berita lainnya"
                                text="Baca informasi dan kabar terbaru lainnya."
                            />

                            <Reveal delay={120} className="mb-6">
                                <Link
                                    href="/berita"
                                    className="inline-flex items-center gap-2 text-sm font-semibold text-indigo-700 hover:text-indigo-900 dark:text-teal-300 dark:hover:text-white"
                                >
                                    Semua berita
                                    <ArrowRight className="h-4 w-4" />
                                </Link>
                            </Reveal>
                        </div>

                        <div className="grid gap-6 lg:grid-cols-12">
                            {/* Berita utama: gambar penuh dengan teks di bawahnya */}
                            <Reveal className="lg:col-span-7">
                                <Link
                                    href={`/berita/${featuredRelated.slug}`}
                                    className="group flex h-full flex-col overflow-hidden rounded-3xl bg-indigo-950 dark:border dark:border-white/10"
                                >
                                    <div className="relative aspect-video w-full shrink-0 overflow-hidden">
                                        <NewsImage
                                            key={featuredRelated.id}
                                            src={coverOf(featuredRelated)}
                                            alt={featuredRelated.title}
                                            className="absolute inset-0 h-full w-full object-cover transition duration-700 group-hover:scale-105"
                                        />
                                        {videoIdOf(featuredRelated) && (
                                            <VideoBadge />
                                        )}
                                    </div>

                                    <div className="p-6 sm:p-8">
                                        <div className="flex flex-wrap items-center gap-3">
                                            {featuredRelated.category && (
                                                <span className="rounded-lg bg-teal-300 px-2.5 py-1 text-sm font-semibold text-indigo-950">
                                                    {featuredRelated.category}
                                                </span>
                                            )}
                                            {featuredRelated.published_at && (
                                                <span className="flex items-center gap-1.5 text-sm text-indigo-100">
                                                    <Calendar className="h-4 w-4" />
                                                    {formatDate(
                                                        featuredRelated.published_at,
                                                    )}
                                                </span>
                                            )}
                                        </div>

                                        <h3 className="mt-4 text-2xl leading-snug font-bold text-white sm:text-3xl">
                                            {featuredRelated.title}
                                        </h3>
                                        <p className="mt-3 line-clamp-2 max-w-2xl leading-relaxed text-indigo-100">
                                            {featuredRelated.excerpt}
                                        </p>

                                        <span className="mt-6 inline-flex items-center gap-2 text-sm font-semibold text-white">
                                            Baca selengkapnya
                                            <ArrowRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-1" />
                                        </span>
                                    </div>
                                </Link>
                            </Reveal>

                            {/* Berita lainnya */}
                            {otherRelated.length > 0 && (
                                <div className="flex flex-col gap-4 lg:col-span-5">
                                    {otherRelated.map((item, index) => (
                                        <Reveal
                                            key={item.id}
                                            delay={index * 110}
                                            className="flex-1"
                                        >
                                            <Link
                                                href={`/berita/${item.slug}`}
                                                className="group grid h-full grid-cols-[8rem_1fr] items-center gap-4 rounded-3xl border border-slate-200 bg-white p-3 transition hover:-translate-y-0.5 hover:border-indigo-200 hover:shadow-xl hover:shadow-indigo-900/5 sm:grid-cols-[13rem_1fr] sm:gap-5 dark:border-white/10 dark:bg-slate-900 dark:hover:border-teal-400/50"
                                            >
                                                <div className="relative aspect-video overflow-hidden rounded-2xl bg-indigo-100 dark:bg-slate-800">
                                                    <NewsImage
                                                        src={coverOf(item)}
                                                        alt={item.title}
                                                        className="h-full w-full object-cover transition duration-700 group-hover:scale-105"
                                                    />
                                                    {videoIdOf(item) && (
                                                        <VideoBadge />
                                                    )}
                                                </div>

                                                <div className="min-w-0 py-1 pr-2">
                                                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                                                        {item.category && (
                                                            <span className="rounded-lg bg-indigo-100 px-2 py-0.5 text-xs font-semibold text-indigo-700 dark:bg-white/10 dark:text-teal-300">
                                                                {item.category}
                                                            </span>
                                                        )}
                                                        {item.published_at && (
                                                            <span className="flex items-center gap-1 text-xs text-slate-500 dark:text-slate-400">
                                                                <Calendar className="h-3.5 w-3.5" />
                                                                {formatDate(
                                                                    item.published_at,
                                                                )}
                                                            </span>
                                                        )}
                                                    </div>

                                                    <h3 className="mt-2 line-clamp-3 leading-snug font-bold text-indigo-950 transition group-hover:text-indigo-700 dark:text-white dark:group-hover:text-teal-300">
                                                        {item.title}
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
        </PublicLayout>
    );
}
