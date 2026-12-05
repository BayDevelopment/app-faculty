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

/** Gambar utama dulu; bila kosong, pakai thumbnail video YouTube. */
const coverOf = (item: News) =>
    item.image ||
    (item.youtube_id
        ? `https://i.ytimg.com/vi/${item.youtube_id}/hqdefault.jpg`
        : null);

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
            className="absolute inset-0 grid place-items-center bg-gradient-to-br from-indigo-100 to-teal-100 text-indigo-400"
        >
            <Newspaper className="h-10 w-10" strokeWidth={1.5} />
        </span>
    );
}

// Ukuran artikel di atas gaya bawaan RichText. Kartunya selalu putih,
// jadi warna mode gelap bawaan juga ditimpa.
const ARTICLE_CLASS = [
    "text-base leading-8",
    "[&_div]:text-slate-700! [&_p]:mb-5! [&_p]:text-slate-700! [&_li]:mb-2!",
    "[&_h1]:mt-10! [&_h1]:mb-4! [&_h1]:text-3xl! [&_h1]:text-indigo-950!",
    "[&_h2]:mt-10! [&_h2]:mb-4! [&_h2]:text-2xl! [&_h2]:text-indigo-950!",
    "[&_h3]:mt-8! [&_h3]:mb-3! [&_h3]:text-xl! [&_h3]:text-indigo-950!",
    "[&_h4]:text-indigo-950! [&_strong]:text-indigo-950!",
    "[&_a]:font-medium [&_a]:text-indigo-700!",
    "[&_blockquote]:my-6 [&_blockquote]:border-l-4! [&_blockquote]:border-indigo-300! [&_blockquote]:italic",
].join(" ");

/* ------------------------------------------------------------------ */
/* HEADING                                                            */
/* ------------------------------------------------------------------ */

function Heading({ title, text }: { title: string; text?: string }) {
    return (
        <Reveal className="mb-6">
            <h2 className="text-2xl font-bold tracking-tight text-indigo-950 sm:text-3xl">
                {title}
            </h2>

            {text && (
                <p className="mt-2 leading-relaxed text-slate-600">{text}</p>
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

    // Tanpa gambar: video jadi media utama di atas.
    // Ada gambar dan video: gambar di atas, video di dalam artikel.
    const videoAsHero = !news.image && Boolean(news.youtube_id);
    const videoInArticle = Boolean(news.image && news.youtube_id);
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
                            className="flex flex-wrap items-center gap-1.5 text-sm text-slate-500"
                        >
                            <Link
                                href="/#beranda"
                                className="transition hover:text-indigo-700"
                            >
                                Beranda
                            </Link>

                            <ChevronRight className="h-3.5 w-3.5" />

                            <Link
                                href="/berita"
                                className="transition hover:text-indigo-700"
                            >
                                Berita
                            </Link>

                            <ChevronRight className="h-3.5 w-3.5" />

                            <span className="line-clamp-1 max-w-[18rem] font-medium text-indigo-900 sm:max-w-md">
                                {news.title}
                            </span>
                        </nav>
                    </Reveal>

                    {/* Category */}
                    {news.category && (
                        <Reveal delay={100} className="mt-8">
                            <Link
                                href={`/berita?category=${encodeURIComponent(news.category)}`}
                                className="inline-flex items-center gap-2 rounded-lg bg-indigo-100 px-3 py-1.5 text-sm font-semibold text-indigo-700 transition hover:bg-indigo-200"
                            >
                                <Tag className="h-4 w-4" />
                                {news.category}
                            </Link>
                        </Reveal>
                    )}

                    {/* Title */}
                    <Reveal delay={180}>
                        <h1 className="mt-5 max-w-5xl text-4xl leading-[1.12] font-extrabold tracking-tight text-indigo-950 sm:text-5xl lg:text-6xl">
                            {news.title}
                        </h1>
                    </Reveal>

                    {/* Meta */}
                    <Reveal delay={260}>
                        <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-3 text-sm text-slate-500">
                            {news.published_at && (
                                <div className="flex items-center gap-2">
                                    <Calendar className="h-4 w-4 text-indigo-600" />

                                    <span>{formatDate(news.published_at)}</span>
                                </div>
                            )}

                            <div className="flex items-center gap-2">
                                <Clock className="h-4 w-4 text-indigo-600" />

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
                            className={`overflow-hidden rounded-2xl bg-gradient-to-br from-indigo-100 via-sky-100 to-teal-100 shadow-xl ring-1 shadow-indigo-900/10 ring-slate-200 sm:rounded-3xl ${
                                // video dibatasi lebarnya agar tidak terlalu tinggi di desktop
                                videoAsHero ? "mx-auto max-w-5xl" : ""
                            }`}
                        >
                            {videoAsHero ? (
                                <YoutubePlayer
                                    id={news.youtube_id!}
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
                                    <Newspaper className="h-20 w-20 text-indigo-300" />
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
                            <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:p-10">
                                {/* Lead */}
                                <div className="border-l-4 border-indigo-600 pl-5">
                                    <p className="text-lg leading-relaxed font-medium text-slate-700 sm:text-xl">
                                        {news.excerpt}
                                    </p>
                                </div>

                                {/* Isi dari database */}
                                <div className="mt-8">
                                    {content === "" ? (
                                        <p className="text-slate-500">
                                            Isi lengkap berita belum tersedia.
                                        </p>
                                    ) : (
                                        <RichText
                                            content={content}
                                            className={ARTICLE_CLASS}
                                        />
                                    )}
                                </div>

                                {/* Video pendukung */}
                                {videoInArticle && (
                                    <div className="mt-10 border-t border-slate-100 pt-8">
                                        <h2 className="mb-4 flex items-center gap-2 text-lg font-bold text-indigo-950">
                                            <Play className="h-4 w-4 fill-current text-indigo-600" />
                                            Video terkait
                                        </h2>

                                        <div className="overflow-hidden rounded-2xl ring-1 ring-slate-200">
                                            <YoutubePlayer
                                                id={news.youtube_id!}
                                                title={news.title}
                                            />
                                        </div>
                                    </div>
                                )}
                            </div>
                        </Reveal>

                        {/* Back */}
                        <Reveal delay={120} className="mt-8">
                            <Link
                                href="/berita"
                                className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-5 py-3 text-sm font-semibold text-slate-700 transition hover:border-indigo-300 hover:text-indigo-700"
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
                            <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
                                <h3 className="font-bold text-indigo-950">
                                    Informasi berita
                                </h3>

                                <div className="mt-5 space-y-4">
                                    <div className="flex gap-3">
                                        <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-indigo-100 text-indigo-700">
                                            <Tag className="h-5 w-5" />
                                        </span>

                                        <div>
                                            <p className="text-xs text-slate-500">
                                                Kategori
                                            </p>

                                            <p className="mt-0.5 font-semibold text-slate-800">
                                                {news.category ?? "—"}
                                            </p>
                                        </div>
                                    </div>

                                    {news.published_at && (
                                        <div className="flex gap-3">
                                            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-teal-100 text-teal-700">
                                                <Calendar className="h-5 w-5" />
                                            </span>

                                            <div>
                                                <p className="text-xs text-slate-500">
                                                    Dipublikasikan
                                                </p>

                                                <p className="mt-0.5 font-semibold text-slate-800">
                                                    {formatDate(
                                                        news.published_at,
                                                    )}
                                                </p>
                                            </div>
                                        </div>
                                    )}

                                    <div className="flex gap-3">
                                        <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-amber-100 text-amber-700">
                                            <Clock className="h-5 w-5" />
                                        </span>

                                        <div>
                                            <p className="text-xs text-slate-500">
                                                Waktu baca
                                            </p>

                                            <p className="mt-0.5 font-semibold text-slate-800">
                                                ± {readingTime} menit
                                            </p>
                                        </div>
                                    </div>
                                </div>

                                {/* Bagikan */}
                                <button
                                    type="button"
                                    onClick={handleShare}
                                    className="mt-6 flex w-full items-center justify-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm font-semibold text-slate-700 transition hover:border-indigo-300 hover:bg-indigo-50 hover:text-indigo-700"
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
                            <div className="rounded-3xl bg-gradient-to-b from-indigo-950 to-indigo-900 p-6 text-indigo-100">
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
                <section className="relative overflow-hidden bg-white py-16 lg:py-24">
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
                                    className="inline-flex items-center gap-2 text-sm font-semibold text-indigo-700 hover:text-indigo-900"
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
                                    className="group flex h-full flex-col overflow-hidden rounded-3xl bg-indigo-950"
                                >
                                    <div className="relative aspect-video w-full shrink-0 overflow-hidden">
                                        <NewsImage
                                            key={featuredRelated.id}
                                            src={coverOf(featuredRelated)}
                                            alt={featuredRelated.title}
                                            className="absolute inset-0 h-full w-full object-cover transition duration-700 group-hover:scale-105"
                                        />
                                        {featuredRelated.youtube_id && (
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
                                                className="group grid h-full grid-cols-[8rem_1fr] items-center gap-4 rounded-3xl border border-slate-200 bg-white p-3 transition hover:-translate-y-0.5 hover:border-indigo-200 hover:shadow-xl hover:shadow-indigo-900/5 sm:grid-cols-[13rem_1fr] sm:gap-5"
                                            >
                                                <div className="relative aspect-video overflow-hidden rounded-2xl bg-indigo-100">
                                                    <NewsImage
                                                        src={coverOf(item)}
                                                        alt={item.title}
                                                        className="h-full w-full object-cover transition duration-700 group-hover:scale-105"
                                                    />
                                                    {item.youtube_id && (
                                                        <VideoBadge />
                                                    )}
                                                </div>

                                                <div className="min-w-0 py-1 pr-2">
                                                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                                                        {item.category && (
                                                            <span className="rounded-lg bg-indigo-100 px-2 py-0.5 text-xs font-semibold text-indigo-700">
                                                                {item.category}
                                                            </span>
                                                        )}
                                                        {item.published_at && (
                                                            <span className="flex items-center gap-1 text-xs text-slate-500">
                                                                <Calendar className="h-3.5 w-3.5" />
                                                                {formatDate(
                                                                    item.published_at,
                                                                )}
                                                            </span>
                                                        )}
                                                    </div>

                                                    <h3 className="mt-2 line-clamp-3 leading-snug font-bold text-indigo-950 transition group-hover:text-indigo-700">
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
