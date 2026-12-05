import { Head, Link, usePage } from "@inertiajs/react";
import {
    ArrowRight,
    CheckCircle2,
    ExternalLink,
    GraduationCap,
    Handshake,
    MessageSquareQuote,
    Newspaper,
    Quote,
    ShieldAlert,
    ShieldCheck,
    Users,
    type LucideIcon,
} from "lucide-react";
import type { ReactNode } from "react";

import Reveal from "@/components/reveal";
import { dashboard } from "@/routes";

/* ------------------------------------------------------------------ */
/* TYPES                                                              */
/* ------------------------------------------------------------------ */

type Total = {
    total: number;
    active: number;
};

type Props = {
    faculty: {
        id: number;
        name: string;
        university: string;
        tagline: string;
        email: string;
        phone: string;
        updated_at: string;
    } | null;

    counts: {
        programs: Total;
        services: Total;
        news: {
            total: number;
            published: number;
            draft: number;
        };
        testimonials: Total;
        stats: Total;
        students: number;
    };

    programCompleteness: {
        complete: number;
        total: number;
        incomplete: {
            id: number;
            name: string;
            degree: string;
        }[];
    };

    programsByDegree: {
        degree: string;
        total: number;
        students: number | null;
    }[];

    programsByAccreditation: {
        accreditation: string;
        total: number;
    }[];

    newsByCategory: {
        category: string;
        total: number;
    }[];

    latestNews: {
        id: number;
        title: string;
        category: string;
        is_published: boolean;
        published_at: string | null;
        created_at: string;
    }[];

    latestTestimonials: {
        id: number;
        name: string;
        batch: string;
        job: string;
        company: string;
        quote: string;
        photo: string | null;
    }[];

    stats: {
        id: number;
        label: string;
        value: number;
        suffix: string | null;
    }[];

    security: {
        twoFactorEnabled: boolean;
        emailVerified: boolean;
    };

    trends: {
        programs: number[];
        services: number[];
        news: number[];
        testimonials: number[];
        studentsByProgram: {
            name: string;
            value: number;
        }[];
    };
};

/* ------------------------------------------------------------------ */
/* STYLE                                                              */
/* ------------------------------------------------------------------ */

/* Kartu datar: garis tipis, sudut kecil, bayangan nyaris tak terlihat. */
const card =
    "rounded-lg border border-slate-200 bg-white shadow-sm dark:border-white/10 dark:bg-slate-900 dark:shadow-none";

const divider = "border-slate-200 dark:border-white/10";

const muted = "text-sm text-slate-500 dark:text-slate-400";

const heading =
    "text-base font-semibold tracking-tight text-slate-900 dark:text-white";

const body = "text-slate-600 dark:text-slate-300";

const subHeading = "text-sm font-medium text-slate-500 dark:text-slate-400";

const linkCls =
    "inline-flex items-center gap-1.5 text-sm font-medium text-indigo-700 transition hover:text-indigo-900 dark:text-indigo-300 dark:hover:text-white";

const nf = new Intl.NumberFormat("id-ID");

const tones = {
    indigo: {
        icon: "bg-indigo-50 text-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-300",
        line: "text-indigo-600 dark:text-indigo-400",
    },
    teal: {
        icon: "bg-teal-50 text-teal-700 dark:bg-teal-500/15 dark:text-teal-300",
        line: "text-teal-600 dark:text-teal-400",
    },
    amber: {
        icon: "bg-amber-50 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300",
        line: "text-amber-500 dark:text-amber-400",
    },
} as const;

type Tone = keyof typeof tones;

/* ------------------------------------------------------------------ */
/* HELPERS                                                            */
/* ------------------------------------------------------------------ */

const formatDate = (iso: string | null) =>
    iso
        ? new Date(iso).toLocaleDateString("id-ID", {
              day: "numeric",
              month: "short",
              year: "numeric",
          })
        : "-";

const greeting = () => {
    const hour = new Date().getHours();

    if (hour < 11) return "pagi";
    if (hour < 15) return "siang";
    if (hour < 18) return "sore";

    return "malam";
};

const hideBroken = (e: React.SyntheticEvent<HTMLImageElement>) => {
    e.currentTarget.style.display = "none";
};

/* ------------------------------------------------------------------ */
/* SPARKLINE                                                          */
/* ------------------------------------------------------------------ */

function Sparkline({ data, tone }: { data: number[]; tone: Tone }) {
    if (data.length < 2) {
        return <div className="h-10 rounded-md bg-slate-100 dark:bg-white/5" />;
    }

    const width = 140;
    const height = 42;
    const padding = 3;

    const max = Math.max(...data);
    const min = Math.min(...data);
    const range = max - min;

    const points = data.map((value, index) => {
        const x = padding + (index / (data.length - 1)) * (width - padding * 2);

        const y =
            range === 0
                ? height / 2
                : height -
                  padding -
                  ((value - min) / range) * (height - padding * 2);

        return [x, y] as const;
    });

    const line = points.map(([x, y]) => `${x},${y}`).join(" ");

    const area = `${padding},${height} ${line} ${width - padding},${height}`;

    const [lastX, lastY] = points[points.length - 1];

    return (
        <svg
            viewBox={`0 0 ${width} ${height}`}
            className={`h-10 w-full ${tones[tone].line}`}
            preserveAspectRatio="none"
            role="img"
            aria-label="Tren data"
        >
            <polygon points={area} fill="currentColor" opacity="0.08" />

            <polyline
                points={line}
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                vectorEffect="non-scaling-stroke"
            />

            <circle cx={lastX} cy={lastY} r="2.5" fill="currentColor" />
        </svg>
    );
}

/* ------------------------------------------------------------------ */
/* MINI BAR                                                           */
/* ------------------------------------------------------------------ */

function MiniBars({
    data,
    tone,
}: {
    data: {
        name: string;
        value: number;
    }[];
    tone: Tone;
}) {
    const max = Math.max(1, ...data.map((item) => item.value));

    return (
        <div
            className={`flex h-10 items-end gap-1 ${tones[tone].line}`}
            role="img"
            aria-label="Distribusi mahasiswa"
        >
            {data.slice(0, 12).map((item) => (
                <div
                    key={item.name}
                    title={`${item.name}: ${nf.format(item.value)}`}
                    className="flex-1 rounded-sm bg-current opacity-40 transition-opacity duration-200 hover:opacity-100"
                    style={{
                        height: `${Math.max(10, (item.value / max) * 100)}%`,
                    }}
                />
            ))}
        </div>
    );
}

/* ------------------------------------------------------------------ */
/* PROGRESS RING                                                      */
/* ------------------------------------------------------------------ */

function Ring({ value }: { value: number }) {
    const size = 112;
    const stroke = 8;
    const radius = (size - stroke) / 2;
    const circumference = 2 * Math.PI * radius;
    const offset = circumference * (1 - value / 100);

    return (
        <svg
            width={size}
            height={size}
            viewBox={`0 0 ${size} ${size}`}
            className="shrink-0 -rotate-90"
            role="img"
            aria-label={`Kelengkapan ${value}%`}
        >
            <circle
                cx={size / 2}
                cy={size / 2}
                r={radius}
                fill="none"
                strokeWidth={stroke}
                className="stroke-slate-100 dark:stroke-white/10"
            />
            <circle
                cx={size / 2}
                cy={size / 2}
                r={radius}
                fill="none"
                strokeWidth={stroke}
                strokeLinecap="round"
                strokeDasharray={circumference}
                strokeDashoffset={offset}
                className="stroke-indigo-600 transition-all duration-700 dark:stroke-indigo-400"
            />
        </svg>
    );
}

/* ------------------------------------------------------------------ */
/* KPI CARD                                                           */
/* ------------------------------------------------------------------ */

function MetricCard({
    label,
    value,
    hint,
    icon: Icon,
    tone,
    chart,
    delay,
}: {
    label: string;
    value: number;
    hint: string;
    icon: LucideIcon;
    tone: Tone;
    chart?: ReactNode;
    delay: number;
}) {
    return (
        <Reveal delay={delay} className="h-full">
            <article className={`${card} h-full p-5`}>
                <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                        <p className={subHeading}>{label}</p>
                        <p className="mt-2 text-3xl font-semibold tracking-tight text-slate-950 tabular-nums dark:text-white">
                            {nf.format(value)}
                        </p>
                    </div>

                    <span
                        className={`grid h-9 w-9 shrink-0 place-items-center rounded-md ${tones[tone].icon}`}
                    >
                        <Icon className="h-[18px] w-[18px]" />
                    </span>
                </div>

                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                    {hint}
                </p>

                {chart && <div className="mt-4">{chart}</div>}
            </article>
        </Reveal>
    );
}

/* ------------------------------------------------------------------ */
/* SECTION HEADING                                                     */
/* ------------------------------------------------------------------ */

function SectionHeading({
    title,
    description,
    action,
}: {
    title: string;
    description?: string;
    action?: ReactNode;
}) {
    return (
        <div className="flex items-start justify-between gap-4">
            <div>
                <h2 className={heading}>{title}</h2>

                {description && (
                    <p className={`mt-0.5 ${muted}`}>{description}</p>
                )}
            </div>

            {action}
        </div>
    );
}

/* ------------------------------------------------------------------ */
/* PILL                                                               */
/* ------------------------------------------------------------------ */

function Pill({
    children,
    tone = "indigo",
}: {
    children: ReactNode;
    tone?: "indigo" | "teal" | "amber";
}) {
    const styles = {
        indigo: "bg-indigo-50 text-indigo-700 dark:bg-indigo-500/10 dark:text-indigo-300",
        teal: "bg-teal-50 text-teal-700 dark:bg-teal-500/10 dark:text-teal-300",
        amber: "bg-amber-50 text-amber-700 dark:bg-amber-500/10 dark:text-amber-300",
    };

    return (
        <span
            className={`shrink-0 rounded-md px-2 py-0.5 text-xs font-medium ${styles[tone]}`}
        >
            {children}
        </span>
    );
}

/* ------------------------------------------------------------------ */
/* BAR ROW                                                             */
/* ------------------------------------------------------------------ */

function BarRow({
    label,
    value,
    max,
}: {
    label: string;
    value: number;
    max: number;
}) {
    const width = max ? Math.round((value / max) * 100) : 0;

    return (
        <div className="space-y-1.5">
            <div className="flex items-center justify-between gap-3">
                <span className={`truncate text-sm ${body}`}>{label}</span>

                <span className="text-sm font-semibold text-slate-900 tabular-nums dark:text-white">
                    {value}
                </span>
            </div>

            <div className="h-1.5 overflow-hidden rounded-sm bg-slate-100 dark:bg-white/10">
                <div
                    className="h-full rounded-sm bg-gradient-to-r from-indigo-700 to-indigo-500 transition-all duration-700 dark:from-indigo-500 dark:to-indigo-400"
                    style={{
                        width: `${width}%`,
                    }}
                />
            </div>
        </div>
    );
}

/* ------------------------------------------------------------------ */
/* AVATAR                                                             */
/* ------------------------------------------------------------------ */

function Avatar({ name, photo }: { name: string; photo: string | null }) {
    const initials = name
        .split(" ")
        .filter(Boolean)
        .slice(0, 2)
        .map((word) => word[0])
        .join("")
        .toUpperCase();

    if (photo) {
        return (
            <img
                src={photo}
                alt={name}
                onError={hideBroken}
                className="h-10 w-10 shrink-0 rounded-full object-cover ring-1 ring-slate-200 dark:ring-white/10"
            />
        );
    }

    return (
        <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-indigo-50 text-xs font-semibold text-indigo-700 ring-1 ring-indigo-100 dark:bg-indigo-500/15 dark:text-indigo-300 dark:ring-white/10">
            {initials}
        </span>
    );
}

/* ------------------------------------------------------------------ */
/* QUICK ACTION                                                        */
/* ------------------------------------------------------------------ */

function QuickAction({
    href,
    title,
    text,
    icon: Icon,
    tone,
}: {
    href: string;
    title: string;
    text: string;
    icon: LucideIcon;
    tone: Tone;
}) {
    return (
        <Link
            href={href}
            className="group flex items-center gap-3 rounded-md border border-slate-200 p-3.5 transition hover:border-indigo-300 hover:bg-slate-50 dark:border-white/10 dark:hover:border-indigo-400/40 dark:hover:bg-white/[0.04]"
        >
            <span
                className={`grid h-10 w-10 shrink-0 place-items-center rounded-md ${tones[tone].icon}`}
            >
                <Icon className="h-5 w-5" />
            </span>

            <span className="min-w-0 flex-1">
                <span className="block text-sm font-semibold text-slate-900 dark:text-white">
                    {title}
                </span>
                <span className="block truncate text-xs text-slate-500 dark:text-slate-400">
                    {text}
                </span>
            </span>

            <ArrowRight className="h-4 w-4 shrink-0 text-slate-400 transition group-hover:translate-x-0.5 group-hover:text-indigo-600 dark:group-hover:text-indigo-300" />
        </Link>
    );
}

/* ------------------------------------------------------------------ */
/* SECURITY ROW                                                        */
/* ------------------------------------------------------------------ */

function SecurityRow({
    ok,
    label,
    okText,
    badText,
}: {
    ok: boolean;
    label: string;
    okText: string;
    badText: string;
}) {
    return (
        <div
            className={`flex items-center justify-between gap-3 rounded-md border px-3 py-2.5 ${divider}`}
        >
            <span className="flex items-center gap-2 text-sm text-slate-700 dark:text-slate-200">
                {ok ? (
                    <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                ) : (
                    <ShieldAlert className="h-4 w-4 text-amber-500" />
                )}
                {label}
            </span>

            <span
                className={`text-xs font-medium ${
                    ok
                        ? "text-emerald-600 dark:text-emerald-400"
                        : "text-amber-600 dark:text-amber-400"
                }`}
            >
                {ok ? okText : badText}
            </span>
        </div>
    );
}

/* ------------------------------------------------------------------ */
/* PAGE                                                               */
/* ------------------------------------------------------------------ */

export default function Dashboard({
    faculty,
    counts,
    programCompleteness,
    programsByDegree,
    programsByAccreditation,
    newsByCategory,
    latestNews,
    latestTestimonials,
    stats,
    security,
    trends,
}: Props) {
    const { auth } = usePage<{
        auth?: {
            user?: {
                name?: string;
            };
        };
    }>().props;

    const firstName = auth?.user?.name?.split(" ")[0];

    const completion =
        programCompleteness.total > 0
            ? Math.round(
                  (programCompleteness.complete / programCompleteness.total) *
                      100,
              )
            : 0;

    const maxDegree = Math.max(
        0,
        ...programsByDegree.map((item) => item.total),
    );

    const maxCategory = Math.max(
        0,
        ...newsByCategory.map((item) => item.total),
    );

    const securityScore =
        (security.twoFactorEnabled ? 50 : 0) +
        (security.emailVerified ? 50 : 0);

    return (
        <>
            <Head title="Dashboard" />

            <div className="min-h-full bg-slate-50 dark:bg-slate-950">
                <div className="mx-auto max-w-[1600px] space-y-6 p-4 md:p-6 lg:p-8">
                    {/* ================================================== */}
                    {/* HEADER                                              */}
                    {/* ================================================== */}

                    <Reveal>
                        <section className="overflow-hidden rounded-lg bg-gradient-to-r from-indigo-700 to-indigo-500 text-white shadow-lg shadow-indigo-600/30">
                            <div className="grid lg:grid-cols-[1fr_300px]">
                                <div className="p-6 sm:p-8">
                                    <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-indigo-100">
                                        <span className="inline-flex items-center gap-2">
                                            <span className="h-2 w-2 rounded-full bg-teal-300 shadow-[0_0_10px_2px_rgba(94,234,212,0.85)]" />
                                            Sistem aktif
                                        </span>

                                        {faculty && (
                                            <span className="text-indigo-100/80">
                                                {faculty.university}
                                            </span>
                                        )}
                                    </p>

                                    <h1 className="mt-4 text-2xl font-semibold tracking-tight sm:text-3xl">
                                        Selamat {greeting()}
                                        {firstName ? `, ${firstName}` : ""}
                                    </h1>

                                    <p className="mt-3 max-w-2xl text-sm leading-relaxed text-white/90 sm:text-base">
                                        {faculty
                                            ? `Kelola dan pantau konten ${faculty.name} dari satu tempat. ${faculty.tagline}`
                                            : "Kelola seluruh konten website fakultas dari satu dashboard."}
                                    </p>

                                    <div className="mt-6 flex flex-wrap gap-3">
                                        <a
                                            href="/"
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            className="inline-flex items-center gap-2 rounded-md bg-white px-4 py-2 text-sm font-semibold text-indigo-950 transition hover:bg-indigo-50"
                                        >
                                            Lihat website
                                            <ExternalLink className="h-4 w-4" />
                                        </a>

                                        <Link
                                            href="/berita"
                                            className="inline-flex items-center gap-2 rounded-md border border-white/20 px-4 py-2 text-sm font-medium text-white transition hover:bg-white/10"
                                        >
                                            Kelola berita
                                            <ArrowRight className="h-4 w-4" />
                                        </Link>
                                    </div>
                                </div>

                                {/* ringkasan kelengkapan */}
                                <div className="hidden border-l border-white/15 bg-indigo-950/20 p-6 lg:block">
                                    <p className="text-sm text-indigo-100">
                                        Kelengkapan program
                                    </p>

                                    <p className="mt-2 text-4xl font-semibold tabular-nums">
                                        {completion}%
                                    </p>

                                    <div className="mt-3 h-1.5 overflow-hidden rounded-sm bg-white/10">
                                        <div
                                            className="h-full rounded-sm bg-teal-300"
                                            style={{
                                                width: `${completion}%`,
                                            }}
                                        />
                                    </div>

                                    <dl className="mt-6 grid grid-cols-2 gap-3">
                                        <div className="rounded-md bg-white/10 p-3">
                                            <dt className="text-xs text-indigo-100">
                                                Prodi aktif
                                            </dt>
                                            <dd className="mt-1 text-xl font-semibold tabular-nums">
                                                {counts.programs.active}
                                            </dd>
                                        </div>

                                        <div className="rounded-md bg-white/10 p-3">
                                            <dt className="text-xs text-indigo-100">
                                                Berita terbit
                                            </dt>
                                            <dd className="mt-1 text-xl font-semibold tabular-nums">
                                                {counts.news.published}
                                            </dd>
                                        </div>
                                    </dl>
                                </div>
                            </div>
                        </section>
                    </Reveal>

                    {/* ================================================== */}
                    {/* KPI                                                  */}
                    {/* ================================================== */}

                    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
                        <MetricCard
                            label="Program studi"
                            value={counts.programs.total}
                            hint={`${counts.programs.active} program aktif`}
                            icon={GraduationCap}
                            tone="indigo"
                            chart={
                                <Sparkline
                                    data={trends.programs}
                                    tone="indigo"
                                />
                            }
                            delay={0}
                        />

                        <MetricCard
                            label="Mahasiswa"
                            value={counts.students}
                            hint="Dari program aktif"
                            icon={Users}
                            tone="teal"
                            chart={
                                <MiniBars
                                    data={trends.studentsByProgram}
                                    tone="teal"
                                />
                            }
                            delay={70}
                        />

                        <MetricCard
                            label="Layanan"
                            value={counts.services.total}
                            hint={`${counts.services.active} layanan aktif`}
                            icon={Handshake}
                            tone="amber"
                            chart={
                                <Sparkline
                                    data={trends.services}
                                    tone="amber"
                                />
                            }
                            delay={140}
                        />

                        <MetricCard
                            label="Berita"
                            value={counts.news.total}
                            hint={`${counts.news.published} terbit · ${counts.news.draft} draft`}
                            icon={Newspaper}
                            tone="indigo"
                            chart={
                                <Sparkline data={trends.news} tone="indigo" />
                            }
                            delay={210}
                        />

                        <MetricCard
                            label="Testimoni"
                            value={counts.testimonials.total}
                            hint={`${counts.testimonials.active} tampil di website`}
                            icon={MessageSquareQuote}
                            tone="teal"
                            chart={
                                <Sparkline
                                    data={trends.testimonials}
                                    tone="teal"
                                />
                            }
                            delay={280}
                        />
                    </div>

                    {/* ================================================== */}
                    {/* QUICK ACTION + SECURITY                            */}
                    {/* ================================================== */}

                    <div className="grid gap-5 lg:grid-cols-[1.5fr_1fr]">
                        <Reveal className="h-full">
                            <section className={`${card} h-full p-6`}>
                                <SectionHeading
                                    title="Aksi cepat"
                                    description="Akses pengelolaan yang paling sering digunakan."
                                />

                                <div className="mt-5 grid gap-3 sm:grid-cols-3">
                                    <QuickAction
                                        href="/prodi"
                                        title="Program studi"
                                        text="Kelola data prodi"
                                        icon={GraduationCap}
                                        tone="indigo"
                                    />

                                    <QuickAction
                                        href="/kelola-berita"
                                        title="Berita"
                                        text="Kelola publikasi"
                                        icon={Newspaper}
                                        tone="indigo"
                                    />

                                    <QuickAction
                                        href="/layanan"
                                        title="Layanan"
                                        text="Kelola layanan"
                                        icon={Handshake}
                                        tone="amber"
                                    />
                                </div>
                            </section>
                        </Reveal>

                        <Reveal delay={120} className="h-full">
                            <section className={`${card} h-full p-6`}>
                                <SectionHeading
                                    title="Keamanan akun"
                                    description={
                                        securityScore === 100
                                            ? "Akun terlindungi dengan baik."
                                            : "Masih ada pengaturan yang perlu diperbaiki."
                                    }
                                    action={
                                        <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-indigo-700 tabular-nums dark:text-indigo-300">
                                            <ShieldCheck className="h-4 w-4" />
                                            {securityScore}%
                                        </span>
                                    }
                                />

                                <div className="mt-4 h-1.5 overflow-hidden rounded-sm bg-slate-100 dark:bg-white/10">
                                    <div
                                        className="h-full rounded-sm bg-gradient-to-r from-indigo-700 to-indigo-500 transition-all duration-700 dark:from-indigo-500 dark:to-indigo-400"
                                        style={{ width: `${securityScore}%` }}
                                    />
                                </div>

                                <div className="mt-4 space-y-2">
                                    <SecurityRow
                                        ok={security.twoFactorEnabled}
                                        label="Two-factor auth"
                                        okText="Aktif"
                                        badText="Belum aktif"
                                    />

                                    <SecurityRow
                                        ok={security.emailVerified}
                                        label="Email"
                                        okText="Terverifikasi"
                                        badText="Belum"
                                    />
                                </div>

                                {!security.twoFactorEnabled && (
                                    <Link
                                        href="/settings/two-factor"
                                        className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-md bg-indigo-700 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-800"
                                    >
                                        Tingkatkan keamanan
                                        <ArrowRight className="h-4 w-4" />
                                    </Link>
                                )}
                            </section>
                        </Reveal>
                    </div>

                    {/* ================================================== */}
                    {/* NEWS + PROGRAM COMPLETENESS                       */}
                    {/* ================================================== */}

                    <div className="grid gap-5 lg:grid-cols-[1.45fr_1fr]">
                        <Reveal className="h-full">
                            <section
                                className={`${card} flex h-full flex-col overflow-hidden`}
                            >
                                <div
                                    className={`border-b px-6 py-5 ${divider}`}
                                >
                                    <SectionHeading
                                        title="Aktivitas berita"
                                        description="Publikasi terbaru pada website."
                                        action={
                                            <Link
                                                href="/kelola-berita"
                                                className={linkCls}
                                            >
                                                Lihat semua
                                                <ArrowRight className="h-3.5 w-3.5" />
                                            </Link>
                                        }
                                    />
                                </div>

                                {latestNews.length === 0 ? (
                                    <div className="grid flex-1 place-items-center px-6 py-10 text-center">
                                        <div>
                                            <Newspaper className="mx-auto h-8 w-8 text-slate-300 dark:text-slate-600" />
                                            <p className={`mt-3 ${muted}`}>
                                                Belum ada berita.
                                            </p>
                                        </div>
                                    </div>
                                ) : (
                                    <ul
                                        className={`divide-y ${divider} flex-1`}
                                    >
                                        {latestNews.map((news) => (
                                            <li
                                                key={news.id}
                                                className="flex items-center gap-4 px-6 py-3.5 transition hover:bg-slate-50 dark:hover:bg-white/[0.03]"
                                            >
                                                <div className="min-w-0 flex-1">
                                                    <p className="truncate text-sm font-medium text-slate-900 dark:text-white">
                                                        {news.title}
                                                    </p>

                                                    <p className="mt-0.5 truncate text-xs text-slate-500 dark:text-slate-400">
                                                        {news.category} ·{" "}
                                                        {formatDate(
                                                            news.published_at ??
                                                                news.created_at,
                                                        )}
                                                    </p>
                                                </div>

                                                <Pill
                                                    tone={
                                                        news.is_published
                                                            ? "teal"
                                                            : "amber"
                                                    }
                                                >
                                                    {news.is_published
                                                        ? "Terbit"
                                                        : "Draft"}
                                                </Pill>
                                            </li>
                                        ))}
                                    </ul>
                                )}
                            </section>
                        </Reveal>

                        <Reveal delay={120} className="h-full">
                            <section className={`${card} h-full p-6`}>
                                <SectionHeading
                                    title="Kelengkapan program"
                                    description={`${programCompleteness.complete} dari ${programCompleteness.total} program lengkap.`}
                                />

                                <div className="mt-5 flex items-center gap-6">
                                    <div className="relative grid shrink-0 place-items-center">
                                        <Ring value={completion} />

                                        <div className="absolute text-center">
                                            <p className="text-2xl font-semibold text-slate-950 tabular-nums dark:text-white">
                                                {completion}%
                                            </p>
                                            <p className="text-xs text-slate-400">
                                                lengkap
                                            </p>
                                        </div>
                                    </div>

                                    <div className="min-w-0 flex-1">
                                        <p className="text-sm leading-relaxed text-slate-500 dark:text-slate-400">
                                            Pastikan setiap program memiliki
                                            informasi detail sebelum
                                            dipublikasikan.
                                        </p>

                                        <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs font-medium text-slate-500 dark:text-slate-400">
                                            <span className="inline-flex items-center gap-1.5">
                                                <span className="h-2 w-2 rounded-full bg-emerald-500" />
                                                {programCompleteness.complete}{" "}
                                                lengkap
                                            </span>

                                            <span className="inline-flex items-center gap-1.5">
                                                <span className="h-2 w-2 rounded-full bg-amber-400" />
                                                {
                                                    programCompleteness
                                                        .incomplete.length
                                                }{" "}
                                                perlu dilengkapi
                                            </span>
                                        </div>
                                    </div>
                                </div>

                                {programCompleteness.incomplete.length > 0 && (
                                    <div
                                        className={`mt-6 border-t pt-5 ${divider}`}
                                    >
                                        <p className={subHeading}>
                                            Perlu perhatian
                                        </p>

                                        <ul className="mt-3 space-y-2">
                                            {programCompleteness.incomplete
                                                .slice(0, 4)
                                                .map((program) => (
                                                    <li
                                                        key={program.id}
                                                        className={`flex items-center justify-between gap-3 rounded-md border px-3 py-2 ${divider}`}
                                                    >
                                                        <span className="truncate text-sm text-slate-700 dark:text-slate-300">
                                                            {program.name}
                                                        </span>

                                                        <Pill>
                                                            {program.degree}
                                                        </Pill>
                                                    </li>
                                                ))}
                                        </ul>
                                    </div>
                                )}
                            </section>
                        </Reveal>
                    </div>

                    {/* ================================================== */}
                    {/* ANALYTICS                                           */}
                    {/* ================================================== */}

                    <div className="grid gap-5 lg:grid-cols-3">
                        <Reveal className="h-full">
                            <section className={`${card} h-full p-6`}>
                                <SectionHeading
                                    title="Sebaran program"
                                    description="Berdasarkan jenjang."
                                />

                                <div className="mt-5 space-y-4">
                                    {programsByDegree.length === 0 ? (
                                        <p className={muted}>Belum ada data.</p>
                                    ) : (
                                        programsByDegree.map((item) => (
                                            <BarRow
                                                key={item.degree}
                                                label={item.degree}
                                                value={item.total}
                                                max={maxDegree}
                                            />
                                        ))
                                    )}
                                </div>

                                {programsByAccreditation.length > 0 && (
                                    <div
                                        className={`mt-6 border-t pt-5 ${divider}`}
                                    >
                                        <p className={subHeading}>Akreditasi</p>

                                        <div className="mt-3 flex flex-wrap gap-2">
                                            {programsByAccreditation.map(
                                                (item) => (
                                                    <div
                                                        key={item.accreditation}
                                                        className="flex items-center gap-2 rounded-md bg-slate-50 px-3 py-1.5 dark:bg-white/[0.04]"
                                                    >
                                                        <span className="text-xs font-medium text-slate-600 dark:text-slate-300">
                                                            {item.accreditation}
                                                        </span>

                                                        <span className="text-sm font-semibold text-indigo-700 tabular-nums dark:text-indigo-300">
                                                            {item.total}
                                                        </span>
                                                    </div>
                                                ),
                                            )}
                                        </div>
                                    </div>
                                )}
                            </section>
                        </Reveal>

                        <Reveal delay={100} className="h-full">
                            <section className={`${card} h-full p-6`}>
                                <SectionHeading
                                    title="Berita per kategori"
                                    description={`${counts.news.published} berita sudah diterbitkan.`}
                                />

                                {newsByCategory.length === 0 ? (
                                    <div className="mt-5 rounded-md bg-slate-50 p-6 text-center dark:bg-white/[0.03]">
                                        <Newspaper className="mx-auto h-7 w-7 text-slate-300 dark:text-slate-600" />
                                        <p className={`mt-2 ${muted}`}>
                                            Belum ada data.
                                        </p>
                                    </div>
                                ) : (
                                    <div className="mt-5 space-y-4">
                                        {newsByCategory.map((category) => (
                                            <BarRow
                                                key={category.category}
                                                label={category.category}
                                                value={category.total}
                                                max={maxCategory}
                                            />
                                        ))}
                                    </div>
                                )}
                            </section>
                        </Reveal>

                        <Reveal delay={200} className="h-full">
                            <section className={`${card} h-full p-6`}>
                                <SectionHeading
                                    title="Statistik website"
                                    description={`${counts.stats.active} dari ${counts.stats.total} statistik aktif.`}
                                />

                                {stats.length === 0 ? (
                                    <div className="mt-5 rounded-md bg-slate-50 p-5 text-sm text-slate-500 dark:bg-white/[0.03] dark:text-slate-400">
                                        Belum ada statistik.
                                    </div>
                                ) : (
                                    <dl className="mt-5 grid grid-cols-2 gap-3">
                                        {stats.map((stat) => (
                                            <div
                                                key={stat.id}
                                                className={`rounded-md border p-4 ${divider}`}
                                            >
                                                <dd className="text-2xl font-semibold text-slate-950 tabular-nums dark:text-white">
                                                    {nf.format(stat.value)}
                                                    {stat.suffix}
                                                </dd>

                                                <dt className="mt-1 text-xs leading-snug text-slate-500 dark:text-slate-400">
                                                    {stat.label}
                                                </dt>
                                            </div>
                                        ))}
                                    </dl>
                                )}
                            </section>
                        </Reveal>
                    </div>

                    {/* ================================================== */}
                    {/* TESTIMONIALS                                        */}
                    {/* ================================================== */}

                    <Reveal>
                        <section className={`${card} overflow-hidden`}>
                            <div className={`border-b px-6 py-5 ${divider}`}>
                                <SectionHeading
                                    title="Testimoni terbaru"
                                    description="Suara alumni yang tampil di website."
                                    action={
                                        <Link
                                            href="/testimonial"
                                            className={linkCls}
                                        >
                                            Kelola testimoni
                                            <ArrowRight className="h-3.5 w-3.5" />
                                        </Link>
                                    }
                                />
                            </div>

                            {latestTestimonials.length === 0 ? (
                                <div className="px-6 py-12 text-center">
                                    <MessageSquareQuote className="mx-auto h-9 w-9 text-slate-300 dark:text-slate-600" />

                                    <p className={`mt-3 ${muted}`}>
                                        Belum ada testimoni.
                                    </p>
                                </div>
                            ) : (
                                <div className="grid gap-4 p-6 md:grid-cols-2 xl:grid-cols-3">
                                    {latestTestimonials
                                        .slice(0, 6)
                                        .map((testimonial) => (
                                            <figure
                                                key={testimonial.id}
                                                className="flex flex-col rounded-md border border-slate-200 bg-slate-50/60 p-5 transition hover:border-indigo-300 hover:bg-white dark:border-white/10 dark:bg-white/[0.02] dark:hover:border-indigo-400/40 dark:hover:bg-white/[0.04]"
                                            >
                                                <Quote className="h-5 w-5 text-teal-600 dark:text-teal-400" />

                                                <blockquote className="mt-3 line-clamp-4 min-h-[96px] flex-1 text-sm leading-6 text-slate-600 dark:text-slate-300">
                                                    “{testimonial.quote}”
                                                </blockquote>

                                                <figcaption
                                                    className={`mt-4 flex items-center gap-3 border-t pt-4 ${divider}`}
                                                >
                                                    <Avatar
                                                        name={testimonial.name}
                                                        photo={
                                                            testimonial.photo
                                                        }
                                                    />

                                                    <div className="min-w-0">
                                                        <p className="truncate text-sm font-semibold text-slate-900 dark:text-white">
                                                            {testimonial.name}
                                                        </p>

                                                        <p className="truncate text-xs text-slate-500 dark:text-slate-400">
                                                            {testimonial.job},{" "}
                                                            {
                                                                testimonial.company
                                                            }
                                                        </p>

                                                        <p className="mt-0.5 text-xs font-medium text-indigo-600 dark:text-indigo-300">
                                                            {testimonial.batch}
                                                        </p>
                                                    </div>
                                                </figcaption>
                                            </figure>
                                        ))}
                                </div>
                            )}
                        </section>
                    </Reveal>

                    {/* ================================================== */}
                    {/* FOOTER NOTE                                         */}
                    {/* ================================================== */}

                    <div className="flex flex-col gap-1 px-1 pb-4 text-xs text-slate-400 sm:flex-row sm:items-center sm:justify-between">
                        <p>Dashboard administrasi fakultas</p>

                        <p>
                            Data diperbarui berdasarkan konten terbaru sistem.
                        </p>
                    </div>
                </div>
            </div>
        </>
    );
}

/* ------------------------------------------------------------------ */
/* LAYOUT                                                             */
/* ------------------------------------------------------------------ */

Dashboard.layout = {
    breadcrumbs: [
        {
            title: "Dashboard",
            href: dashboard(),
        },
    ],
};
