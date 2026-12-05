import { Head, Link, usePage } from "@inertiajs/react";
import {
    AlertCircle,
    CheckCircle2,
    ChevronLeft,
    ChevronRight,
    Clock3,
    Eye,
    FileText,
    Inbox,
    X,
    XCircle,
    type LucideIcon,
} from "lucide-react";
import { useEffect, useState } from "react";

import Reveal from "@/components/reveal";

/* ------------------------------------------------------------------ */
/* TYPES                                                              */
/* ------------------------------------------------------------------ */

type ApprovalStatus = "pending" | "approved" | "rejected";

type Data = Record<string, unknown>;

type Approval = {
    id: number;
    model: string;
    model_id: number | null;
    action: string;
    status: ApprovalStatus;
    payload: Data | null;
    original: Data | null;
    note: string | null;
    requested_by: string | null;
    reviewed_by: string | null;
    reviewed_at: string | null;
    created_at: string;
};

type PageProps = {
    approvals: {
        data: Approval[];
        last_page: number;
        total: number;
        from: number | null;
        to: number | null;
        links: { url: string | null; label: string; active: boolean }[];
    };
    counts: Record<ApprovalStatus, number>;
};

/* ------------------------------------------------------------------ */
/* STYLE (sama dengan dashboard)                                      */
/* ------------------------------------------------------------------ */

const card =
    "rounded-lg border border-slate-200 bg-white shadow-sm dark:border-white/10 dark:bg-slate-900 dark:shadow-none";

const divider = "border-slate-200 dark:border-white/10";

const muted = "text-sm text-slate-500 dark:text-slate-400";

const heading =
    "text-base font-semibold tracking-tight text-slate-900 dark:text-white";

const button =
    "inline-flex items-center justify-center gap-2 rounded-md border border-slate-200 px-3 py-2 text-xs font-medium text-slate-700 transition hover:border-indigo-300 hover:bg-slate-50 hover:text-indigo-700 dark:border-white/10 dark:text-slate-200 dark:hover:border-indigo-400/40 dark:hover:bg-white/[0.04]";

const pill =
    "inline-flex shrink-0 items-center gap-1.5 rounded-md px-2 py-0.5 text-xs font-medium";

const tones = {
    indigo: "bg-indigo-50 text-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-300",
    teal: "bg-teal-50 text-teal-700 dark:bg-teal-500/15 dark:text-teal-300",
    amber: "bg-amber-50 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300",
    red: "bg-red-50 text-red-700 dark:bg-red-500/15 dark:text-red-300",
};

type Tone = keyof typeof tones;

const STATUS: Record<
    ApprovalStatus,
    { label: string; tone: Tone; icon: LucideIcon }
> = {
    pending: { label: "Menunggu", tone: "amber", icon: Clock3 },
    approved: { label: "Disetujui", tone: "teal", icon: CheckCircle2 },
    rejected: { label: "Ditolak", tone: "red", icon: XCircle },
};

const ACTION: Record<string, { label: string; tone: Tone }> = {
    create: { label: "Tambah", tone: "indigo" },
    update: { label: "Perubahan", tone: "amber" },
    delete: { label: "Hapus", tone: "red" },
};

/* ------------------------------------------------------------------ */
/* HELPERS                                                            */
/* ------------------------------------------------------------------ */

const HIDDEN_FIELDS = ["id", "created_at", "updated_at", "deleted_at"];

const IMAGE_FIELDS = ["image", "hero_image", "photo", "head_photo", "gambar"];

const FIELD_LABELS: Record<string, string> = {
    name: "Nama",
    title: "Judul",
    description: "Deskripsi",
    content: "Konten",
    excerpt: "Ringkasan",
    slug: "Slug",
    category: "Kategori",
    university: "Universitas",
    faculty: "Fakultas",
    program: "Program Studi",
    duration: "Durasi",
    degree: "Jenjang",
    tagline: "Tagline",
    vision: "Visi",
    missions: "Misi",
    competencies: "Kompetensi",
    curriculum: "Kurikulum",
    career_prospects: "Prospek Karier",
    facilities: "Fasilitas",
    admission_requirements: "Persyaratan Pendaftaran",
    service: "Layanan",
    phone: "Telepon",
    email: "Email",
    address: "Alamat",
};

const labelOf = (key: string) =>
    FIELD_LABELS[key] ??
    key.replaceAll("_", " ").replace(/\b\w/g, (c) => c.toUpperCase());

const formatDateTime = (value: string | null) => {
    if (!value) return "-";

    const date = new Date(value.replace(" ", "T"));

    return Number.isNaN(date.getTime())
        ? value
        : new Intl.DateTimeFormat("id-ID", {
              dateStyle: "medium",
              timeStyle: "short",
          }).format(date);
};

const normalize = (value: unknown): string => {
    if (value === null || value === undefined || value === "") return "-";
    if (typeof value === "boolean") return value ? "Ya" : "Tidak";
    if (Array.isArray(value)) return value.map(normalize).join(", ");
    if (typeof value === "object") return JSON.stringify(value, null, 2);

    // Buang tag HTML dari isi editor supaya enak dibaca
    return String(value)
        .replace(/<\/(p|div|li|h[1-6])>|<br\s*\/?>/gi, "\n")
        .replace(/<\/?[a-z][^>]*>/gi, "")
        .replace(/&nbsp;/g, " ")
        .trim();
};

// Pengajuan hapus tidak punya payload, jadi pakai data aslinya
const itemTitle = (a: Approval) => {
    const data = { ...a.original, ...a.payload };

    return String(
        data.title ??
            data.name ??
            data.program_name ??
            data.service_name ??
            itemMeta(a),
    );
};

const itemMeta = (a: Approval) =>
    a.model_id ? `${a.model} #${a.model_id}` : `${a.model} baru`;

/* ------------------------------------------------------------------ */
/* SMALL COMPONENTS                                                   */
/* ------------------------------------------------------------------ */

function StatusPill({ status }: { status: ApprovalStatus }) {
    const { label, tone, icon: Icon } = STATUS[status];

    return (
        <span className={`${pill} ${tones[tone]}`}>
            <Icon className="h-3.5 w-3.5" />
            {label}
        </span>
    );
}

function ActionPill({ action }: { action: string }) {
    const item = ACTION[action] ?? { label: action, tone: "indigo" as Tone };

    return <span className={`${pill} ${tones[item.tone]}`}>{item.label}</span>;
}

function MetricCard({
    status,
    value,
    hint,
    delay,
}: {
    status: ApprovalStatus;
    value: number;
    hint: string;
    delay: number;
}) {
    const { label, tone, icon: Icon } = STATUS[status];

    return (
        <Reveal delay={delay} className="h-full">
            <article className={`${card} h-full p-5`}>
                <div className="flex items-start justify-between gap-3">
                    <div>
                        <p className="text-sm font-medium text-slate-500 dark:text-slate-400">
                            {label}
                        </p>
                        <p className="mt-2 text-3xl font-semibold tracking-tight text-slate-950 tabular-nums dark:text-white">
                            {value}
                        </p>
                    </div>

                    <span
                        className={`grid h-9 w-9 shrink-0 place-items-center rounded-md ${tones[tone]}`}
                    >
                        <Icon className="h-[18px] w-[18px]" />
                    </span>
                </div>

                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                    {hint}
                </p>
            </article>
        </Reveal>
    );
}

/** Gambar, video, dan daftar field dari satu set data. */
function DataView({ data }: { data: Data }) {
    const images = IMAGE_FIELDS.filter(
        (key) => typeof data[key] === "string" && data[key] !== "",
    );
    // Terima ID saja maupun URL penuh, dari youtube_id atau youtube_url
    const youtubeRaw = String(data.youtube_id || data.youtube_url || "");
    const youtubeId =
        youtubeRaw.match(
            /(?:youtu\.be\/|[?&]v=|embed\/|shorts\/|live\/)([\w-]{11})/,
        )?.[1] ?? (/^[\w-]{11}$/.test(youtubeRaw) ? youtubeRaw : "");

    const entries = Object.entries(data).filter(
        ([key]) =>
            !HIDDEN_FIELDS.includes(key) &&
            !IMAGE_FIELDS.includes(key) &&
            // sembunyikan hanya kalau videonya berhasil dikenali
            !(youtubeId && (key === "youtube_id" || key === "youtube_url")),
    );

    return (
        <div className="space-y-3">
            {images.map((key) => (
                <img
                    key={key}
                    src={data[key] as string}
                    alt="Pratinjau gambar"
                    className={`max-h-72 w-full rounded-md border object-contain ${divider}`}
                />
            ))}

            {youtubeId && (
                <div className="aspect-video w-full overflow-hidden rounded-md bg-black">
                    <iframe
                        src={`https://www.youtube-nocookie.com/embed/${youtubeId}`}
                        title="Pratinjau video"
                        referrerPolicy="strict-origin-when-cross-origin"
                        allowFullScreen
                        className="h-full w-full border-0"
                    />
                </div>
            )}

            {youtubeId && (
                <a
                    href={`https://www.youtube.com/watch?v=${youtubeId}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="block text-sm font-medium break-all text-indigo-700 underline dark:text-indigo-300"
                >
                    https://www.youtube.com/watch?v={youtubeId}
                </a>
            )}

            <dl className="grid gap-3 sm:grid-cols-2">
                {entries.map(([key, value]) => {
                    const text = normalize(value);

                    return (
                        <div
                            key={key}
                            className={`min-w-0 rounded-md border p-3 ${divider} ${text.length > 80 ? "sm:col-span-2" : ""}`}
                        >
                            <dt className="text-xs font-medium text-slate-500 dark:text-slate-400">
                                {labelOf(key)}
                            </dt>
                            <dd className="mt-1 text-sm break-words whitespace-pre-wrap text-slate-800 dark:text-slate-200">
                                {text}
                            </dd>
                        </div>
                    );
                })}
            </dl>
        </div>
    );
}

/* ------------------------------------------------------------------ */
/* DETAIL MODAL                                                       */
/* ------------------------------------------------------------------ */

function DetailModal({
    approval,
    onClose,
}: {
    approval: Approval;
    onClose: () => void;
}) {
    useEffect(() => {
        const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();

        window.addEventListener("keydown", onKey);

        return () => window.removeEventListener("keydown", onKey);
    }, [onClose]);

    const info = [
        ["Jenis", approval.model],
        ["Diajukan", formatDateTime(approval.created_at)],
        ["Diproses oleh", approval.reviewed_by ?? "-"],
        ["Waktu diproses", formatDateTime(approval.reviewed_at)],
    ];

    return (
        <div
            className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/60 sm:items-center sm:p-4"
            onMouseDown={(e) => e.target === e.currentTarget && onClose()}
        >
            <div
                role="dialog"
                aria-modal="true"
                className={`${card} flex max-h-[92vh] w-full max-w-4xl flex-col overflow-hidden`}
            >
                <div
                    className={`flex items-start justify-between gap-4 border-b px-5 py-4 ${divider}`}
                >
                    <div className="min-w-0">
                        <div className="mb-2 flex flex-wrap gap-2">
                            <StatusPill status={approval.status} />
                            <ActionPill action={approval.action} />
                        </div>
                        <h2 className={`truncate ${heading}`}>
                            {itemTitle(approval)}
                        </h2>
                        <p className={muted}>
                            {itemMeta(approval)} · Pengajuan #{approval.id}
                        </p>
                    </div>

                    <button
                        type="button"
                        onClick={onClose}
                        aria-label="Tutup"
                        className={button}
                    >
                        <X className="h-4 w-4" />
                    </button>
                </div>

                <div className="grid gap-5 overflow-y-auto p-5 lg:grid-cols-[1fr_240px]">
                    <div className="min-w-0 space-y-5">
                        {approval.status === "rejected" && approval.note && (
                            <div
                                className={`flex gap-3 rounded-md p-4 ${tones.red}`}
                            >
                                <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" />
                                <div className="min-w-0">
                                    <p className="text-sm font-semibold">
                                        Alasan penolakan
                                    </p>
                                    <p className="mt-1 text-sm break-words whitespace-pre-wrap">
                                        {approval.note}
                                    </p>
                                </div>
                            </div>
                        )}

                        {approval.payload && (
                            <section>
                                <h3 className={`mb-3 ${heading}`}>
                                    Data pengajuan
                                </h3>
                                <DataView data={approval.payload} />
                            </section>
                        )}

                        {approval.original && (
                            <details
                                open={!approval.payload}
                                className={`rounded-md border ${divider}`}
                            >
                                <summary className="cursor-pointer px-4 py-3 text-sm font-medium">
                                    {approval.action === "delete"
                                        ? "Data yang diajukan untuk dihapus"
                                        : "Data sebelum perubahan"}
                                </summary>
                                <div className={`border-t p-4 ${divider}`}>
                                    <DataView data={approval.original} />
                                </div>
                            </details>
                        )}
                    </div>

                    <aside>
                        <dl
                            className={`space-y-4 rounded-md border p-4 ${divider}`}
                        >
                            {info.map(([label, value]) => (
                                <div key={label}>
                                    <dt className="text-xs text-slate-500 dark:text-slate-400">
                                        {label}
                                    </dt>
                                    <dd className="mt-1 text-sm font-medium text-slate-900 dark:text-white">
                                        {value}
                                    </dd>
                                </div>
                            ))}
                        </dl>
                    </aside>
                </div>
            </div>
        </div>
    );
}

/* ------------------------------------------------------------------ */
/* PAGE                                                               */
/* ------------------------------------------------------------------ */

export default function Mine() {
    const { approvals, counts } = usePage<PageProps>().props;

    const [selected, setSelected] = useState<Approval | null>(null);

    const total = counts.pending + counts.approved + counts.rejected;
    const approvedRate = total
        ? Math.round((counts.approved / total) * 100)
        : 0;

    return (
        <>
            <Head title="Pengajuan Saya" />

            <div className="min-h-full bg-slate-50 dark:bg-slate-950">
                <div className="mx-auto max-w-[1600px] space-y-6 p-4 md:p-6 lg:p-8">
                    {/* HEADER */}
                    <Reveal>
                        <section className="overflow-hidden rounded-lg bg-gradient-to-r from-indigo-700 to-indigo-500 text-white shadow-lg shadow-indigo-600/30">
                            <div className="grid lg:grid-cols-[1fr_300px]">
                                <div className="p-6 sm:p-8">
                                    <p className="inline-flex items-center gap-2 text-sm text-indigo-100">
                                        <Inbox className="h-4 w-4" />
                                        Area operator
                                    </p>

                                    <h1 className="mt-4 text-2xl font-semibold tracking-tight sm:text-3xl">
                                        Pengajuan Saya
                                    </h1>

                                    <p className="mt-3 max-w-2xl text-sm leading-relaxed text-white/90 sm:text-base">
                                        Pantau status pengajuan konten yang
                                        sudah kamu kirim untuk disetujui Super
                                        Admin.
                                    </p>
                                </div>

                                <div className="hidden border-l border-white/15 bg-indigo-950/20 p-6 lg:block">
                                    <p className="text-sm text-indigo-100">
                                        Tingkat persetujuan
                                    </p>
                                    <p className="mt-2 text-4xl font-semibold tabular-nums">
                                        {approvedRate}%
                                    </p>
                                    <div className="mt-3 h-1.5 overflow-hidden rounded-sm bg-white/10">
                                        <div
                                            className="h-full rounded-sm bg-teal-300"
                                            style={{
                                                width: `${approvedRate}%`,
                                            }}
                                        />
                                    </div>
                                    <p className="mt-3 text-xs text-indigo-100">
                                        {counts.approved} dari {total} pengajuan
                                    </p>
                                </div>
                            </div>
                        </section>
                    </Reveal>

                    {/* RINGKASAN */}
                    <div className="grid gap-4 sm:grid-cols-3">
                        <MetricCard
                            status="pending"
                            value={counts.pending}
                            hint="Menunggu persetujuan"
                            delay={0}
                        />
                        <MetricCard
                            status="approved"
                            value={counts.approved}
                            hint="Sudah tayang di website"
                            delay={70}
                        />
                        <MetricCard
                            status="rejected"
                            value={counts.rejected}
                            hint="Perlu diperbaiki"
                            delay={140}
                        />
                    </div>

                    {/* RIWAYAT */}
                    <Reveal>
                        <section className={`${card} overflow-hidden`}>
                            <div
                                className={`flex items-center justify-between gap-4 border-b px-5 py-4 sm:px-6 ${divider}`}
                            >
                                <div>
                                    <h2 className={heading}>
                                        Riwayat pengajuan
                                    </h2>
                                    <p className={muted}>
                                        Pengajuan terbaru yang kamu buat.
                                    </p>
                                </div>
                                <span className={`${pill} ${tones.indigo}`}>
                                    {approvals.total} pengajuan
                                </span>
                            </div>

                            {approvals.data.length === 0 ? (
                                <div className="px-6 py-14 text-center">
                                    <Inbox className="mx-auto h-9 w-9 text-slate-300 dark:text-slate-600" />
                                    <p className={`mt-3 ${muted}`}>
                                        Belum ada pengajuan.
                                    </p>
                                </div>
                            ) : (
                                <ul className="divide-y divide-slate-200 dark:divide-white/10">
                                    {approvals.data.map((approval) => (
                                        <li
                                            key={approval.id}
                                            className="flex flex-col gap-3 px-5 py-4 transition hover:bg-slate-50 sm:flex-row sm:items-center sm:gap-4 sm:px-6 dark:hover:bg-white/[0.03]"
                                        >
                                            <div className="flex min-w-0 flex-1 items-center gap-3">
                                                <span
                                                    className={`grid h-10 w-10 shrink-0 place-items-center rounded-md ${tones.indigo}`}
                                                >
                                                    <FileText className="h-5 w-5" />
                                                </span>

                                                <div className="min-w-0">
                                                    <p className="truncate text-sm font-medium text-slate-900 dark:text-white">
                                                        {itemTitle(approval)}
                                                    </p>
                                                    <p className="mt-0.5 truncate text-xs text-slate-500 dark:text-slate-400">
                                                        {itemMeta(approval)} ·{" "}
                                                        {formatDateTime(
                                                            approval.created_at,
                                                        )}
                                                    </p>
                                                </div>
                                            </div>

                                            <div className="flex flex-wrap items-center gap-2">
                                                <ActionPill
                                                    action={approval.action}
                                                />
                                                <StatusPill
                                                    status={approval.status}
                                                />
                                                <button
                                                    type="button"
                                                    onClick={() =>
                                                        setSelected(approval)
                                                    }
                                                    className={`ml-auto sm:ml-2 ${button}`}
                                                >
                                                    <Eye className="h-4 w-4" />
                                                    Detail
                                                </button>
                                            </div>
                                        </li>
                                    ))}
                                </ul>
                            )}

                            {approvals.last_page > 1 && (
                                <div
                                    className={`flex flex-col gap-3 border-t px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6 ${divider}`}
                                >
                                    <p className="text-xs text-slate-500 dark:text-slate-400">
                                        Menampilkan {approvals.from ?? 0}–
                                        {approvals.to ?? 0} dari{" "}
                                        {approvals.total} pengajuan
                                    </p>

                                    <div className="flex flex-wrap gap-1">
                                        {approvals.links.map((link, index) => {
                                            const content =
                                                index === 0 ? (
                                                    <ChevronLeft className="h-4 w-4" />
                                                ) : index ===
                                                  approvals.links.length - 1 ? (
                                                    <ChevronRight className="h-4 w-4" />
                                                ) : (
                                                    <span
                                                        dangerouslySetInnerHTML={{
                                                            __html: link.label,
                                                        }}
                                                    />
                                                );

                                            const base = `flex h-9 min-w-9 items-center justify-center rounded-md border px-2 text-xs font-medium ${divider}`;

                                            return link.url ? (
                                                <Link
                                                    key={index}
                                                    href={link.url}
                                                    preserveScroll
                                                    className={`${base} ${
                                                        link.active
                                                            ? "bg-indigo-700 text-white"
                                                            : "hover:bg-slate-50 dark:hover:bg-white/[0.04]"
                                                    }`}
                                                >
                                                    {content}
                                                </Link>
                                            ) : (
                                                <span
                                                    key={index}
                                                    className={`${base} opacity-40`}
                                                >
                                                    {content}
                                                </span>
                                            );
                                        })}
                                    </div>
                                </div>
                            )}
                        </section>
                    </Reveal>
                </div>
            </div>

            {selected && (
                <DetailModal
                    approval={selected}
                    onClose={() => setSelected(null)}
                />
            )}
        </>
    );
}

/* ------------------------------------------------------------------ */
/* LAYOUT                                                             */
/* ------------------------------------------------------------------ */

Mine.layout = {
    breadcrumbs: [
        {
            title: "Pengajuan Saya",
            href: "/pengajuan-saya",
        },
    ],
};
