// resources/js/pages/approvals/index.tsx
import { Head, Link, router, usePage } from "@inertiajs/react";
import { Check, ClipboardCheck, Eye, X } from "lucide-react";
import { useEffect, useState } from "react";
import Swal from "sweetalert2";
import Blob from "@/components/blob";
import Reveal from "@/components/reveal";
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog";

/* ------------------------------------------------------------------ */
/*  KONFIGURASI                                                         */
/* ------------------------------------------------------------------ */

const BASE_URL = "/persetujuan";

const FIELD_LABELS: Record<string, string> = {
    alt: "Teks alternatif",
    posisi: "Posisi",
    university: "Universitas",
    tagline: "Tagline",
    vision: "Visi",
    missions: "Misi",
    address: "Alamat",
    email: "Email",
    phone: "Telepon",
    label: "Label",
    value: "Nilai",
    suffix: "Akhiran",
    batch: "Angkatan",
    job: "Pekerjaan",
    company: "Perusahaan",
    quote: "Testimoni",
    icon: "Ikon",
    url: "Tautan",
    sort_order: "Urutan",
    is_active: "Aktif",
    competencies: "Kompetensi",
    curriculum: "Kurikulum",
    career_prospects: "Prospek karier",
    facilities: "Fasilitas",
    admission_requirements: "Syarat pendaftaran",
    hero_image: "Gambar utama",
    head_photo: "Foto ketua",
    photo: "Foto",
    gambar: "Gambar",
    title: "Judul",
    name: "Nama",
    slug: "Slug",
    excerpt: "Ringkasan",
    content: "Isi lengkap",
    description: "Deskripsi",
    category: "Kategori",
    image: "Gambar",
    published_at: "Tanggal terbit",
    is_published: "Terbitkan",
};

const HIDDEN_FIELDS = ["id", "created_at", "updated_at", "_method", "_token"];
/** Sama dengan FILE_FIELDS di ApprovalController. */
const IMAGE_FIELDS = ["image", "hero_image", "photo", "head_photo", "gambar"];

/* ------------------------------------------------------------------ */
/*  TYPES                                                               */
/* ------------------------------------------------------------------ */

type Status = "pending" | "approved" | "rejected";
type Action = "create" | "update" | "delete";
type Filter = Status | "all";
type Data = Record<string, unknown>;

type Approval = {
    id: number;
    /** Label modul dari controller, mis. "Berita". */
    model: string;
    model_id: number | null;
    action: Action;
    payload: Data | null;
    original: Data | null;
    status: Status;
    requested_by: string | null;
    reviewed_by: string | null;
    reviewed_at: string | null;
    note: string | null;
    created_at: string;
};

type PaginationLink = { url: string | null; label: string; active: boolean };

type Props = {
    approvals: {
        data: Approval[];
        links: PaginationLink[];
        from: number | null;
        to: number | null;
        total: number;
    };
    filters: { status: Filter };
    counts: Partial<Record<Status, number>>;
};

/* ------------------------------------------------------------------ */
/*  STYLE (sama dengan halaman berita)                                  */
/* ------------------------------------------------------------------ */

const card =
    "rounded-3xl border border-slate-200 bg-white/80 shadow-lg shadow-indigo-900/5 backdrop-blur dark:border-white/10 dark:bg-white/[0.04] dark:shadow-none";
const titleCls = "text-lg font-bold text-indigo-950 dark:text-white";
const mutedCls = "text-sm text-slate-500 dark:text-slate-400";
const btnBase =
    "inline-flex items-center justify-center gap-2 rounded-xl px-5 py-2.5 text-sm font-semibold transition disabled:cursor-not-allowed disabled:opacity-60";
const btnPrimary = `${btnBase} bg-indigo-700 text-white hover:bg-indigo-800`;
const btnGhost = `${btnBase} border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-white/10 dark:bg-white/[0.04] dark:text-slate-200 dark:hover:bg-white/10`;
const btnApprove = `${btnBase} bg-teal-600 text-white hover:bg-teal-700`;
const btnReject = `${btnBase} bg-rose-600 text-white hover:bg-rose-700`;
const iconBtn =
    "grid h-9 w-9 place-items-center rounded-xl transition disabled:opacity-40";

const swalClass = {
    popup: "rounded-3xl! border! border-slate-200! bg-white! p-8! shadow-2xl! dark:border-white/10! dark:bg-indigo-950!",
    title: "text-xl! font-bold! text-indigo-950! dark:text-white!",
    htmlContainer: "text-sm! text-slate-500! dark:text-slate-400!",
    input: "rounded-xl! border-slate-200! text-sm! dark:border-white/10! dark:text-white!",
    validationMessage: "rounded-xl! text-sm!",
    actions: "w-full! gap-3!",
    confirmButton: btnPrimary,
    cancelButton: btnGhost,
};

const pill = {
    indigo: "bg-indigo-100 text-indigo-700 dark:bg-indigo-500/20 dark:text-indigo-300",
    teal: "bg-teal-100 text-teal-700 dark:bg-teal-500/20 dark:text-teal-300",
    amber: "bg-amber-100 text-amber-800 dark:bg-amber-500/20 dark:text-amber-300",
    rose: "bg-rose-100 text-rose-700 dark:bg-rose-500/20 dark:text-rose-300",
};

const STATUS_META: Record<Status, { label: string; color: keyof typeof pill }> =
    {
        pending: { label: "Menunggu", color: "amber" },
        approved: { label: "Disetujui", color: "teal" },
        rejected: { label: "Ditolak", color: "rose" },
    };

const ACTION_META: Record<Action, { label: string; color: keyof typeof pill }> =
    {
        create: { label: "Tambah", color: "teal" },
        update: { label: "Ubah", color: "amber" },
        delete: { label: "Hapus", color: "rose" },
    };

const FILTERS: Filter[] = ["pending", "approved", "rejected", "all"];

function Pill({ color, label }: { color: keyof typeof pill; label: string }) {
    return (
        <span
            className={`shrink-0 rounded-lg px-2.5 py-1 text-xs font-semibold ${pill[color]}`}
        >
            {label}
        </span>
    );
}

/* ------------------------------------------------------------------ */
/*  HELPER                                                              */
/* ------------------------------------------------------------------ */

const itemTitle = (a: Approval) => {
    for (const key of ["title", "name", "judul", "nama", "label", "alt"]) {
        const value = a.payload?.[key] ?? a.original?.[key];

        if (typeof value === "string" && value) {
            return value;
        }
    }

    return `Data #${a.model_id ?? a.id}`;
};

const formatDateTime = (d: string) =>
    new Date(d).toLocaleString("id-ID", {
        day: "numeric",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
    });

/** Urutan key disamakan karena kolom JSON bisa mengubah urutannya. */
const sortKeys = (v: unknown): unknown => {
    if (Array.isArray(v)) return v.map(sortKeys);
    if (v === null || typeof v !== "object") return v;

    return Object.fromEntries(
        Object.entries(v)
            .sort(([a], [b]) => a.localeCompare(b))
            .map(([k, value]) => [k, sortKeys(value)]),
    );
};

/** Menyamakan format supaya true/1 dan tanggal ISO tidak dianggap berubah. */
const normalize = (v: unknown) => {
    if (v === null || v === undefined) return "";
    if (typeof v === "boolean") return v ? "1" : "0";
    if (typeof v === "object") return JSON.stringify(sortKeys(v));

    return String(v).replace(/^(\d{4}-\d{2}-\d{2})(T| )00:00:00.*$/, "$1");
};

const changedFields = (a: Approval) => {
    const source = (a.action === "delete" ? a.original : a.payload) ?? {};

    return Object.keys(source).filter((key) => {
        if (HIDDEN_FIELDS.includes(key)) return false;
        if (a.action !== "update") return true;
        return normalize(a.original?.[key]) !== normalize(a.payload?.[key]);
    });
};

function Picture({ src, alt }: { src: string; alt: string }) {
    const [failed, setFailed] = useState(false);

    if (failed) {
        return <span className={mutedCls}>Gambar sudah tidak tersedia.</span>;
    }

    return (
        <img
            src={src}
            alt={alt}
            onError={() => setFailed(true)}
            className="max-h-64 w-full rounded-xl bg-slate-100 object-contain dark:bg-white/10"
        />
    );
}

function Value({ field, value }: { field: string; value: unknown }) {
    if (value === null || value === undefined || value === "") {
        return <span className="text-slate-400">—</span>;
    }

    // URL gambar sudah disiapkan controller (withFileUrls)
    if (IMAGE_FIELDS.includes(field) && typeof value === "string") {
        return (
            <Picture
                key={value}
                src={value}
                alt={FIELD_LABELS[field] ?? field}
            />
        );
    }

    if (Array.isArray(value)) {
        return (
            <ul className="list-disc space-y-1 pl-5">
                {value.map((item, i) => (
                    <li key={i}>
                        {item !== null && typeof item === "object"
                            ? Object.values(item).map(normalize).join(" — ")
                            : normalize(item)}
                    </li>
                ))}
            </ul>
        );
    }

    // HTML kiriman operator dirender di iframe sandbox supaya script tidak jalan.
    if (typeof value === "string" && value.trimStart().startsWith("<")) {
        return (
            <iframe
                sandbox=""
                title={FIELD_LABELS[field] ?? field}
                srcDoc={`<style>body{font:14px/1.6 sans-serif;margin:12px;color:#334155}img{max-width:100%}</style>${value}`}
                className="h-56 w-full rounded-xl border border-slate-200 bg-white dark:border-white/10"
            />
        );
    }

    if (typeof value === "boolean" || field.startsWith("is_")) {
        return <>{Number(value) ? "Ya" : "Tidak"}</>;
    }

    return <>{normalize(value)}</>;
}

/* ------------------------------------------------------------------ */
/*  HALAMAN                                                             */
/* ------------------------------------------------------------------ */

export default function ApprovalIndex({ approvals, filters, counts }: Props) {
    const { flash } = usePage<{
        flash?: { success?: string; error?: string };
    }>().props;

    const [detail, setDetail] = useState<Approval | null>(null);
    const [busy, setBusy] = useState(false);

    useEffect(() => {
        const message = flash?.success ?? flash?.error;

        if (!message) return;

        Swal.fire({
            toast: true,
            position: "top-end",
            showConfirmButton: false,
            timer: 3000,
            timerProgressBar: true,
            icon: flash?.success ? "success" : "error",
            title: message,
        });
    }, [flash?.success, flash?.error]);

    const filterBy = (status: Filter) =>
        router.get(
            BASE_URL,
            { status },
            { preserveState: true, preserveScroll: true, replace: true },
        );

    const send = (url: string, data: { note?: string }) =>
        router.post(url, data, {
            preserveScroll: true,
            onStart: () => setBusy(true),
            onFinish: () => setBusy(false),
            onError: (errs) =>
                Swal.fire({
                    icon: "error",
                    title: "Gagal",
                    text: errs.approval ?? errs.note ?? "Terjadi kesalahan.",
                    buttonsStyling: false,
                    customClass: swalClass,
                }),
        });

    const review = async (a: Approval, approve: boolean) => {
        // Dialog detail ditutup dulu agar input SweetAlert bisa difokus.
        setDetail(null);

        const result = await Swal.fire({
            icon: approve ? "question" : "warning",
            title: approve ? "Setujui pengajuan?" : "Tolak pengajuan?",
            text: `${ACTION_META[a.action].label} ${a.model}: ${itemTitle(a)}`,
            // Hanya penolakan yang menyimpan catatan
            ...(!approve && {
                input: "textarea" as const,
                inputPlaceholder: "Alasan penolakan (wajib)",
                inputAttributes: { maxlength: "1000" },
                inputValidator: (value: string) =>
                    value.trim() ? undefined : "Alasan penolakan wajib diisi.",
            }),
            showCancelButton: true,
            confirmButtonText: approve ? "Ya, setujui" : "Ya, tolak",
            cancelButtonText: "Batal",
            reverseButtons: true,
            buttonsStyling: false,
            customClass: {
                ...swalClass,
                confirmButton: approve ? btnApprove : btnReject,
            },
        });

        if (result.isConfirmed) {
            send(
                `${BASE_URL}/${a.id}/${approve ? "approve" : "reject"}`,
                approve ? {} : { note: result.value },
            );
        }
    };

    return (
        <>
            <Head title="Persetujuan" />

            <div className="relative flex h-full flex-1 flex-col gap-6 overflow-hidden rounded-xl p-4 md:p-6">
                <Blob className="top-40 -left-24 h-80 w-80 bg-gradient-to-br from-indigo-300/40 to-sky-200/30 dark:from-indigo-500/15 dark:to-sky-400/5" />
                <Blob className="top-[28rem] -right-24 h-96 w-96 bg-gradient-to-br from-teal-200/50 to-emerald-100/30 dark:from-teal-400/10 dark:to-emerald-300/5" />

                {/* ============ BANNER ============ */}
                <Reveal className="relative">
                    <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-indigo-700 via-indigo-600 to-teal-500 p-7 text-white shadow-xl shadow-indigo-600/20 sm:p-8">
                        <Blob className="-top-20 -right-16 h-72 w-72 bg-white/15" />
                        <Blob className="-bottom-24 left-1/4 h-64 w-64 bg-amber-200/20" />

                        <div className="relative max-w-2xl">
                            <p className="inline-flex items-center gap-2 rounded-full border border-white/30 bg-white/10 px-3 py-1 text-sm font-medium backdrop-blur">
                                <span className="h-2 w-2 rounded-full bg-amber-300" />
                                {counts.pending ?? 0} menunggu persetujuan
                            </p>
                            <h1 className="mt-4 text-3xl leading-tight font-extrabold tracking-tight sm:text-4xl">
                                Persetujuan
                            </h1>
                            <p className="mt-2 text-base leading-relaxed text-indigo-100">
                                Tinjau pengajuan tambah, ubah, dan hapus data
                                dari operator.
                            </p>
                        </div>
                    </section>
                </Reveal>

                {/* ============ TABEL ============ */}
                <Reveal delay={110} className="relative">
                    <section className={`${card} overflow-hidden`}>
                        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 p-5 dark:border-white/10">
                            <h2 className={titleCls}>Daftar pengajuan</h2>
                            <div className="flex flex-wrap gap-2">
                                {FILTERS.map((f) => (
                                    <button
                                        key={f}
                                        type="button"
                                        onClick={() => filterBy(f)}
                                        className={
                                            filters.status === f
                                                ? btnPrimary
                                                : btnGhost
                                        }
                                    >
                                        {f === "all"
                                            ? "Semua"
                                            : STATUS_META[f].label}
                                        <span className="tabular-nums opacity-70">
                                            {f === "all"
                                                ? (counts.pending ?? 0) +
                                                  (counts.approved ?? 0) +
                                                  (counts.rejected ?? 0)
                                                : (counts[f] ?? 0)}
                                        </span>
                                    </button>
                                ))}
                            </div>
                        </div>

                        <div className="overflow-x-auto">
                            <table className="w-full text-sm">
                                <thead className="bg-slate-50 text-left text-xs font-semibold tracking-wide text-slate-500 uppercase dark:bg-white/[0.04] dark:text-slate-400">
                                    <tr>
                                        <th className="w-14 px-5 py-3">No</th>
                                        <th className="px-5 py-3">Pengajuan</th>
                                        <th className="px-5 py-3">Pengaju</th>
                                        <th className="px-5 py-3">Aksi data</th>
                                        <th className="px-5 py-3">Status</th>
                                        <th className="w-36 px-5 py-3 text-center">
                                            Aksi
                                        </th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-200 text-slate-600 dark:divide-white/10 dark:text-slate-300">
                                    {approvals.data.length === 0 && (
                                        <tr>
                                            <td
                                                colSpan={6}
                                                className="px-5 py-14"
                                            >
                                                <div className="flex flex-col items-center gap-3 text-center">
                                                    <span className="grid h-14 w-14 place-items-center rounded-2xl bg-indigo-100 text-indigo-700 dark:bg-indigo-500/20 dark:text-indigo-300">
                                                        <ClipboardCheck className="h-7 w-7" />
                                                    </span>
                                                    <p className={mutedCls}>
                                                        Belum ada pengajuan.
                                                    </p>
                                                </div>
                                            </td>
                                        </tr>
                                    )}

                                    {approvals.data.map((a, i) => (
                                        <tr
                                            key={a.id}
                                            className="transition hover:bg-slate-50/80 dark:hover:bg-white/[0.03]"
                                        >
                                            <td className="px-5 py-4 tabular-nums">
                                                {(approvals.from ?? 1) + i}
                                            </td>
                                            <td className="px-5 py-4">
                                                <p className="max-w-md font-semibold text-indigo-950 dark:text-white">
                                                    {itemTitle(a)}
                                                </p>
                                                <p className={mutedCls}>
                                                    {a.model}
                                                </p>
                                            </td>
                                            <td className="px-5 py-4 whitespace-nowrap">
                                                <p>{a.requested_by ?? "—"}</p>
                                                <p className={mutedCls}>
                                                    {formatDateTime(
                                                        a.created_at,
                                                    )}
                                                </p>
                                            </td>
                                            <td className="px-5 py-4">
                                                <Pill
                                                    {...ACTION_META[a.action]}
                                                />
                                            </td>
                                            <td className="px-5 py-4">
                                                <Pill
                                                    {...STATUS_META[a.status]}
                                                />
                                            </td>
                                            <td className="px-5 py-4">
                                                <div className="flex justify-center gap-2">
                                                    <button
                                                        type="button"
                                                        title="Lihat detail"
                                                        onClick={() =>
                                                            setDetail(a)
                                                        }
                                                        className={`${iconBtn} ${pill.indigo}`}
                                                    >
                                                        <Eye className="h-4 w-4" />
                                                    </button>
                                                    {a.status === "pending" && (
                                                        <>
                                                            <button
                                                                type="button"
                                                                title="Setujui"
                                                                disabled={busy}
                                                                onClick={() =>
                                                                    review(
                                                                        a,
                                                                        true,
                                                                    )
                                                                }
                                                                className={`${iconBtn} ${pill.teal}`}
                                                            >
                                                                <Check className="h-4 w-4" />
                                                            </button>
                                                            <button
                                                                type="button"
                                                                title="Tolak"
                                                                disabled={busy}
                                                                onClick={() =>
                                                                    review(
                                                                        a,
                                                                        false,
                                                                    )
                                                                }
                                                                className={`${iconBtn} ${pill.rose}`}
                                                            >
                                                                <X className="h-4 w-4" />
                                                            </button>
                                                        </>
                                                    )}
                                                </div>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>

                        {approvals.links.length > 3 && (
                            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 p-5 dark:border-white/10">
                                <p className={mutedCls}>
                                    Menampilkan {approvals.from}–{approvals.to}{" "}
                                    dari {approvals.total} data
                                </p>
                                <nav className="flex flex-wrap gap-1.5">
                                    {approvals.links.map((link, i) => {
                                        const label = link.label
                                            .replace(
                                                "&laquo; Previous",
                                                "Sebelumnya",
                                            )
                                            .replace(
                                                "Next &raquo;",
                                                "Berikutnya",
                                            );
                                        const base =
                                            "rounded-xl border px-3.5 py-2 text-sm font-semibold";

                                        return link.url ? (
                                            <Link
                                                key={i}
                                                href={link.url}
                                                preserveScroll
                                                preserveState
                                                className={`${base} ${link.active ? "border-indigo-700 bg-indigo-700 text-white" : "border-slate-200 text-slate-600 hover:bg-indigo-50 dark:border-white/10 dark:text-slate-300 dark:hover:bg-white/10"}`}
                                            >
                                                {label}
                                            </Link>
                                        ) : (
                                            <span
                                                key={i}
                                                className={`${base} border-slate-200 text-slate-400 opacity-60 dark:border-white/10`}
                                            >
                                                {label}
                                            </span>
                                        );
                                    })}
                                </nav>
                            </div>
                        )}
                    </section>
                </Reveal>
            </div>

            {/* ============ MODAL DETAIL ============ */}
            <Dialog open={!!detail} onOpenChange={(v) => !v && setDetail(null)}>
                <DialogContent className="max-h-[90vh] overflow-y-auto rounded-3xl border-slate-200 bg-white p-6 sm:max-w-3xl sm:p-8 dark:border-white/10 dark:bg-indigo-950">
                    {detail && (
                        <>
                            <DialogHeader>
                                <DialogTitle className={titleCls}>
                                    {itemTitle(detail)}
                                </DialogTitle>
                                <DialogDescription className={mutedCls}>
                                    {ACTION_META[detail.action].label}{" "}
                                    {detail.model} oleh{" "}
                                    {detail.requested_by ?? "—"},{" "}
                                    {formatDateTime(detail.created_at)}
                                </DialogDescription>
                            </DialogHeader>

                            <div className="grid gap-4">
                                {changedFields(detail).length === 0 && (
                                    <p className={mutedCls}>
                                        Tidak ada perubahan yang terdeteksi.
                                    </p>
                                )}

                                {changedFields(detail).map((field) => (
                                    <div key={field} className="grid gap-2">
                                        <p className="text-sm font-semibold text-slate-700 dark:text-slate-200">
                                            {FIELD_LABELS[field] ?? field}
                                        </p>
                                        <div
                                            className={`grid gap-3 text-sm text-slate-700 dark:text-slate-200 ${detail.action === "update" ? "sm:grid-cols-2" : ""}`}
                                        >
                                            {detail.action !== "create" && (
                                                <div className="min-w-0 rounded-2xl border border-rose-200 bg-rose-50 p-3 break-words dark:border-rose-500/20 dark:bg-rose-500/5">
                                                    <p className="mb-1 text-xs font-semibold text-slate-500 uppercase">
                                                        {detail.action ===
                                                        "delete"
                                                            ? "Akan dihapus"
                                                            : "Sebelum"}
                                                    </p>
                                                    <Value
                                                        field={field}
                                                        value={
                                                            detail.original?.[
                                                                field
                                                            ]
                                                        }
                                                    />
                                                </div>
                                            )}
                                            {detail.action !== "delete" && (
                                                <div className="min-w-0 rounded-2xl border border-teal-200 bg-teal-50 p-3 break-words dark:border-teal-500/20 dark:bg-teal-500/5">
                                                    <p className="mb-1 text-xs font-semibold text-slate-500 uppercase">
                                                        {detail.action ===
                                                        "create"
                                                            ? "Data baru"
                                                            : "Sesudah"}
                                                    </p>
                                                    <Value
                                                        field={field}
                                                        value={
                                                            detail.payload?.[
                                                                field
                                                            ]
                                                        }
                                                    />
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                ))}
                            </div>

                            {detail.status !== "pending" && (
                                <div className="rounded-2xl border border-slate-200 p-4 dark:border-white/10">
                                    <Pill {...STATUS_META[detail.status]} />
                                    <p className={`${mutedCls} mt-2`}>
                                        Oleh {detail.reviewed_by ?? "—"}
                                        {detail.reviewed_at &&
                                            `, ${formatDateTime(detail.reviewed_at)}`}
                                    </p>
                                    {detail.note && (
                                        <p className={mutedCls}>
                                            Catatan: {detail.note}
                                        </p>
                                    )}
                                </div>
                            )}

                            {detail.status === "pending" && (
                                <div className="flex justify-end gap-3 border-t border-slate-200 pt-5 dark:border-white/10">
                                    <button
                                        type="button"
                                        disabled={busy}
                                        onClick={() => review(detail, false)}
                                        className={btnReject}
                                    >
                                        Tolak
                                    </button>
                                    <button
                                        type="button"
                                        disabled={busy}
                                        onClick={() => review(detail, true)}
                                        className={btnApprove}
                                    >
                                        Setujui
                                    </button>
                                </div>
                            )}
                        </>
                    )}
                </DialogContent>
            </Dialog>
        </>
    );
}

ApprovalIndex.layout = {
    breadcrumbs: [{ title: "Persetujuan", href: BASE_URL }],
};
