// resources/js/pages/hero/index.tsx
import { Head, router, useForm, usePage } from "@inertiajs/react";
import {
    ImageIcon,
    ImageOff,
    Images,
    Pencil,
    Plus,
    Trash2,
    TriangleAlert,
} from "lucide-react";
import {
    useEffect,
    useRef,
    useState,
    type FormEvent,
    type ReactNode,
} from "react";
import Cropper, { type Area } from "react-easy-crop";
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
/*  KONFIGURASI GAMBAR                                                  */
/*  Ubah angka di bawah ini jika ukuran/rasio foto beranda berubah.     */
/*  Contoh 1200 x 800 -> rasio otomatis 3 : 2.                          */
/* ------------------------------------------------------------------ */

const IMAGE_OUT_W = 800;
const IMAGE_OUT_H = 800;
const IMAGE_ASPECT = IMAGE_OUT_W / IMAGE_OUT_H;
const IMAGE_MAX_BYTES = 3 * 1024 * 1024; // sama dengan batas server (3 MB)
const IMAGE_ALLOWED = ["image/jpeg", "image/png", "image/webp"];

/** Teks rasio untuk label, mis. "1 : 1" atau "3 : 2". */
const gcd = (a: number, b: number): number => (b === 0 ? a : gcd(b, a % b));
const RATIO_LABEL = `${IMAGE_OUT_W / gcd(IMAGE_OUT_W, IMAGE_OUT_H)} : ${
    IMAGE_OUT_H / gcd(IMAGE_OUT_W, IMAGE_OUT_H)
}`;

/* ------------------------------------------------------------------ */
/*  IMAGE CROP HELPERS                                                  */
/* ------------------------------------------------------------------ */

const createCropImage = (url: string) =>
    new Promise<HTMLImageElement>((resolve, reject) => {
        const image = new Image();
        image.onload = () => resolve(image);
        image.onerror = () => reject(new Error("Gagal membaca gambar."));
        image.src = url;
    });

const canvasToBlob = (canvas: HTMLCanvasElement, quality: number) =>
    new Promise<globalThis.Blob>((resolve, reject) => {
        canvas.toBlob(
            (blob) =>
                blob
                    ? resolve(blob)
                    : reject(new Error("Gagal membuat gambar hasil crop.")),
            "image/jpeg",
            quality,
        );
    });

/** Hasil crop berupa JPEG persis IMAGE_OUT_W x IMAGE_OUT_H, kualitas diturunkan bertahap bila melebihi batas. */
const getCroppedImage = async (
    imageSrc: string,
    pixelCrop: Area,
): Promise<globalThis.Blob> => {
    const image = await createCropImage(imageSrc);
    const canvas = document.createElement("canvas");
    const ctx = canvas.getContext("2d");

    if (!ctx) {
        throw new Error("Canvas tidak tersedia.");
    }

    canvas.width = IMAGE_OUT_W;
    canvas.height = IMAGE_OUT_H;

    // JPEG tidak mendukung transparansi, jadi latar diberi warna putih
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, IMAGE_OUT_W, IMAGE_OUT_H);

    ctx.drawImage(
        image,
        pixelCrop.x,
        pixelCrop.y,
        pixelCrop.width,
        pixelCrop.height,
        0,
        0,
        IMAGE_OUT_W,
        IMAGE_OUT_H,
    );

    let blob = await canvasToBlob(canvas, 0.9);

    for (const quality of [0.8, 0.7, 0.6]) {
        if (blob.size <= IMAGE_MAX_BYTES) {
            break;
        }

        blob = await canvasToBlob(canvas, quality);
    }

    return blob;
};

/* ------------------------------------------------------------------ */
/*  TYPES                                                               */
/* ------------------------------------------------------------------ */

type HeroPhoto = {
    id: number;
    posisi: number;
    url: string;
    alt: string | null;
    is_active: boolean;
};

type Props = {
    photos: HeroPhoto[];
};

type PhotoForm = {
    gambar: File | null;
    alt: string;
    posisi: string;
    is_active: boolean;
};

const emptyForm: PhotoForm = {
    gambar: null,
    alt: "",
    posisi: "",
    is_active: true,
};

/* ------------------------------------------------------------------ */
/*  STYLE & HELPER (sama dengan halaman fakultas)                       */
/* ------------------------------------------------------------------ */

const card =
    "h-full rounded-3xl border border-slate-200 bg-white/80 p-6 shadow-lg shadow-indigo-900/5 backdrop-blur dark:border-white/10 dark:bg-white/[0.04] dark:shadow-none";
const titleCls = "text-lg font-bold text-indigo-950 dark:text-white";
const mutedCls = "text-sm text-slate-500 dark:text-slate-400";
const bodyCls = "text-slate-600 dark:text-slate-300";

const inputCls =
    "w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-indigo-500 focus:ring-4 focus:ring-indigo-500/15 dark:border-white/10 dark:bg-white/[0.04] dark:text-white dark:placeholder:text-slate-500";
const btnPrimary =
    "inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-700 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-800 disabled:cursor-not-allowed disabled:opacity-60";
const btnGhost =
    "inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-5 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-60 dark:border-white/10 dark:bg-white/[0.04] dark:text-slate-200 dark:hover:bg-white/10";

const esc = (v: string) =>
    v.replace(
        /[&<>"']/g,
        (c) =>
            ({
                "&": "&amp;",
                "<": "&lt;",
                ">": "&gt;",
                '"': "&quot;",
                "'": "&#39;",
            })[c] as string,
    );

const revokeObjectUrl = (url: string | null) => {
    if (url?.startsWith("blob:")) {
        URL.revokeObjectURL(url);
    }
};

const trashIcon =
    '<svg xmlns="http://www.w3.org/2000/svg" width="34" height="34" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 6h18"/><path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"/><path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"/><line x1="10" x2="10" y1="11" y2="17"/><line x1="14" x2="14" y1="11" y2="17"/></svg>';

const swalDeleteClass = {
    container: "backdrop-blur-sm!",
    popup: "rounded-3xl! border! border-slate-200! bg-white! p-8! shadow-2xl! dark:border-white/10! dark:bg-indigo-950!",
    icon: "size-20! rounded-2xl! border-0! bg-rose-100! text-rose-600! dark:bg-rose-500/20! dark:text-rose-300!",
    title: "text-xl! font-bold! text-indigo-950! dark:text-white!",
    htmlContainer:
        "text-sm! leading-relaxed! text-slate-500! dark:text-slate-400!",
    actions: "w-full! gap-3!",
    confirmButton:
        "rounded-xl! bg-rose-600! px-5! py-2.5! text-sm! font-semibold! text-white! shadow-none! transition hover:bg-rose-700! focus:ring-4! focus:ring-rose-500/30!",
    cancelButton:
        "rounded-xl! border! border-slate-200! bg-white! px-5! py-2.5! text-sm! font-semibold! text-slate-700! shadow-none! transition hover:bg-slate-50! dark:border-white/10! dark:bg-white/[0.04]! dark:text-slate-200! dark:hover:bg-white/10!",
};

const swalToastClass = {
    popup: "rounded-2xl! border! border-slate-200! bg-white! text-indigo-950! shadow-xl! dark:border-white/10! dark:bg-indigo-950! dark:text-white!",
    title: "text-sm! font-semibold!",
};

const stagger = (i: number, cols = 3) => (i % cols) * 110;

/* ------------------------------------------------------------------ */
/*  KOMPONEN KECIL                                                      */
/* ------------------------------------------------------------------ */

function Field({
    label,
    error,
    required,
    className = "",
    children,
}: {
    label: string;
    error?: string;
    required?: boolean;
    className?: string;
    children: ReactNode;
}) {
    return (
        <div className={`grid gap-1.5 ${className}`}>
            <label className="text-sm font-semibold text-slate-700 dark:text-slate-200">
                {label}
                {required && <span className="ml-0.5 text-rose-500">*</span>}
            </label>
            {children}
            {error && (
                <p className="text-xs font-medium text-rose-600 dark:text-rose-400">
                    {error}
                </p>
            )}
        </div>
    );
}

/** Thumbnail: ImageIcon = belum ada gambar, ImageOff = gambar gagal dimuat. */
function Thumb({ src, alt }: { src: string | null; alt: string }) {
    const [failed, setFailed] = useState(false);

    if (!src) {
        return (
            <span
                title="Belum ada gambar"
                className="grid h-14 w-24 place-items-center rounded-xl bg-slate-100 text-slate-400 dark:bg-white/10"
            >
                <ImageIcon className="h-5 w-5" />
            </span>
        );
    }

    if (failed) {
        return (
            <span
                title={`Gambar gagal dimuat: ${src}`}
                className="grid h-14 w-24 place-items-center rounded-xl bg-rose-100 text-rose-500 dark:bg-rose-500/20 dark:text-rose-300"
            >
                <ImageOff className="h-5 w-5" />
            </span>
        );
    }

    return (
        <img
            src={src}
            alt={alt}
            onError={() => setFailed(true)}
            className="h-14 w-24 rounded-xl bg-indigo-100 object-cover ring-4 ring-indigo-50 dark:bg-indigo-500/20 dark:ring-indigo-500/10"
        />
    );
}

/* ------------------------------------------------------------------ */
/*  ALERT GAMBAR                                                        */
/*  Sama dengan di halaman berita. Sebaiknya dipindah ke                */
/*  @/components/image-alert-dialog.tsx agar dipakai bersama.           */
/* ------------------------------------------------------------------ */

type ImageAlertState = {
    tone: "warning" | "error";
    title: string;
    message: string;
    stats?: { label: string; value: string; ok: boolean }[];
    progress?: number; // 0–100
    confirmLabel: string;
    cancelLabel?: string;
    onConfirm?: () => void;
    onCancel?: () => void;
};

function ImageAlertDialog({
    alert,
    onClose,
}: {
    alert: ImageAlertState | null;
    onClose: (confirmed: boolean) => void;
}) {
    const warning = alert?.tone !== "error";

    return (
        <Dialog open={!!alert} onOpenChange={(v) => !v && onClose(false)}>
            <DialogContent
                className="w-[calc(100%-2rem)] max-w-md overflow-hidden rounded-3xl border-slate-200 bg-white p-0 dark:border-white/10 dark:bg-indigo-950"
                onInteractOutside={(e) => e.preventDefault()}
            >
                {alert && (
                    <>
                        <div
                            className={`h-1.5 w-full ${
                                warning
                                    ? "bg-gradient-to-r from-amber-400 to-orange-400"
                                    : "bg-gradient-to-r from-rose-500 to-pink-400"
                            }`}
                        />

                        <div className="grid gap-5 px-6 pt-5 pb-6 sm:px-8 sm:pb-8">
                            <DialogHeader className="items-center gap-0 text-center sm:text-center">
                                <span
                                    className={`mb-4 grid h-16 w-16 place-items-center rounded-2xl ring-8 ${
                                        warning
                                            ? "bg-amber-100 text-amber-600 ring-amber-50 dark:bg-amber-500/20 dark:text-amber-300 dark:ring-amber-500/5"
                                            : "bg-rose-100 text-rose-600 ring-rose-50 dark:bg-rose-500/20 dark:text-rose-300 dark:ring-rose-500/5"
                                    }`}
                                >
                                    {warning ? (
                                        <TriangleAlert className="h-8 w-8" />
                                    ) : (
                                        <ImageOff className="h-8 w-8" />
                                    )}
                                </span>
                                <DialogTitle className={titleCls}>
                                    {alert.title}
                                </DialogTitle>
                                <DialogDescription
                                    className={`${mutedCls} mt-1.5 leading-relaxed`}
                                >
                                    {alert.message}
                                </DialogDescription>
                            </DialogHeader>

                            {alert.stats && (
                                <div className="grid gap-3">
                                    <div className="grid grid-cols-2 gap-3">
                                        {alert.stats.map((s) => (
                                            <div
                                                key={s.label}
                                                className={`rounded-2xl border p-3.5 text-center ${
                                                    s.ok
                                                        ? "border-teal-200 bg-teal-50 dark:border-teal-500/20 dark:bg-teal-500/5"
                                                        : "border-rose-200 bg-rose-50 dark:border-rose-500/20 dark:bg-rose-500/5"
                                                }`}
                                            >
                                                <p className="text-[11px] font-semibold tracking-wide text-slate-500 uppercase dark:text-slate-400">
                                                    {s.label}
                                                </p>
                                                <p
                                                    className={`mt-1 text-sm font-bold tabular-nums sm:text-base ${
                                                        s.ok
                                                            ? "text-teal-700 dark:text-teal-300"
                                                            : "text-rose-600 dark:text-rose-300"
                                                    }`}
                                                >
                                                    {s.value}
                                                </p>
                                            </div>
                                        ))}
                                    </div>

                                    {alert.progress != null && (
                                        <div className="grid gap-1.5">
                                            <div className="flex items-center justify-between text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                                                <span>Kecocokan resolusi</span>
                                                <span className="tabular-nums">
                                                    {alert.progress}%
                                                </span>
                                            </div>
                                            <div className="h-2 overflow-hidden rounded-full bg-slate-100 dark:bg-white/10">
                                                <div
                                                    className="h-full rounded-full bg-gradient-to-r from-amber-400 to-orange-400 transition-all"
                                                    style={{
                                                        width: `${alert.progress}%`,
                                                    }}
                                                />
                                            </div>
                                        </div>
                                    )}
                                </div>
                            )}

                            <div className="flex flex-col-reverse gap-2.5 sm:flex-row sm:justify-end">
                                {alert.cancelLabel && (
                                    <button
                                        type="button"
                                        onClick={() => onClose(false)}
                                        className={`${btnGhost} w-full sm:w-auto`}
                                    >
                                        {alert.cancelLabel}
                                    </button>
                                )}
                                <button
                                    type="button"
                                    autoFocus
                                    onClick={() => onClose(true)}
                                    className={`${btnPrimary} w-full sm:w-auto`}
                                >
                                    {alert.confirmLabel}
                                </button>
                            </div>
                        </div>
                    </>
                )}
            </DialogContent>
        </Dialog>
    );
}

/* ------------------------------------------------------------------ */
/*  HALAMAN                                                             */
/* ------------------------------------------------------------------ */

export default function HeroPhotoIndex({ photos }: Props) {
    const { flash } = usePage<{
        flash?: { success?: string; error?: string };
    }>().props;

    const [open, setOpen] = useState(false);
    const [editing, setEditing] = useState<HeroPhoto | null>(null);
    const [preview, setPreview] = useState<string | null>(null);

    // state crop
    const [cropOpen, setCropOpen] = useState(false);
    const [cropImage, setCropImage] = useState<string | null>(null);
    const [crop, setCrop] = useState({ x: 0, y: 0 });
    const [zoom, setZoom] = useState(1);
    const [croppedAreaPixels, setCroppedAreaPixels] = useState<Area | null>(
        null,
    );
    const [cropBusy, setCropBusy] = useState(false);
    const [imageAlert, setImageAlert] = useState<ImageAlertState | null>(null);

    const fileRef = useRef<HTMLInputElement>(null);
    const previewRef = useRef<string | null>(null);
    const cropImageRef = useRef<string | null>(null);

    useEffect(() => {
        previewRef.current = preview;
    }, [preview]);

    useEffect(() => {
        cropImageRef.current = cropImage;
    }, [cropImage]);

    // Bersihkan object URL saat halaman ditutup
    useEffect(() => {
        return () => {
            revokeObjectUrl(previewRef.current);
            revokeObjectUrl(cropImageRef.current);
        };
    }, []);

    const form = useForm<PhotoForm>(emptyForm);
    const errors = form.errors as Record<string, string>;

    const activeCount = photos.filter((p) => p.is_active).length;

    const closeImageAlert = (confirmed: boolean) => {
        const current = imageAlert;
        setImageAlert(null);

        if (confirmed) {
            current?.onConfirm?.();
        } else {
            current?.onCancel?.();
        }
    };

    /* ---------- Toast dari flash message ---------- */
    useEffect(() => {
        const message = flash?.success ?? flash?.error;

        if (!message) {
            return;
        }

        Swal.mixin({
            toast: true,
            position: "top-end",
            showConfirmButton: false,
            timer: 3000,
            timerProgressBar: true,
            customClass: swalToastClass,
        }).fire({
            icon: flash?.success ? "success" : "error",
            title: message,
        });
    }, [flash?.success, flash?.error]);

    /* ---------- Crop gambar ---------- */
    const resetFile = () => {
        if (fileRef.current) {
            fileRef.current.value = "";
        }
    };

    const cleanupCropImage = () => {
        revokeObjectUrl(cropImage);
        resetFile();
        setCropImage(null);
        setCroppedAreaPixels(null);
        setCrop({ x: 0, y: 0 });
        setZoom(1);
        setCropOpen(false);
    };

    const clearPreview = () => {
        revokeObjectUrl(preview);
        setPreview(null);
    };

    const openImageCrop = (imageUrl: string) => {
        setCropImage(imageUrl);
        setCrop({ x: 0, y: 0 });
        setZoom(1);
        setCroppedAreaPixels(null);
        setCropOpen(true);
    };

    const handleImagePick = (file: File | null) => {
        if (!file) {
            return;
        }

        if (!IMAGE_ALLOWED.includes(file.type)) {
            setImageAlert({
                tone: "error",
                title: "Format tidak didukung",
                message: "Gunakan gambar berformat JPG, JPEG, PNG, atau WEBP.",
                confirmLabel: "Mengerti",
                onConfirm: resetFile,
                onCancel: resetFile,
            });

            return;
        }

        if (file.size > IMAGE_MAX_BYTES) {
            setImageAlert({
                tone: "error",
                title: "Ukuran file terlalu besar",
                message:
                    "Ukuran gambar maksimal 3 MB. Kompres atau pilih gambar lain.",
                stats: [
                    {
                        label: "Ukuran file",
                        value: `${(file.size / 1024 / 1024).toFixed(2)} MB`,
                        ok: false,
                    },
                    { label: "Maksimal", value: "3 MB", ok: true },
                ],
                confirmLabel: "Pilih Gambar Lain",
                onConfirm: resetFile,
                onCancel: resetFile,
            });

            return;
        }

        const imageUrl = URL.createObjectURL(file);
        const image = new Image();

        image.onload = () => {
            const { naturalWidth: width, naturalHeight: height } = image;

            if (width < IMAGE_OUT_W || height < IMAGE_OUT_H) {
                setImageAlert({
                    tone: "warning",
                    title: "Resolusi kurang optimal",
                    message: `Gambar tetap bisa dipakai dan akan di-crop menjadi ${IMAGE_OUT_W} × ${IMAGE_OUT_H} px, tetapi hasilnya bisa kurang tajam.`,
                    stats: [
                        {
                            label: "Gambar Anda",
                            value: `${width} × ${height} px`,
                            ok: false,
                        },
                        {
                            label: "Disarankan",
                            value: `≥ ${IMAGE_OUT_W} × ${IMAGE_OUT_H} px`,
                            ok: true,
                        },
                    ],
                    progress: Math.round(
                        Math.min(
                            1,
                            Math.min(width / IMAGE_OUT_W, height / IMAGE_OUT_H),
                        ) * 100,
                    ),
                    confirmLabel: "Lanjut Crop",
                    cancelLabel: "Pilih Lagi",
                    onConfirm: () => openImageCrop(imageUrl),
                    onCancel: () => {
                        URL.revokeObjectURL(imageUrl);
                        resetFile();
                    },
                });

                return;
            }

            openImageCrop(imageUrl);
        };

        image.onerror = () => {
            URL.revokeObjectURL(imageUrl);
            setImageAlert({
                tone: "error",
                title: "Gambar tidak dapat dibaca",
                message: "File mungkin rusak. Silakan pilih gambar lain.",
                confirmLabel: "OK",
                onConfirm: resetFile,
                onCancel: resetFile,
            });
        };

        image.src = imageUrl;
    };

    const handleCropComplete = async () => {
        if (!cropImage || !croppedAreaPixels) {
            return;
        }

        setCropBusy(true);

        try {
            const blob = await getCroppedImage(cropImage, croppedAreaPixels);

            if (blob.size > IMAGE_MAX_BYTES) {
                throw new Error("Ukuran hasil crop masih lebih dari 3 MB.");
            }

            const croppedFile = new File([blob], `hero-${Date.now()}.jpg`, {
                type: "image/jpeg",
            });

            form.setData("gambar", croppedFile);

            const previewUrl = URL.createObjectURL(blob);
            revokeObjectUrl(preview);
            setPreview(previewUrl);

            cleanupCropImage();
        } catch (error) {
            setImageAlert({
                tone: "error",
                title: "Gagal memproses gambar",
                message:
                    error instanceof Error
                        ? error.message
                        : "Silakan coba lagi.",
                confirmLabel: "OK",
            });
        } finally {
            setCropBusy(false);
        }
    };

    /* ---------- Modal ---------- */
    const openCreate = () => {
        cleanupCropImage();
        setEditing(null);
        form.reset();
        form.clearErrors();
        clearPreview();
        setOpen(true);
    };

    const openEdit = (p: HeroPhoto) => {
        cleanupCropImage();
        setEditing(p);
        form.clearErrors();
        form.setData({
            gambar: null,
            alt: p.alt ?? "",
            posisi: String(p.posisi),
            is_active: p.is_active,
        });
        clearPreview();
        setPreview(p.url);
        setOpen(true);
    };

    const closeModal = () => {
        cleanupCropImage();
        setOpen(false);
        form.reset();
        form.clearErrors();
        clearPreview();
    };

    const submit = (e: FormEvent) => {
        e.preventDefault();

        const options = {
            forceFormData: true,
            preserveScroll: true,
            onSuccess: () => closeModal(),
        };

        if (editing) {
            // PHP tidak membaca multipart lewat PUT -> POST + _method spoofing
            form.transform((data) => ({ ...data, _method: "put" }));
            form.post(`/foto-beranda/${editing.id}`, options);
        } else {
            // saat tambah, urutan & status ditentukan server
            form.transform((data) => ({ gambar: data.gambar, alt: data.alt }));
            form.post("/foto-beranda", options);
        }
    };

    /* ---------- Aktif / nonaktif ---------- */
    const toggleActive = (p: HeroPhoto) =>
        router.put(
            `/foto-beranda/${p.id}`,
            { is_active: !p.is_active },
            { preserveScroll: true },
        );

    /* ---------- Hapus ---------- */
    const confirmDelete = (p: HeroPhoto) => {
        Swal.fire({
            icon: "warning",
            iconHtml: trashIcon,
            title: "Hapus foto ini?",
            html: `Foto <b class="text-indigo-950 dark:text-white">${esc(p.alt || `urutan ${p.posisi}`)}</b> akan dihapus permanen dan tidak dapat dikembalikan.`,
            showCancelButton: true,
            confirmButtonText: "Ya, hapus",
            cancelButtonText: "Batal",
            reverseButtons: true,
            focusCancel: true,
            buttonsStyling: false,
            backdrop: "rgba(30, 27, 75, 0.55)",
            customClass: swalDeleteClass,
        }).then((result) => {
            if (result.isConfirmed) {
                router.delete(`/foto-beranda/${p.id}`, {
                    preserveScroll: true,
                });
            }
        });
    };

    /* ---------------------------------------------------------------- */
    return (
        <>
            <Head title="Foto Beranda" />

            <div className="relative flex h-full flex-1 flex-col gap-6 overflow-hidden rounded-xl p-4 md:p-6">
                {/* dekorasi latar */}
                <Blob className="top-40 -left-24 h-80 w-80 bg-gradient-to-br from-indigo-300/40 to-sky-200/30 dark:from-indigo-500/15 dark:to-sky-400/5" />
                <Blob className="top-[28rem] -right-24 h-96 w-96 bg-gradient-to-br from-teal-200/50 to-emerald-100/30 dark:from-teal-400/10 dark:to-emerald-300/5" />

                {/* ============ BANNER ============ */}
                <Reveal className="relative">
                    <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-indigo-700 via-indigo-600 to-teal-500 p-7 text-white shadow-xl shadow-indigo-600/20 sm:p-8">
                        <Blob className="-top-20 -right-16 h-72 w-72 bg-white/15" />
                        <Blob className="-bottom-24 left-1/4 h-64 w-64 bg-amber-200/20" />

                        <div className="relative flex flex-wrap items-center justify-between gap-5">
                            <div className="max-w-2xl">
                                <p className="inline-flex items-center gap-2 rounded-full border border-white/30 bg-white/10 px-3 py-1 text-sm font-medium backdrop-blur">
                                    <span className="h-2 w-2 rounded-full bg-teal-300" />
                                    {activeCount} dari {photos.length} foto
                                    aktif
                                </p>
                                <h1 className="mt-4 text-3xl leading-tight font-extrabold tracking-tight sm:text-4xl">
                                    Foto Beranda
                                </h1>
                                <p className="mt-2 text-base leading-relaxed text-indigo-100">
                                    Kelola foto yang berjalan otomatis di bagian
                                    atas website. Urutan ganjil tampil di kolom
                                    kiri, urutan genap di kolom kanan.
                                </p>
                            </div>

                            <button
                                type="button"
                                onClick={openCreate}
                                className="inline-flex items-center gap-2 rounded-xl bg-white px-5 py-2.5 text-sm font-semibold text-indigo-900 transition hover:bg-teal-300 hover:text-indigo-950"
                            >
                                <Plus className="h-4 w-4" />
                                Tambah Foto
                            </button>
                        </div>
                    </section>
                </Reveal>

                {/* ============ TABEL ============ */}
                <Reveal delay={stagger(1)} className="relative">
                    <section className={`${card} overflow-hidden !p-0`}>
                        <div className="border-b border-slate-200 p-5 dark:border-white/10">
                            <h2 className={titleCls}>Daftar foto</h2>
                            <p className={mutedCls}>
                                {photos.length > 0
                                    ? `${photos.length} foto, diurutkan berdasarkan urutan tampil`
                                    : "Belum ada data"}
                            </p>
                        </div>

                        <div className="overflow-x-auto">
                            <table className="w-full text-sm">
                                <thead className="bg-slate-50 text-left text-xs font-semibold tracking-wide text-slate-500 uppercase dark:bg-white/[0.04] dark:text-slate-400">
                                    <tr>
                                        <th className="w-14 px-5 py-3">No</th>
                                        <th className="w-32 px-5 py-3">Foto</th>
                                        <th className="px-5 py-3">
                                            Keterangan
                                        </th>
                                        <th className="w-28 px-5 py-3">
                                            Urutan
                                        </th>
                                        <th className="w-32 px-5 py-3">
                                            Status
                                        </th>
                                        <th className="w-28 px-5 py-3 text-center">
                                            Aksi
                                        </th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-200 dark:divide-white/10">
                                    {photos.length === 0 && (
                                        <tr>
                                            <td
                                                colSpan={6}
                                                className="px-5 py-14"
                                            >
                                                <div className="flex flex-col items-center gap-3 text-center">
                                                    <span className="grid h-14 w-14 place-items-center rounded-2xl bg-indigo-100 text-indigo-700 dark:bg-indigo-500/20 dark:text-indigo-300">
                                                        <Images className="h-7 w-7" />
                                                    </span>
                                                    <p className={mutedCls}>
                                                        Belum ada foto beranda.
                                                    </p>
                                                </div>
                                            </td>
                                        </tr>
                                    )}

                                    {photos.map((p, i) => (
                                        <tr
                                            key={p.id}
                                            className="transition hover:bg-slate-50/80 dark:hover:bg-white/[0.03]"
                                        >
                                            <td
                                                className={`px-5 py-4 tabular-nums ${bodyCls}`}
                                            >
                                                {i + 1}
                                            </td>
                                            <td className="px-5 py-4">
                                                <Thumb
                                                    key={p.url}
                                                    src={p.url}
                                                    alt={p.alt ?? ""}
                                                />
                                            </td>
                                            <td className="px-5 py-4">
                                                <p
                                                    className={`font-semibold ${
                                                        p.alt
                                                            ? "text-indigo-950 dark:text-white"
                                                            : "text-slate-400 italic"
                                                    }`}
                                                >
                                                    {p.alt ||
                                                        "Tanpa keterangan"}
                                                </p>
                                            </td>
                                            <td className="px-5 py-4">
                                                <span className="rounded-lg bg-indigo-100 px-2.5 py-1 text-xs font-semibold text-indigo-700 tabular-nums dark:bg-indigo-500/20 dark:text-indigo-300">
                                                    #{p.posisi}
                                                </span>
                                            </td>
                                            <td className="px-5 py-4">
                                                <button
                                                    type="button"
                                                    title="Klik untuk mengubah status"
                                                    onClick={() =>
                                                        toggleActive(p)
                                                    }
                                                    className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition ${
                                                        p.is_active
                                                            ? "bg-teal-100 text-teal-700 hover:bg-teal-200 dark:bg-teal-500/20 dark:text-teal-300 dark:hover:bg-teal-500/30"
                                                            : "bg-slate-100 text-slate-500 hover:bg-slate-200 dark:bg-white/10 dark:text-slate-400 dark:hover:bg-white/15"
                                                    }`}
                                                >
                                                    {p.is_active
                                                        ? "Aktif"
                                                        : "Nonaktif"}
                                                </button>
                                            </td>
                                            <td className="px-5 py-4">
                                                <div className="flex justify-center gap-2">
                                                    <button
                                                        type="button"
                                                        title="Edit"
                                                        onClick={() =>
                                                            openEdit(p)
                                                        }
                                                        className="grid h-9 w-9 place-items-center rounded-xl bg-amber-100 text-amber-700 transition hover:bg-amber-200 dark:bg-amber-500/20 dark:text-amber-300 dark:hover:bg-amber-500/30"
                                                    >
                                                        <Pencil className="h-4 w-4" />
                                                    </button>
                                                    <button
                                                        type="button"
                                                        title="Hapus"
                                                        onClick={() =>
                                                            confirmDelete(p)
                                                        }
                                                        className="grid h-9 w-9 place-items-center rounded-xl bg-rose-100 text-rose-700 transition hover:bg-rose-200 dark:bg-rose-500/20 dark:text-rose-300 dark:hover:bg-rose-500/30"
                                                    >
                                                        <Trash2 className="h-4 w-4" />
                                                    </button>
                                                </div>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </section>
                </Reveal>
            </div>

            {/* ============ MODAL CREATE / EDIT ============ */}
            <Dialog open={open} onOpenChange={(v) => !v && closeModal()}>
                <DialogContent
                    className="max-h-[90vh] overflow-y-auto rounded-3xl border-slate-200 bg-white p-6 sm:max-w-lg sm:p-8 dark:border-white/10 dark:bg-indigo-950"
                    onInteractOutside={(e) => e.preventDefault()}
                >
                    <DialogHeader>
                        <DialogTitle className={titleCls}>
                            {editing ? "Edit Foto" : "Tambah Foto"}
                        </DialogTitle>
                        <DialogDescription className={mutedCls}>
                            {editing
                                ? "Ganti foto, keterangan, urutan, atau status lalu simpan."
                                : "Unggah foto baru, otomatis ditaruh di urutan paling akhir."}
                        </DialogDescription>
                    </DialogHeader>

                    <form onSubmit={submit} className="mt-2 grid gap-5">
                        <Field
                            label="Foto"
                            required={!editing}
                            error={errors.gambar}
                        >
                            <div className="space-y-3">
                                <label
                                    htmlFor="hero-image"
                                    className="group relative block cursor-pointer overflow-hidden rounded-2xl border-2 border-dashed border-indigo-200 bg-indigo-50/50 transition hover:border-indigo-400 hover:bg-indigo-50 dark:border-indigo-500/20 dark:bg-indigo-500/5 dark:hover:border-indigo-400/50"
                                >
                                    {preview ? (
                                        <div
                                            className="relative mx-auto w-full max-w-sm overflow-hidden rounded-2xl"
                                            style={{
                                                aspectRatio: IMAGE_ASPECT,
                                            }}
                                        >
                                            <img
                                                src={preview}
                                                alt="Preview foto"
                                                className="h-full w-full bg-slate-100 object-cover transition duration-500 group-hover:scale-[1.01] dark:bg-white/5"
                                            />
                                            <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 via-black/30 to-transparent p-4 pt-14">
                                                <div className="flex items-end justify-between gap-3">
                                                    <p className="min-w-0 text-xs text-white/80">
                                                        Klik untuk mengganti
                                                        foto dan crop ulang
                                                    </p>
                                                    <span className="shrink-0 rounded-full border border-white/20 bg-white/15 px-3 py-1.5 text-[11px] font-bold text-white backdrop-blur-md">
                                                        {IMAGE_OUT_W} ×{" "}
                                                        {IMAGE_OUT_H} px
                                                    </span>
                                                </div>
                                            </div>
                                        </div>
                                    ) : (
                                        <div className="flex min-h-[200px] flex-col items-center justify-center px-6 py-10 text-center">
                                            <div className="mb-4 grid h-16 w-16 place-items-center rounded-2xl bg-indigo-100 text-indigo-600 transition group-hover:scale-110 group-hover:bg-indigo-600 group-hover:text-white dark:bg-indigo-500/10 dark:text-indigo-300">
                                                <ImageIcon className="h-7 w-7" />
                                            </div>
                                            <p className="text-sm font-bold text-slate-800 dark:text-white">
                                                Upload Foto Beranda
                                            </p>
                                            <p className="mt-1 max-w-md text-xs leading-relaxed text-slate-500 dark:text-slate-400">
                                                Setelah dipilih, foto akan masuk
                                                ke editor crop {RATIO_LABEL}.
                                            </p>
                                            <div className="mt-4 flex flex-wrap justify-center gap-2">
                                                {["JPG", "PNG", "WEBP"].map(
                                                    (t) => (
                                                        <span
                                                            key={t}
                                                            className="rounded-full bg-white px-3 py-1.5 text-[11px] font-semibold text-slate-600 shadow-sm ring-1 ring-slate-200 dark:bg-white/5 dark:text-slate-300 dark:ring-white/10"
                                                        >
                                                            {t}
                                                        </span>
                                                    ),
                                                )}
                                            </div>
                                        </div>
                                    )}
                                    <input
                                        ref={fileRef}
                                        id="hero-image"
                                        type="file"
                                        accept="image/jpeg,image/png,image/webp"
                                        className="hidden"
                                        onChange={(e) =>
                                            handleImagePick(
                                                e.target.files?.[0] ?? null,
                                            )
                                        }
                                    />
                                </label>

                                <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4 dark:border-amber-500/20 dark:bg-amber-500/5">
                                    <div className="flex gap-3">
                                        <div className="mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-amber-100 text-amber-700 dark:bg-amber-500/10 dark:text-amber-300">
                                            <ImageIcon className="h-4 w-4" />
                                        </div>
                                        <div className="min-w-0">
                                            <p className="text-xs font-bold text-amber-800 dark:text-amber-300">
                                                Rekomendasi Foto Beranda
                                            </p>
                                            <ul className="mt-2 space-y-1 text-[11px] leading-relaxed text-amber-700 dark:text-amber-300/80">
                                                <li>
                                                    • Minimal sumber:{" "}
                                                    <strong>
                                                        {IMAGE_OUT_W} ×{" "}
                                                        {IMAGE_OUT_H} px
                                                    </strong>
                                                </li>
                                                <li>
                                                    • Hasil crop:{" "}
                                                    <strong>
                                                        {IMAGE_OUT_W} ×{" "}
                                                        {IMAGE_OUT_H} px (JPG)
                                                    </strong>
                                                </li>
                                                <li>
                                                    • Rasio crop:{" "}
                                                    <strong>
                                                        {RATIO_LABEL}
                                                    </strong>
                                                </li>
                                                <li>
                                                    • Ukuran maksimal:{" "}
                                                    <strong>3 MB</strong>
                                                </li>
                                            </ul>
                                        </div>
                                    </div>
                                </div>

                                {editing && (
                                    <p className={mutedCls}>
                                        Kosongkan jika foto tidak diganti.
                                    </p>
                                )}
                            </div>
                        </Field>

                        <Field label="Keterangan foto" error={errors.alt}>
                            <input
                                className={inputCls}
                                value={form.data.alt}
                                placeholder="Contoh: Mahasiswa praktikum di laboratorium"
                                onChange={(e) =>
                                    form.setData("alt", e.target.value)
                                }
                            />
                            <p className={mutedCls}>
                                Dipakai sebagai teks alternatif untuk
                                aksesibilitas.
                            </p>
                        </Field>

                        {editing && (
                            <div className="grid gap-4 sm:grid-cols-2">
                                <Field label="Urutan" error={errors.posisi}>
                                    <input
                                        type="number"
                                        min={1}
                                        className={inputCls}
                                        value={form.data.posisi}
                                        onChange={(e) =>
                                            form.setData(
                                                "posisi",
                                                e.target.value,
                                            )
                                        }
                                    />
                                </Field>
                                <Field label="Status" error={errors.is_active}>
                                    <label className="flex h-[42px] cursor-pointer items-center gap-2.5 text-sm text-slate-700 dark:text-slate-200">
                                        <input
                                            type="checkbox"
                                            checked={form.data.is_active}
                                            onChange={(e) =>
                                                form.setData(
                                                    "is_active",
                                                    e.target.checked,
                                                )
                                            }
                                            className="h-4 w-4 rounded border-slate-300 accent-indigo-700"
                                        />
                                        Tampilkan di beranda
                                    </label>
                                </Field>
                            </div>
                        )}

                        <div className="flex justify-end gap-3 border-t border-slate-200 pt-5 dark:border-white/10">
                            <button
                                type="button"
                                onClick={closeModal}
                                disabled={form.processing}
                                className={btnGhost}
                            >
                                Batal
                            </button>
                            <button
                                type="submit"
                                disabled={form.processing}
                                className={btnPrimary}
                            >
                                {form.processing
                                    ? "Menyimpan..."
                                    : editing
                                      ? "Simpan perubahan"
                                      : "Simpan"}
                            </button>
                        </div>
                    </form>
                </DialogContent>
            </Dialog>

            {/* ============ MODAL CROP GAMBAR ============ */}
            <Dialog
                open={cropOpen}
                onOpenChange={(value) => {
                    if (!value && !cropBusy) {
                        cleanupCropImage();
                    }
                }}
            >
                <DialogContent
                    className="w-[calc(100%-2rem)] max-w-3xl overflow-hidden rounded-3xl border-slate-200 bg-white p-0 dark:border-white/10 dark:bg-indigo-950"
                    onInteractOutside={(e) => e.preventDefault()}
                    onEscapeKeyDown={(e) => {
                        if (cropBusy) {
                            e.preventDefault();
                        }
                    }}
                >
                    <DialogHeader className="border-b border-slate-200 px-6 py-5 dark:border-white/10">
                        <div className="flex items-start justify-between gap-4">
                            <div>
                                <DialogTitle className={titleCls}>
                                    Sesuaikan Foto Beranda
                                </DialogTitle>
                                <DialogDescription className={mutedCls}>
                                    Geser gambar dan atur zoom. Area crop akan
                                    menghasilkan gambar {IMAGE_OUT_W} ×{" "}
                                    {IMAGE_OUT_H} px.
                                </DialogDescription>
                            </div>
                            <span className="shrink-0 rounded-full bg-indigo-50 px-3 py-1.5 text-[11px] font-bold text-indigo-600 dark:bg-indigo-500/10 dark:text-indigo-300">
                                {RATIO_LABEL}
                            </span>
                        </div>
                    </DialogHeader>

                    {cropImage && (
                        <div className="grid gap-5 p-5 sm:p-6">
                            <div className="relative h-[320px] overflow-hidden rounded-2xl bg-slate-950 sm:h-[440px]">
                                <Cropper
                                    image={cropImage}
                                    crop={crop}
                                    zoom={zoom}
                                    aspect={IMAGE_ASPECT}
                                    cropShape="rect"
                                    showGrid
                                    objectFit="contain"
                                    onCropChange={setCrop}
                                    onZoomChange={setZoom}
                                    onCropComplete={(_, pixels) =>
                                        setCroppedAreaPixels(pixels)
                                    }
                                />
                                <div className="pointer-events-none absolute top-4 left-1/2 -translate-x-1/2 rounded-full border border-white/20 bg-black/60 px-4 py-2 text-[11px] font-bold whitespace-nowrap text-white backdrop-blur-md">
                                    {RATIO_LABEL} · {IMAGE_OUT_W} ×{" "}
                                    {IMAGE_OUT_H} px
                                </div>
                            </div>

                            <div className="grid gap-2">
                                <div className="flex items-center justify-between">
                                    <span className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                                        Zoom
                                    </span>
                                    <span className="text-xs text-slate-400 tabular-nums">
                                        {zoom.toFixed(1)}×
                                    </span>
                                </div>
                                <input
                                    type="range"
                                    min={1}
                                    max={3}
                                    step={0.1}
                                    value={zoom}
                                    onChange={(e) =>
                                        setZoom(Number(e.target.value))
                                    }
                                    className="w-full accent-indigo-700"
                                />
                            </div>

                            <div className="flex flex-wrap justify-end gap-3 border-t border-slate-200 pt-5 dark:border-white/10">
                                <button
                                    type="button"
                                    onClick={() => cleanupCropImage()}
                                    disabled={cropBusy}
                                    className={btnGhost}
                                >
                                    Batal
                                </button>
                                <button
                                    type="button"
                                    onClick={handleCropComplete}
                                    disabled={cropBusy || !croppedAreaPixels}
                                    className={btnPrimary}
                                >
                                    {cropBusy
                                        ? "Memproses..."
                                        : "Gunakan Gambar"}
                                </button>
                            </div>
                        </div>
                    )}
                </DialogContent>
            </Dialog>

            {/* ============ ALERT GAMBAR ============ */}
            <ImageAlertDialog alert={imageAlert} onClose={closeImageAlert} />
        </>
    );
}

HeroPhotoIndex.layout = {
    breadcrumbs: [
        {
            title: "Foto Beranda",
            href: "/foto-beranda",
        },
    ],
};
