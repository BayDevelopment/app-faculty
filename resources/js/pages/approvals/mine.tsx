import { Head, Link, usePage } from "@inertiajs/react";
import {
    AlertCircle,
    CheckCircle2,
    ChevronLeft,
    ChevronRight,
    Clock3,
    Eye,
    FileCheck2,
    FileText,
    Image as ImageIcon,
    Inbox,
    XCircle,
} from "lucide-react";
import { useState } from "react";

import AppLayout from "@/layouts/app-layout";

type ApprovalStatus = "pending" | "approved" | "rejected";

type Approval = {
    id: number;
    model: string;
    model_id: number | null;
    action: string;
    status: ApprovalStatus;
    payload: Record<string, unknown> | null;
    original: Record<string, unknown> | null;
    note: string | null;
    requested_by: string | null;
    reviewed_by: string | null;
    reviewed_at: string | null;
    created_at: string;
};

type Counts = {
    pending: number;
    approved: number;
    rejected: number;
};

type PaginationLink = {
    url: string | null;
    label: string;
    active: boolean;
};

type PaginatedApprovals = {
    data: Approval[];
    current_page: number;
    last_page: number;
    per_page: number;
    total: number;
    from: number | null;
    to: number | null;
    links: PaginationLink[];
};

type PageProps = {
    approvals: PaginatedApprovals;
    counts: Counts;
};

const breadcrumbs = [
    {
        title: "Pengajuan Saya",
        href: "/pengajuan-saya",
    },
];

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
    image: "Gambar",
    hero_image: "Gambar Hero",
    photo: "Foto",
    head_photo: "Foto Utama",
    gambar: "Gambar",
};

function formatDateTime(value: string | null): string {
    if (!value) return "-";

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) {
        return value;
    }

    return new Intl.DateTimeFormat("id-ID", {
        dateStyle: "medium",
        timeStyle: "short",
    }).format(date);
}

function normalize(value: unknown): string {
    if (value === null || value === undefined) {
        return "-";
    }

    if (typeof value === "boolean") {
        return value ? "Ya" : "Tidak";
    }

    if (Array.isArray(value)) {
        return value
            .map((item) => normalize(item))
            .filter(Boolean)
            .join(", ");
    }

    if (typeof value === "object") {
        return JSON.stringify(value, null, 2);
    }

    return String(value);
}

function itemTitle(approval: Approval): string {
    const payload = approval.payload;

    if (!payload) {
        return `${approval.model} #${approval.model_id ?? "-"}`;
    }

    const title =
        payload.title ??
        payload.name ??
        payload.program_name ??
        payload.service_name;

    if (title) {
        return String(title);
    }

    return `${approval.model} #${approval.model_id ?? "-"}`;
}

function actionLabel(action: string): string {
    switch (action) {
        case "create":
            return "Tambah";

        case "update":
            return "Perubahan";

        case "delete":
            return "Hapus";

        default:
            return action;
    }
}

function actionClass(action: string): string {
    switch (action) {
        case "create":
            return "bg-blue-50 text-blue-700 ring-blue-600/20";

        case "update":
            return "bg-amber-50 text-amber-700 ring-amber-600/20";

        case "delete":
            return "bg-red-50 text-red-700 ring-red-600/20";

        default:
            return "bg-gray-50 text-gray-700 ring-gray-600/20";
    }
}

function statusLabel(status: ApprovalStatus): string {
    switch (status) {
        case "pending":
            return "Menunggu";

        case "approved":
            return "Disetujui";

        case "rejected":
            return "Ditolak";

        default:
            return status;
    }
}

function statusClass(status: ApprovalStatus): string {
    switch (status) {
        case "pending":
            return "bg-amber-50 text-amber-700 ring-amber-600/20";

        case "approved":
            return "bg-emerald-50 text-emerald-700 ring-emerald-600/20";

        case "rejected":
            return "bg-red-50 text-red-700 ring-red-600/20";

        default:
            return "bg-gray-50 text-gray-700 ring-gray-600/20";
    }
}

function StatusIcon({ status }: { status: ApprovalStatus }) {
    if (status === "approved") {
        return <CheckCircle2 className="h-4 w-4" />;
    }

    if (status === "rejected") {
        return <XCircle className="h-4 w-4" />;
    }

    return <Clock3 className="h-4 w-4" />;
}

function getImageUrl(data: Record<string, unknown> | null): string | null {
    if (!data) return null;

    for (const field of IMAGE_FIELDS) {
        const value = data[field];

        if (typeof value === "string" && value.trim() !== "") {
            return value;
        }
    }

    return null;
}

function Picture({
    data,
    title,
}: {
    data: Record<string, unknown> | null;
    title: string;
}) {
    const image = getImageUrl(data);

    if (!image) {
        return (
            <div className="flex h-32 items-center justify-center rounded-xl border border-dashed bg-muted/30">
                <div className="text-center text-muted-foreground">
                    <ImageIcon className="mx-auto mb-2 h-7 w-7" />
                    <p className="text-xs">Tidak ada gambar</p>
                </div>
            </div>
        );
    }

    return (
        <div className="overflow-hidden rounded-xl border bg-muted/20">
            <img
                src={image}
                alt={title}
                className="max-h-72 w-full object-cover"
            />
        </div>
    );
}

function Value({ label, value }: { label: string; value: unknown }) {
    const normalized = normalize(value);

    return (
        <div className="rounded-xl border bg-muted/20 p-3">
            <p className="mb-1 text-xs font-medium text-muted-foreground">
                {label}
            </p>

            <p className="whitespace-pre-wrap break-words text-sm text-foreground">
                {normalized}
            </p>
        </div>
    );
}

function DetailModal({
    approval,
    onClose,
}: {
    approval: Approval;
    onClose: () => void;
}) {
    const payload = approval.payload ?? {};
    const original = approval.original ?? {};

    const payloadEntries = Object.entries(payload).filter(
        ([key]) => !HIDDEN_FIELDS.includes(key),
    );

    return (
        <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm"
            onMouseDown={(event) => {
                if (event.target === event.currentTarget) {
                    onClose();
                }
            }}
        >
            <div className="flex max-h-[90vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl bg-background shadow-2xl">
                {/* Header */}
                <div className="flex items-start justify-between border-b px-6 py-5">
                    <div className="min-w-0">
                        <div className="mb-2 flex flex-wrap items-center gap-2">
                            <span
                                className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium ring-1 ring-inset ${statusClass(
                                    approval.status,
                                )}`}
                            >
                                <StatusIcon status={approval.status} />
                                {statusLabel(approval.status)}
                            </span>

                            <span
                                className={`rounded-full px-2.5 py-1 text-xs font-medium ring-1 ring-inset ${actionClass(
                                    approval.action,
                                )}`}
                            >
                                {actionLabel(approval.action)}
                            </span>
                        </div>

                        <h2 className="truncate text-xl font-semibold">
                            {itemTitle(approval)}
                        </h2>

                        <p className="mt-1 text-sm text-muted-foreground">
                            {approval.model} · Pengajuan #{approval.id}
                        </p>
                    </div>

                    <button
                        type="button"
                        onClick={onClose}
                        className="ml-4 rounded-lg p-2 text-muted-foreground transition hover:bg-muted hover:text-foreground"
                        aria-label="Tutup"
                    >
                        <XCircle className="h-5 w-5" />
                    </button>
                </div>

                {/* Content */}
                <div className="overflow-y-auto px-6 py-6">
                    <div className="grid gap-6 lg:grid-cols-[1fr_280px]">
                        <div className="space-y-6">
                            {/* Image */}
                            {getImageUrl(payload) && (
                                <section>
                                    <div className="mb-3 flex items-center gap-2">
                                        <ImageIcon className="h-4 w-4" />
                                        <h3 className="font-semibold">
                                            Preview
                                        </h3>
                                    </div>

                                    <Picture
                                        data={payload}
                                        title={itemTitle(approval)}
                                    />
                                </section>
                            )}

                            {/* Payload */}
                            <section>
                                <div className="mb-3 flex items-center gap-2">
                                    <FileText className="h-4 w-4" />
                                    <h3 className="font-semibold">
                                        Data Pengajuan
                                    </h3>
                                </div>

                                <div className="grid gap-3 sm:grid-cols-2">
                                    {payloadEntries.map(([key, value]) => (
                                        <Value
                                            key={key}
                                            label={
                                                FIELD_LABELS[key] ??
                                                key
                                                    .replaceAll("_", " ")
                                                    .replace(/\b\w/g, (char) =>
                                                        char.toUpperCase(),
                                                    )
                                            }
                                            value={value}
                                        />
                                    ))}
                                </div>
                            </section>

                            {/* Original */}
                            {approval.original &&
                                Object.keys(original).length > 0 && (
                                    <details className="rounded-xl border">
                                        <summary className="cursor-pointer px-4 py-3 text-sm font-medium">
                                            Lihat data sebelum perubahan
                                        </summary>

                                        <div className="grid gap-3 border-t p-4 sm:grid-cols-2">
                                            {Object.entries(original)
                                                .filter(
                                                    ([key]) =>
                                                        !HIDDEN_FIELDS.includes(
                                                            key,
                                                        ),
                                                )
                                                .map(([key, value]) => (
                                                    <Value
                                                        key={key}
                                                        label={
                                                            FIELD_LABELS[key] ??
                                                            key
                                                                .replaceAll(
                                                                    "_",
                                                                    " ",
                                                                )
                                                                .replace(
                                                                    /\b\w/g,
                                                                    (char) =>
                                                                        char.toUpperCase(),
                                                                )
                                                        }
                                                        value={value}
                                                    />
                                                ))}
                                        </div>
                                    </details>
                                )}

                            {/* Rejection note */}
                            {approval.status === "rejected" &&
                                approval.note && (
                                    <section className="rounded-xl border border-red-200 bg-red-50 p-4">
                                        <div className="flex gap-3">
                                            <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-red-600" />

                                            <div>
                                                <h3 className="font-semibold text-red-800">
                                                    Alasan Penolakan
                                                </h3>

                                                <p className="mt-1 whitespace-pre-wrap text-sm leading-6 text-red-700">
                                                    {approval.note}
                                                </p>
                                            </div>
                                        </div>
                                    </section>
                                )}
                        </div>

                        {/* Information */}
                        <aside className="space-y-4">
                            <div className="rounded-xl border p-4">
                                <h3 className="mb-4 font-semibold">
                                    Informasi Pengajuan
                                </h3>

                                <div className="space-y-4">
                                    <div>
                                        <p className="text-xs text-muted-foreground">
                                            Status
                                        </p>

                                        <div className="mt-1">
                                            <span
                                                className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium ring-1 ring-inset ${statusClass(
                                                    approval.status,
                                                )}`}
                                            >
                                                <StatusIcon
                                                    status={approval.status}
                                                />
                                                {statusLabel(approval.status)}
                                            </span>
                                        </div>
                                    </div>

                                    <div>
                                        <p className="text-xs text-muted-foreground">
                                            Jenis
                                        </p>

                                        <p className="mt-1 text-sm font-medium">
                                            {approval.model}
                                        </p>
                                    </div>

                                    <div>
                                        <p className="text-xs text-muted-foreground">
                                            Aksi
                                        </p>

                                        <p className="mt-1 text-sm font-medium">
                                            {actionLabel(approval.action)}
                                        </p>
                                    </div>

                                    <div>
                                        <p className="text-xs text-muted-foreground">
                                            Diajukan
                                        </p>

                                        <p className="mt-1 text-sm font-medium">
                                            {formatDateTime(
                                                approval.created_at,
                                            )}
                                        </p>
                                    </div>

                                    {approval.reviewed_by && (
                                        <div>
                                            <p className="text-xs text-muted-foreground">
                                                Diproses oleh
                                            </p>

                                            <p className="mt-1 text-sm font-medium">
                                                {approval.reviewed_by}
                                            </p>
                                        </div>
                                    )}

                                    {approval.reviewed_at && (
                                        <div>
                                            <p className="text-xs text-muted-foreground">
                                                Waktu diproses
                                            </p>

                                            <p className="mt-1 text-sm font-medium">
                                                {formatDateTime(
                                                    approval.reviewed_at,
                                                )}
                                            </p>
                                        </div>
                                    )}
                                </div>
                            </div>

                            {/* Timeline */}
                            <div className="rounded-xl border p-4">
                                <h3 className="mb-4 font-semibold">
                                    Status Pengajuan
                                </h3>

                                <div className="relative space-y-5 pl-7">
                                    <div className="absolute bottom-4 left-[9px] top-2 w-px bg-border" />

                                    <div className="relative">
                                        <div className="absolute -left-7 flex h-5 w-5 items-center justify-center rounded-full bg-primary text-primary-foreground">
                                            <FileCheck2 className="h-3 w-3" />
                                        </div>

                                        <p className="text-sm font-medium">
                                            Pengajuan dibuat
                                        </p>

                                        <p className="mt-0.5 text-xs text-muted-foreground">
                                            {formatDateTime(
                                                approval.created_at,
                                            )}
                                        </p>
                                    </div>

                                    <div className="relative">
                                        <div
                                            className={`absolute -left-7 flex h-5 w-5 items-center justify-center rounded-full ${
                                                approval.status === "pending"
                                                    ? "bg-amber-100 text-amber-700"
                                                    : approval.status ===
                                                        "approved"
                                                      ? "bg-emerald-100 text-emerald-700"
                                                      : "bg-red-100 text-red-700"
                                            }`}
                                        >
                                            <StatusIcon
                                                status={approval.status}
                                            />
                                        </div>

                                        <p className="text-sm font-medium">
                                            {statusLabel(approval.status)}
                                        </p>

                                        <p className="mt-0.5 text-xs text-muted-foreground">
                                            {approval.reviewed_at
                                                ? formatDateTime(
                                                      approval.reviewed_at,
                                                  )
                                                : "Menunggu pemeriksaan Super Admin"}
                                        </p>
                                    </div>
                                </div>
                            </div>
                        </aside>
                    </div>
                </div>

                {/* Footer */}
                <div className="flex justify-end border-t px-6 py-4">
                    <button
                        type="button"
                        onClick={onClose}
                        className="rounded-lg border px-4 py-2 text-sm font-medium transition hover:bg-muted"
                    >
                        Tutup
                    </button>
                </div>
            </div>
        </div>
    );
}

export default function Mine() {
    const { approvals, counts } = usePage<PageProps>().props;

    const [selectedApproval, setSelectedApproval] = useState<Approval | null>(
        null,
    );

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title="Pengajuan Saya" />

            <div className="flex flex-1 flex-col gap-6 p-4 md:p-6">
                {/* Header */}
                <div className="flex flex-col gap-2 md:flex-row md:items-end md:justify-between">
                    <div>
                        <div className="mb-2 flex items-center gap-2 text-sm text-muted-foreground">
                            <Inbox className="h-4 w-4" />
                            Pengajuan Saya
                        </div>

                        <h1 className="text-2xl font-bold tracking-tight">
                            Pengajuan Saya
                        </h1>

                        <p className="mt-1 max-w-2xl text-sm text-muted-foreground">
                            Pantau status pengajuan konten yang telah kamu kirim
                            untuk mendapatkan persetujuan.
                        </p>
                    </div>
                </div>

                {/* Stats */}
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                    <div className="relative overflow-hidden rounded-2xl border bg-background p-5 shadow-sm">
                        <div className="absolute -right-8 -top-8 h-24 w-24 rounded-full bg-amber-500/10" />

                        <div className="relative flex items-center justify-between">
                            <div>
                                <p className="text-sm text-muted-foreground">
                                    Menunggu
                                </p>

                                <p className="mt-2 text-3xl font-bold">
                                    {counts.pending}
                                </p>

                                <p className="mt-1 text-xs text-muted-foreground">
                                    Menunggu persetujuan
                                </p>
                            </div>

                            <div className="rounded-xl bg-amber-50 p-3 text-amber-600">
                                <Clock3 className="h-6 w-6" />
                            </div>
                        </div>
                    </div>

                    <div className="relative overflow-hidden rounded-2xl border bg-background p-5 shadow-sm">
                        <div className="absolute -right-8 -top-8 h-24 w-24 rounded-full bg-emerald-500/10" />

                        <div className="relative flex items-center justify-between">
                            <div>
                                <p className="text-sm text-muted-foreground">
                                    Disetujui
                                </p>

                                <p className="mt-2 text-3xl font-bold">
                                    {counts.approved}
                                </p>

                                <p className="mt-1 text-xs text-muted-foreground">
                                    Pengajuan berhasil
                                </p>
                            </div>

                            <div className="rounded-xl bg-emerald-50 p-3 text-emerald-600">
                                <CheckCircle2 className="h-6 w-6" />
                            </div>
                        </div>
                    </div>

                    <div className="relative overflow-hidden rounded-2xl border bg-background p-5 shadow-sm">
                        <div className="absolute -right-8 -top-8 h-24 w-24 rounded-full bg-red-500/10" />

                        <div className="relative flex items-center justify-between">
                            <div>
                                <p className="text-sm text-muted-foreground">
                                    Ditolak
                                </p>

                                <p className="mt-2 text-3xl font-bold">
                                    {counts.rejected}
                                </p>

                                <p className="mt-1 text-xs text-muted-foreground">
                                    Perlu diperbaiki
                                </p>
                            </div>

                            <div className="rounded-xl bg-red-50 p-3 text-red-600">
                                <XCircle className="h-6 w-6" />
                            </div>
                        </div>
                    </div>
                </div>

                {/* Table */}
                <div className="overflow-hidden rounded-2xl border bg-background shadow-sm">
                    <div className="border-b px-5 py-4">
                        <div className="flex items-center justify-between gap-4">
                            <div>
                                <h2 className="font-semibold">
                                    Riwayat Pengajuan
                                </h2>

                                <p className="mt-1 text-xs text-muted-foreground">
                                    Menampilkan pengajuan yang kamu buat.
                                </p>
                            </div>

                            <span className="rounded-full bg-muted px-3 py-1 text-xs font-medium">
                                {approvals.total} pengajuan
                            </span>
                        </div>
                    </div>

                    {approvals.data.length === 0 ? (
                        <div className="flex flex-col items-center justify-center px-6 py-16 text-center">
                            <div className="mb-4 rounded-2xl bg-muted p-4">
                                <Inbox className="h-8 w-8 text-muted-foreground" />
                            </div>

                            <h3 className="font-semibold">
                                Belum ada pengajuan
                            </h3>

                            <p className="mt-1 max-w-md text-sm text-muted-foreground">
                                Pengajuan yang kamu kirim akan muncul di halaman
                                ini.
                            </p>
                        </div>
                    ) : (
                        <>
                            {/* Desktop */}
                            <div className="hidden overflow-x-auto md:block">
                                <table className="w-full text-sm">
                                    <thead>
                                        <tr className="border-b bg-muted/30">
                                            <th className="px-5 py-3 text-left font-medium text-muted-foreground">
                                                Pengajuan
                                            </th>

                                            <th className="px-5 py-3 text-left font-medium text-muted-foreground">
                                                Aksi
                                            </th>

                                            <th className="px-5 py-3 text-left font-medium text-muted-foreground">
                                                Status
                                            </th>

                                            <th className="px-5 py-3 text-left font-medium text-muted-foreground">
                                                Tanggal
                                            </th>

                                            <th className="px-5 py-3 text-right font-medium text-muted-foreground">
                                                Detail
                                            </th>
                                        </tr>
                                    </thead>

                                    <tbody className="divide-y">
                                        {approvals.data.map((approval) => (
                                            <tr
                                                key={approval.id}
                                                className="transition hover:bg-muted/20"
                                            >
                                                <td className="px-5 py-4">
                                                    <div className="flex items-center gap-3">
                                                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                                                            <FileText className="h-5 w-5" />
                                                        </div>

                                                        <div className="min-w-0">
                                                            <p className="truncate font-medium">
                                                                {itemTitle(
                                                                    approval,
                                                                )}
                                                            </p>

                                                            <p className="mt-0.5 text-xs text-muted-foreground">
                                                                {approval.model}{" "}
                                                                #
                                                                {
                                                                    approval.model_id
                                                                }
                                                            </p>
                                                        </div>
                                                    </div>
                                                </td>

                                                <td className="px-5 py-4">
                                                    <span
                                                        className={`inline-flex rounded-full px-2.5 py-1 text-xs font-medium ring-1 ring-inset ${actionClass(
                                                            approval.action,
                                                        )}`}
                                                    >
                                                        {actionLabel(
                                                            approval.action,
                                                        )}
                                                    </span>
                                                </td>

                                                <td className="px-5 py-4">
                                                    <span
                                                        className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium ring-1 ring-inset ${statusClass(
                                                            approval.status,
                                                        )}`}
                                                    >
                                                        <StatusIcon
                                                            status={
                                                                approval.status
                                                            }
                                                        />

                                                        {statusLabel(
                                                            approval.status,
                                                        )}
                                                    </span>
                                                </td>

                                                <td className="px-5 py-4 text-muted-foreground">
                                                    {formatDateTime(
                                                        approval.created_at,
                                                    )}
                                                </td>

                                                <td className="px-5 py-4 text-right">
                                                    <button
                                                        type="button"
                                                        onClick={() =>
                                                            setSelectedApproval(
                                                                approval,
                                                            )
                                                        }
                                                        className="inline-flex items-center gap-2 rounded-lg border px-3 py-2 text-xs font-medium transition hover:bg-muted"
                                                    >
                                                        <Eye className="h-4 w-4" />
                                                        Detail
                                                    </button>
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>

                            {/* Mobile */}
                            <div className="divide-y md:hidden">
                                {approvals.data.map((approval) => (
                                    <div
                                        key={approval.id}
                                        className="space-y-4 p-4"
                                    >
                                        <div className="flex items-start justify-between gap-3">
                                            <div className="flex min-w-0 gap-3">
                                                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                                                    <FileText className="h-5 w-5" />
                                                </div>

                                                <div className="min-w-0">
                                                    <p className="truncate font-medium">
                                                        {itemTitle(approval)}
                                                    </p>

                                                    <p className="mt-1 text-xs text-muted-foreground">
                                                        {approval.model}
                                                    </p>
                                                </div>
                                            </div>

                                            <span
                                                className={`inline-flex shrink-0 items-center gap-1 rounded-full px-2 py-1 text-[11px] font-medium ring-1 ring-inset ${statusClass(
                                                    approval.status,
                                                )}`}
                                            >
                                                <StatusIcon
                                                    status={approval.status}
                                                />

                                                {statusLabel(approval.status)}
                                            </span>
                                        </div>

                                        <div className="flex items-center justify-between">
                                            <div className="space-y-1">
                                                <span
                                                    className={`inline-flex rounded-full px-2.5 py-1 text-xs font-medium ring-1 ring-inset ${actionClass(
                                                        approval.action,
                                                    )}`}
                                                >
                                                    {actionLabel(
                                                        approval.action,
                                                    )}
                                                </span>

                                                <p className="text-xs text-muted-foreground">
                                                    {formatDateTime(
                                                        approval.created_at,
                                                    )}
                                                </p>
                                            </div>

                                            <button
                                                type="button"
                                                onClick={() =>
                                                    setSelectedApproval(
                                                        approval,
                                                    )
                                                }
                                                className="inline-flex items-center gap-2 rounded-lg border px-3 py-2 text-xs font-medium transition hover:bg-muted"
                                            >
                                                <Eye className="h-4 w-4" />
                                                Detail
                                            </button>
                                        </div>
                                    </div>
                                ))}
                            </div>

                            {/* Pagination */}
                            {approvals.last_page > 1 && (
                                <div className="flex flex-col gap-3 border-t px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
                                    <p className="text-xs text-muted-foreground">
                                        Menampilkan{" "}
                                        <span className="font-medium text-foreground">
                                            {approvals.from ?? 0}
                                        </span>{" "}
                                        sampai{" "}
                                        <span className="font-medium text-foreground">
                                            {approvals.to ?? 0}
                                        </span>{" "}
                                        dari{" "}
                                        <span className="font-medium text-foreground">
                                            {approvals.total}
                                        </span>{" "}
                                        pengajuan
                                    </p>

                                    <div className="flex items-center gap-1">
                                        {approvals.links.map((link, index) => {
                                            const isPrevious = index === 0;

                                            const isNext =
                                                index ===
                                                approvals.links.length - 1;

                                            if (!link.url) {
                                                return (
                                                    <span
                                                        key={`${link.label}-${index}`}
                                                        className="flex h-9 min-w-9 items-center justify-center rounded-lg border px-2 text-xs text-muted-foreground opacity-50"
                                                    >
                                                        {isPrevious ? (
                                                            <ChevronLeft className="h-4 w-4" />
                                                        ) : isNext ? (
                                                            <ChevronRight className="h-4 w-4" />
                                                        ) : (
                                                            <span
                                                                dangerouslySetInnerHTML={{
                                                                    __html: link.label,
                                                                }}
                                                            />
                                                        )}
                                                    </span>
                                                );
                                            }

                                            return (
                                                <Link
                                                    key={`${link.label}-${index}`}
                                                    href={link.url}
                                                    preserveScroll
                                                    className={`flex h-9 min-w-9 items-center justify-center rounded-lg border px-2 text-xs font-medium transition ${
                                                        link.active
                                                            ? "border-primary bg-primary text-primary-foreground"
                                                            : "hover:bg-muted"
                                                    }`}
                                                >
                                                    {isPrevious ? (
                                                        <ChevronLeft className="h-4 w-4" />
                                                    ) : isNext ? (
                                                        <ChevronRight className="h-4 w-4" />
                                                    ) : (
                                                        <span
                                                            dangerouslySetInnerHTML={{
                                                                __html: link.label,
                                                            }}
                                                        />
                                                    )}
                                                </Link>
                                            );
                                        })}
                                    </div>
                                </div>
                            )}
                        </>
                    )}
                </div>
            </div>

            {/* Detail modal */}
            {selectedApproval && (
                <DetailModal
                    approval={selectedApproval}
                    onClose={() => setSelectedApproval(null)}
                />
            )}
        </AppLayout>
    );
}
