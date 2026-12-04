import { Link, usePage } from "@inertiajs/react";
import { Mail, MapPin, Menu, Moon, Phone, Sun, X } from "lucide-react";
import { useEffect, useState, type ReactNode } from "react";

export type FacultyInfo = {
    name: string;
    university: string;
    description: string;
    address: string;
    email: string;
    phone: string;
};

// Memakai "/#..." supaya tautan tetap benar saat dibuka dari halaman selain beranda.
export const NAV = [
    { label: "Beranda", href: "/#beranda" },
    { label: "Visi dan misi", href: "/#visi-misi" },
    { label: "Program studi", href: "/#prodi" },
    { label: "Layanan", href: "/#layanan" },
    { label: "Berita", href: "/#berita" },
    { label: "Alumni", href: "/#alumni" },
    { label: "Lokasi", href: "/#lokasi" },
];

/* ------------------------------------------------------------------ */
/*  MODE GELAP                                                          */
/*  Memakai kunci "appearance" yang sama dengan starter kit Laravel,    */
/*  sehingga pilihan tema ikut terbawa ke halaman dashboard.            */
/* ------------------------------------------------------------------ */

const THEME_KEY = "appearance";

function applyTheme(dark: boolean) {
    document.documentElement.classList.toggle("dark", dark);
    document.documentElement.style.colorScheme = dark ? "dark" : "light";
}

function useDarkMode() {
    const [dark, setDark] = useState(false);

    useEffect(() => {
        let saved: string | null = null;

        try {
            saved = localStorage.getItem(THEME_KEY);
        } catch {
            // penyimpanan tidak tersedia, pakai preferensi sistem
        }

        const initial =
            saved === "dark" || saved === "light"
                ? saved === "dark"
                : window.matchMedia("(prefers-color-scheme: dark)").matches;

        setDark(initial);
        applyTheme(initial);
    }, []);

    const toggle = () => {
        const next = !dark;

        setDark(next);
        applyTheme(next);

        try {
            localStorage.setItem(THEME_KEY, next ? "dark" : "light");
        } catch {
            // abaikan jika penyimpanan diblokir
        }
    };

    return { dark, toggle };
}

/* ------------------------------------------------------------------ */
/*  KOMPONEN KECIL                                                      */
/* ------------------------------------------------------------------ */

function ThemeToggle({
    dark,
    onToggle,
}: {
    dark: boolean;
    onToggle: () => void;
}) {
    const label = dark ? "Aktifkan mode terang" : "Aktifkan mode gelap";

    return (
        <button
            type="button"
            onClick={onToggle}
            aria-label={label}
            aria-pressed={dark}
            title={label}
            className="grid h-10 w-10 shrink-0 place-items-center rounded-xl border border-slate-200 bg-white text-slate-700 transition hover:bg-slate-50 hover:text-indigo-700 focus-visible:ring-4 focus-visible:ring-indigo-500/20 focus-visible:outline-none dark:border-white/10 dark:bg-white/[0.06] dark:text-slate-200 dark:hover:bg-white/10 dark:hover:text-white"
        >
            {dark ? (
                <Sun className="h-[18px] w-[18px]" />
            ) : (
                <Moon className="h-[18px] w-[18px]" />
            )}
        </button>
    );
}

/** Tombol Masuk (outline) dan Daftar (solid), atau Dashboard bila sudah login. */
function AuthActions({
    loggedIn,
    onNavigate,
    className = "",
}: {
    loggedIn: boolean;
    onNavigate?: () => void;
    className?: string;
}) {
    const ghost =
        "inline-flex h-10 items-center justify-center rounded-xl border border-indigo-200 bg-white px-5 text-sm font-semibold text-indigo-700 transition hover:border-indigo-700 hover:bg-indigo-50 focus-visible:ring-4 focus-visible:ring-indigo-500/20 focus-visible:outline-none dark:border-white/15 dark:bg-transparent dark:text-slate-100 dark:hover:bg-white/10";
    const primary =
        "inline-flex h-10 items-center justify-center rounded-xl bg-indigo-700 px-5 text-sm font-semibold text-white transition hover:bg-indigo-800 focus-visible:ring-4 focus-visible:ring-indigo-500/30 focus-visible:outline-none dark:bg-indigo-500 dark:hover:bg-indigo-400";

    return (
        <div className={className}>
            {loggedIn ? (
                <Link
                    href="/dashboard"
                    onClick={onNavigate}
                    className={primary}
                >
                    Dashboard
                </Link>
            ) : (
                <>
                    <Link href="/login" onClick={onNavigate} className={ghost}>
                        Masuk
                    </Link>
                    <Link
                        href="/register"
                        onClick={onNavigate}
                        className={primary}
                    >
                        Daftar
                    </Link>
                </>
            )}
        </div>
    );
}

function Logo({ info, onClick }: { info: FacultyInfo; onClick?: () => void }) {
    return (
        <a
            href="/#beranda"
            onClick={onClick}
            className="flex min-w-0 items-center gap-3"
        >
            <img
                src="/logo_unival.png"
                alt={`Logo ${info.university}`}
                className="h-10 w-10 shrink-0 object-contain sm:h-11 sm:w-11"
                draggable={false}
            />
            <span className="h-8 w-px shrink-0 bg-slate-300 dark:bg-white/15" />
            <span className="min-w-0 leading-tight">
                <span className="block truncate text-sm font-bold text-indigo-950 sm:text-[15px] dark:text-white">
                    {info.name}
                </span>
                <span className="block truncate text-[11px] text-slate-500 sm:text-xs dark:text-slate-400">
                    {info.university}
                </span>
            </span>
        </a>
    );
}

/* ------------------------------------------------------------------ */
/*  LAYOUT                                                              */
/* ------------------------------------------------------------------ */

type Props = {
    children: ReactNode;
    /** Opsional. Bila kosong, diambil dari shared prop `faculty`. */
    faculty?: FacultyInfo;
    /** Tidak dipakai lagi (navbar selalu berlatar putih); dibiarkan agar halaman lama tetap valid. */
    solidNav?: boolean;
};

export default function PublicLayout({ children, faculty }: Props) {
    const { faculty: shared, auth } = usePage<{
        faculty?: FacultyInfo;
        auth?: { user?: unknown | null };
    }>().props;
    const info = faculty ?? shared;
    const loggedIn = !!auth?.user;

    if (!info) {
        throw new Error("Data fakultas tidak ditemukan.");
    }

    const [menuOpen, setMenuOpen] = useState(false);
    const { dark, toggle: toggleTheme } = useDarkMode();

    // Tutup menu dengan Escape
    useEffect(() => {
        if (!menuOpen) return;

        const onKey = (e: KeyboardEvent) => {
            if (e.key === "Escape") setMenuOpen(false);
        };

        window.addEventListener("keydown", onKey);

        return () => window.removeEventListener("keydown", onKey);
    }, [menuOpen]);

    const quickLinks = [
        { label: "Semua berita", href: "/berita" },
        { label: "Layanan fakultas", href: "/#layanan" },
        { label: "Lokasi kampus", href: "/#lokasi" },
        loggedIn
            ? { label: "Dashboard", href: "/dashboard" }
            : { label: "Masuk", href: "/login" },
    ];

    return (
        <div className="min-h-screen bg-slate-50 font-sans text-slate-800 antialiased dark:bg-slate-950 dark:text-slate-200">
            {/* ============ NAVBAR ============ */}
            <header
                className={`fixed inset-x-0 top-0 z-50 border-b border-slate-200/60 shadow-sm backdrop-blur-lg dark:border-white/10 ${
                    menuOpen
                        ? "bg-white/95 dark:bg-slate-950/95"
                        : "bg-white/60 dark:bg-slate-950/60"
                }`}
            >
                {/* garis aksen tipis di tepi atas */}
                <div className="h-1 bg-gradient-to-r from-indigo-700 via-indigo-500 to-teal-500" />

                <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
                    <Logo info={info} onClick={() => setMenuOpen(false)} />

                    {/* DESKTOP NAV */}
                    <nav
                        className="hidden items-center gap-0.5 xl:flex"
                        aria-label="Navigasi utama"
                    >
                        {NAV.map((item) => (
                            <a
                                key={item.href}
                                href={item.href}
                                className="relative px-3 py-2 text-sm font-medium text-slate-600 transition after:absolute after:inset-x-3 after:bottom-0 after:h-0.5 after:origin-left after:scale-x-0 after:rounded-full after:bg-teal-500 after:transition-transform hover:text-indigo-700 hover:after:scale-x-100 dark:text-slate-300 dark:hover:text-white"
                            >
                                {item.label}
                            </a>
                        ))}
                    </nav>

                    <div className="flex shrink-0 items-center gap-2">
                        <ThemeToggle dark={dark} onToggle={toggleTheme} />

                        <AuthActions
                            loggedIn={loggedIn}
                            className="hidden items-center gap-2 xl:flex"
                        />

                        <button
                            type="button"
                            onClick={() => setMenuOpen((v) => !v)}
                            className="grid h-10 w-10 place-items-center rounded-xl text-indigo-900 transition hover:bg-indigo-50 xl:hidden dark:text-slate-100 dark:hover:bg-white/10"
                            aria-label={menuOpen ? "Tutup menu" : "Buka menu"}
                            aria-expanded={menuOpen}
                            aria-controls="mobile-menu"
                        >
                            {menuOpen ? (
                                <X className="h-5 w-5" />
                            ) : (
                                <Menu className="h-5 w-5" />
                            )}
                        </button>
                    </div>
                </div>

                {/* MOBILE / TABLET MENU */}
                <div
                    id="mobile-menu"
                    aria-hidden={!menuOpen}
                    className={`overflow-y-auto border-t border-slate-200 transition-all duration-300 ease-out xl:hidden dark:border-white/10 ${
                        menuOpen
                            ? "visible max-h-[calc(100dvh-4.25rem)] opacity-100"
                            : "invisible max-h-0 opacity-0"
                    }`}
                >
                    <nav
                        className="mx-auto max-w-7xl px-4 py-4 sm:px-6"
                        aria-label="Navigasi seluler"
                    >
                        <div className="grid gap-1">
                            {NAV.map((item) => (
                                <a
                                    key={item.href}
                                    href={item.href}
                                    onClick={() => setMenuOpen(false)}
                                    className="rounded-xl border-l-4 border-transparent px-4 py-3 text-[15px] font-semibold text-slate-700 transition hover:border-teal-500 hover:bg-indigo-50 hover:text-indigo-700 dark:text-slate-200 dark:hover:bg-white/10 dark:hover:text-white"
                                >
                                    {item.label}
                                </a>
                            ))}
                        </div>

                        <AuthActions
                            loggedIn={loggedIn}
                            onNavigate={() => setMenuOpen(false)}
                            className="mt-4 grid grid-cols-2 gap-3 border-t border-slate-200 pt-4 dark:border-white/10 [&>*]:h-12 [&>*:only-child]:col-span-2"
                        />
                    </nav>
                </div>
            </header>

            <main>{children}</main>

            {/* ============ FOOTER ============ */}
            <footer className="border-t-4 border-teal-500 bg-indigo-950 text-indigo-200 dark:border-t-teal-500">
                <div className="mx-auto grid max-w-7xl gap-10 px-4 py-14 sm:px-6 md:grid-cols-2 lg:grid-cols-5 lg:px-8">
                    {/* IDENTITAS + ALAMAT */}
                    <div className="lg:col-span-3">
                        <a
                            href="/#beranda"
                            className="inline-flex items-center gap-3"
                        >
                            <img
                                src="/logo_unival.png"
                                alt={`Logo ${info.university}`}
                                className="h-12 w-12 shrink-0 object-contain"
                                draggable={false}
                            />
                            <span className="leading-tight">
                                <span className="block text-base font-bold text-white">
                                    {info.name}
                                </span>
                                <span className="block text-sm text-indigo-300">
                                    {info.university}
                                </span>
                            </span>
                        </a>

                        <ul className="mt-6 space-y-3 text-sm">
                            <li className="flex gap-3">
                                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-teal-300" />
                                <span className="max-w-md leading-relaxed">
                                    {info.address}
                                </span>
                            </li>
                            <li className="flex gap-3">
                                <Phone className="mt-0.5 h-4 w-4 shrink-0 text-teal-300" />
                                <span>{info.phone}</span>
                            </li>
                            <li className="flex gap-3">
                                <Mail className="mt-0.5 h-4 w-4 shrink-0 text-teal-300" />
                                <a
                                    href={`mailto:${info.email}`}
                                    className="break-all transition hover:text-white"
                                >
                                    {info.email}
                                </a>
                            </li>
                        </ul>
                    </div>

                    {/* NAVIGASI */}
                    <div>
                        <h3 className="font-bold text-white">Navigasi</h3>
                        <ul className="mt-4 space-y-2.5 text-sm">
                            {NAV.map((item) => (
                                <li key={item.href}>
                                    <a
                                        href={item.href}
                                        className="transition hover:text-white"
                                    >
                                        {item.label}
                                    </a>
                                </li>
                            ))}
                        </ul>
                    </div>

                    {/* TAUTAN CEPAT */}
                    <div>
                        <h3 className="font-bold text-white">Tautan cepat</h3>
                        <ul className="mt-4 space-y-2.5 text-sm">
                            {quickLinks.map((item) => (
                                <li key={item.href}>
                                    {item.href.startsWith("/#") ? (
                                        <a
                                            href={item.href}
                                            className="transition hover:text-white"
                                        >
                                            {item.label}
                                        </a>
                                    ) : (
                                        <Link
                                            href={item.href}
                                            className="transition hover:text-white"
                                        >
                                            {item.label}
                                        </Link>
                                    )}
                                </li>
                            ))}
                        </ul>
                    </div>
                </div>

                {/* COPYRIGHT */}
                <div className="border-t border-white/10">
                    <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-2 px-4 py-5 text-center text-sm text-indigo-300 sm:flex-row sm:text-left sm:px-6 lg:px-8">
                        <p className="leading-relaxed">
                            © {new Date().getFullYear()} {info.name},{" "}
                            {info.university}. Semua hak dilindungi.
                        </p>
                        <p>
                            Developed by{" "}
                            <span className="font-semibold text-white">
                                Bayu Albar Ladici
                            </span>
                        </p>
                    </div>
                </div>
            </footer>
        </div>
    );
}
