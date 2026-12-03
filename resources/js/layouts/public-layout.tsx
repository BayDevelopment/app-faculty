import { Link, usePage } from "@inertiajs/react";
import { Mail, MapPin, Menu, Moon, Phone, Sun, X } from "lucide-react";
import { useEffect, useState, type ReactNode } from "react";
import Blob from "@/components/blob";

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
/*  KOMPONEN KECIL NAVBAR                                               */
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
            className="grid h-10 w-10 shrink-0 place-items-center rounded-xl border border-slate-200 bg-white text-slate-700 shadow-sm transition hover:bg-slate-50 hover:text-indigo-700 focus-visible:ring-4 focus-visible:ring-indigo-500/20 focus-visible:outline-none dark:border-white/10 dark:bg-white/[0.06] dark:text-slate-200 dark:shadow-none dark:hover:bg-white/10 dark:hover:text-white"
        >
            {dark ? (
                <Sun className="h-[18px] w-[18px]" />
            ) : (
                <Moon className="h-[18px] w-[18px]" />
            )}
        </button>
    );
}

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
        "inline-flex h-10 items-center justify-center rounded-xl border border-slate-200 bg-white px-5 text-sm font-semibold text-slate-700 shadow-sm transition hover:bg-slate-50 hover:text-indigo-700 focus-visible:ring-4 focus-visible:ring-indigo-500/20 focus-visible:outline-none dark:border-white/10 dark:bg-white/[0.06] dark:text-slate-100 dark:shadow-none dark:hover:bg-white/10";
    const primary =
        "inline-flex h-10 items-center justify-center rounded-xl bg-indigo-700 px-5 text-sm font-semibold text-white shadow-md shadow-indigo-700/25 transition hover:bg-indigo-800 focus-visible:ring-4 focus-visible:ring-indigo-500/30 focus-visible:outline-none dark:bg-indigo-500 dark:shadow-none dark:hover:bg-indigo-400";

    if (loggedIn) {
        return (
            <div className={className}>
                <Link
                    href="/dashboard"
                    onClick={onNavigate}
                    className={primary}
                >
                    Dashboard
                </Link>
            </div>
        );
    }

    return (
        <div className={className}>
            <Link href="/login" onClick={onNavigate} className={ghost}>
                Masuk
            </Link>
            <Link href="/register" onClick={onNavigate} className={primary}>
                Daftar
            </Link>
        </div>
    );
}

/* ------------------------------------------------------------------ */
/*  TEKS DARI EDITOR (RICH TEXT)                                        */
/* ------------------------------------------------------------------ */

const ALLOWED_TAGS = new Set([
    "P",
    "BR",
    "STRONG",
    "B",
    "EM",
    "I",
    "U",
    "S",
    "STRIKE",
    "DEL",
    "UL",
    "OL",
    "LI",
    "H1",
    "H2",
    "H3",
    "H4",
    "A",
    "BLOCKQUOTE",
    "SPAN",
]);
const DROP_TAGS = new Set(["SCRIPT", "STYLE", "IFRAME", "OBJECT", "EMBED"]);

const stripTags = (html: string) =>
    html
        .replace(/<[^>]*>/g, " ")
        .replace(/\s+/g, " ")
        .trim();

/** Pembersih ringan di sisi klien: hanya tag aman, tanpa atribut selain href. */
function sanitizeHtml(html: string): string {
    if (typeof DOMParser === "undefined") {
        return "";
    }

    const doc = new DOMParser().parseFromString(html, "text/html");

    const clean = (parent: Element) => {
        Array.from(parent.children).forEach((child) => {
            const tag = child.tagName;

            if (DROP_TAGS.has(tag)) {
                child.remove();

                return;
            }

            clean(child);

            if (!ALLOWED_TAGS.has(tag)) {
                child.replaceWith(...Array.from(child.childNodes));

                return;
            }

            const href = child.getAttribute("href") ?? "";

            Array.from(child.attributes).forEach((attr) =>
                child.removeAttribute(attr.name),
            );

            if (tag === "A" && /^(https?:|mailto:|tel:|\/)/i.test(href)) {
                child.setAttribute("href", href);
                child.setAttribute("target", "_blank");
                child.setAttribute("rel", "noopener noreferrer");
            }
        });
    };

    clean(doc.body);

    return doc.body.innerHTML;
}

const FOOTER_RICH_CLASS = [
    "max-w-md leading-relaxed break-words text-indigo-200",
    "[&>*:first-child]:mt-0",
    "[&_p]:my-2 [&_p:empty]:hidden",
    "[&_h1]:mt-3 [&_h1]:mb-1.5 [&_h1]:text-base [&_h1]:font-bold [&_h1]:text-white",
    "[&_h2]:mt-3 [&_h2]:mb-1.5 [&_h2]:text-base [&_h2]:font-bold [&_h2]:text-white",
    "[&_h3]:mt-3 [&_h3]:mb-1.5 [&_h3]:text-base [&_h3]:font-bold [&_h3]:text-white",
    "[&_h4]:mt-3 [&_h4]:mb-1.5 [&_h4]:text-base [&_h4]:font-bold [&_h4]:text-white",
    "[&_strong]:font-semibold [&_strong]:text-white",
    "[&_ul]:my-2 [&_ul]:list-disc [&_ul]:pl-5",
    "[&_ol]:my-2 [&_ol]:list-decimal [&_ol]:pl-5",
    "[&_a]:text-teal-300 [&_a]:underline hover:[&_a]:text-teal-200",
    "[&_blockquote]:border-l-2 [&_blockquote]:border-white/20 [&_blockquote]:pl-3",
].join(" ");

/** Menampilkan deskripsi: teks biasa tetap teks, HTML dari editor dirender rapi. */
function RichDescription({ content }: { content: string }) {
    const isHtml = content.trimStart().startsWith("<");
    const [html, setHtml] = useState<string | null>(null);

    useEffect(() => {
        setHtml(isHtml ? sanitizeHtml(content) : null);
    }, [content, isHtml]);

    if (!isHtml) {
        return (
            <p className="max-w-md leading-relaxed whitespace-pre-line text-indigo-200">
                {content}
            </p>
        );
    }

    // Sebelum dibersihkan (render awal), tampilkan teks polos agar tidak muncul tag mentah
    if (html === null) {
        return (
            <p className="max-w-md leading-relaxed text-indigo-200">
                {stripTags(content)}
            </p>
        );
    }

    return (
        <div
            className={FOOTER_RICH_CLASS}
            dangerouslySetInnerHTML={{ __html: html }}
        />
    );
}

/* ------------------------------------------------------------------ */
/*  LAYOUT                                                              */
/* ------------------------------------------------------------------ */

type Props = {
    children: ReactNode;
    /** Opsional. Bila kosong, diambil dari shared prop `faculty`, lalu data cadangan. */
    faculty?: FacultyInfo;
    /** true untuk halaman dalam yang tidak punya hero, agar navbar langsung berlatar. */
    solidNav?: boolean;
};

export default function PublicLayout({
    children,
    faculty,
    solidNav = false,
}: Props) {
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
    const [scrolled, setScrolled] = useState(false);
    const { dark, toggle: toggleTheme } = useDarkMode();

    useEffect(() => {
        const onScroll = () => setScrolled(window.scrollY > 12);
        onScroll();
        window.addEventListener("scroll", onScroll, { passive: true });
        return () => window.removeEventListener("scroll", onScroll);
    }, []);

    // Tutup menu dengan Escape
    useEffect(() => {
        if (!menuOpen) {
            return;
        }

        const onKey = (e: KeyboardEvent) => {
            if (e.key === "Escape") {
                setMenuOpen(false);
            }
        };

        window.addEventListener("keydown", onKey);

        return () => window.removeEventListener("keydown", onKey);
    }, [menuOpen]);

    // Saat menu seluler terbuka, navbar tetap diberi latar agar menu terbaca
    const solid = solidNav || scrolled || menuOpen;

    return (
        <div className="min-h-screen bg-slate-50 font-sans text-slate-800 antialiased dark:bg-slate-950 dark:text-slate-200">
            {/* ============ NAVBAR ============ */}
            <header
                className={`fixed inset-x-0 top-0 z-50 transition-all duration-500 ${
                    menuOpen
                        ? "bg-white shadow-lg shadow-indigo-950/10 dark:bg-indigo-950 dark:shadow-black/30"
                        : solid
                          ? "border-b border-white/60 bg-white/80 shadow-sm shadow-indigo-900/5 backdrop-blur-xl dark:border-white/10 dark:bg-slate-950/80 dark:shadow-none"
                          : "border-b border-transparent bg-transparent"
                }`}
            >
                <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:h-[68px] sm:px-6 xl:h-16 lg:px-8">
                    {/* LOGO */}
                    <a
                        href="/#beranda"
                        onClick={() => setMenuOpen(false)}
                        className="flex min-w-0 items-center gap-3"
                    >
                        <span className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-white shadow-md sm:h-11 sm:w-11">
                            <img
                                src="/logo_unival.png"
                                alt="Logo Universitas Al-Khairiyah"
                                className="h-full w-full object-contain p-1"
                            />
                        </span>

                        <span className="min-w-0 leading-tight">
                            <span className="block truncate text-sm font-bold text-indigo-950 sm:text-[15px] dark:text-white">
                                {info.name}
                            </span>

                            <span className="block truncate text-[11px] text-slate-500 sm:text-xs dark:text-slate-400">
                                {info.university}
                            </span>
                        </span>
                    </a>

                    {/* DESKTOP NAV */}
                    <nav
                        className="hidden items-center gap-1 xl:flex"
                        aria-label="Navigasi utama"
                    >
                        {NAV.map((item) => (
                            <a
                                key={item.href}
                                href={item.href}
                                className="rounded-xl px-3 py-2 text-sm font-medium text-slate-600 transition-all duration-200 hover:bg-indigo-50 hover:text-indigo-700 dark:text-slate-300 dark:hover:bg-white/10 dark:hover:text-white"
                            >
                                {item.label}
                            </a>
                        ))}
                    </nav>

                    <div className="flex shrink-0 items-center gap-2">
                        {/* DESKTOP: tema + masuk + daftar */}
                        <div className="hidden items-center gap-2 xl:flex">
                            <ThemeToggle dark={dark} onToggle={toggleTheme} />
                            <AuthActions
                                loggedIn={loggedIn}
                                className="flex items-center gap-2"
                            />
                        </div>

                        {/* MOBILE + TABLET: tema + hamburger */}
                        <div className="flex items-center gap-2 xl:hidden">
                            <ThemeToggle dark={dark} onToggle={toggleTheme} />

                            <button
                                type="button"
                                onClick={() => setMenuOpen((v) => !v)}
                                className={`relative z-[60] grid h-10 w-10 place-items-center rounded-xl transition-all duration-300 ${
                                    menuOpen
                                        ? "bg-indigo-50 text-indigo-700 dark:bg-white/10 dark:text-white"
                                        : "text-indigo-900 hover:bg-indigo-50 dark:text-slate-100 dark:hover:bg-white/10"
                                }`}
                                aria-label={
                                    menuOpen ? "Tutup menu" : "Buka menu"
                                }
                                aria-expanded={menuOpen}
                                aria-controls="mobile-menu"
                            >
                                <Menu
                                    className={`absolute h-5 w-5 transition-all duration-300 ease-out ${
                                        menuOpen
                                            ? "scale-50 rotate-90 opacity-0"
                                            : "scale-100 rotate-0 opacity-100"
                                    }`}
                                />

                                <X
                                    className={`absolute h-5 w-5 transition-all duration-300 ease-out ${
                                        menuOpen
                                            ? "scale-100 rotate-0 opacity-100"
                                            : "scale-50 -rotate-90 opacity-0"
                                    }`}
                                />
                            </button>
                        </div>
                    </div>
                </div>

                {/* MOBILE / TABLET MENU */}
                <div
                    id="mobile-menu"
                    aria-hidden={!menuOpen}
                    className={`absolute inset-x-0 top-full bg-white shadow-xl shadow-indigo-950/10 transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] xl:hidden dark:bg-indigo-950 dark:shadow-black/30 ${
                        menuOpen
                            ? "visible max-h-[calc(100dvh-4rem)] translate-y-0 overflow-y-auto opacity-100"
                            : "invisible max-h-0 -translate-y-3 overflow-hidden opacity-0"
                    }`}
                >
                    <nav
                        className="mx-auto w-full max-w-2xl px-5 py-5 sm:px-8 sm:py-6"
                        aria-label="Navigasi seluler"
                    >
                        <div className="space-y-1.5">
                            {NAV.map((item, i) => (
                                <a
                                    key={item.href}
                                    href={item.href}
                                    onClick={() => setMenuOpen(false)}
                                    style={{
                                        transitionDelay: menuOpen
                                            ? `${60 + i * 45}ms`
                                            : "0ms",
                                    }}
                                    className={`group flex w-full items-center justify-center rounded-2xl px-5 py-3.5 text-center text-[15px] font-semibold text-slate-700 transition-all duration-300 ease-out hover:bg-indigo-50 hover:text-indigo-700 active:scale-[0.98] sm:py-4 sm:text-base dark:text-slate-200 dark:hover:bg-white/10 dark:hover:text-white ${
                                        menuOpen
                                            ? "translate-y-0 opacity-100"
                                            : "-translate-y-4 opacity-0"
                                    }`}
                                >
                                    <span className="transition-transform duration-300 group-hover:scale-[1.02]">
                                        {item.label}
                                    </span>
                                </a>
                            ))}
                        </div>

                        <div
                            style={{
                                transitionDelay: menuOpen
                                    ? `${60 + NAV.length * 45}ms`
                                    : "0ms",
                            }}
                            className={`mt-5 border-t border-slate-200 pt-5 transition-all duration-300 ease-out dark:border-white/10 ${
                                menuOpen
                                    ? "translate-y-0 opacity-100"
                                    : "-translate-y-4 opacity-0"
                            }`}
                        >
                            <AuthActions
                                loggedIn={loggedIn}
                                onNavigate={() => setMenuOpen(false)}
                                className="grid grid-cols-2 gap-3 [&>*]:h-12 [&>*:only-child]:col-span-2"
                            />
                        </div>
                    </nav>
                </div>
            </header>

            <main>{children}</main>

            {/* ============ FOOTER ============ */}
            <footer className="relative overflow-hidden bg-indigo-950 text-indigo-200 dark:border-t dark:border-white/10">
                <Blob className="-top-24 -left-24 h-80 w-80 bg-gradient-to-br from-indigo-500/30 to-sky-400/10" />
                <Blob className="-right-24 bottom-0 h-80 w-80 bg-gradient-to-br from-teal-400/20 to-emerald-300/5" />

                <div className="relative mx-auto grid max-w-7xl gap-10 px-4 py-16 sm:px-6 md:grid-cols-2 lg:grid-cols-4 lg:px-8">
                    {/* IDENTITAS FAKULTAS */}
                    <div className="lg:col-span-2">
                        <a
                            href="/#beranda"
                            className="inline-flex items-center gap-3"
                        >
                            <span className="flex h-12 w-12 items-center justify-center overflow-hidden rounded-xl bg-white shadow-md">
                                <img
                                    src="/logo_unival.png"
                                    alt={`Logo ${info.university}`}
                                    className="h-full w-full object-contain p-1"
                                />
                            </span>

                            <span className="leading-tight">
                                <span className="block text-sm font-bold text-white">
                                    {info.name}
                                </span>

                                <span className="block text-xs text-indigo-300">
                                    {info.university}
                                </span>
                            </span>
                        </a>

                        <div className="mt-5">
                            <RichDescription content={info.description} />
                        </div>
                    </div>

                    {/* TAUTAN */}
                    <div>
                        <h3 className="font-bold text-white">Tautan</h3>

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

                    {/* KONTAK */}
                    <div>
                        <h3 className="font-bold text-white">Hubungi kami</h3>

                        <ul className="mt-4 space-y-3 text-sm">
                            <li className="flex gap-3">
                                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-teal-300" />
                                <span>{info.address}</span>
                            </li>

                            <li className="flex gap-3">
                                <Mail className="mt-0.5 h-4 w-4 shrink-0 text-teal-300" />
                                <span className="break-all">{info.email}</span>
                            </li>

                            <li className="flex gap-3">
                                <Phone className="mt-0.5 h-4 w-4 shrink-0 text-teal-300" />
                                <span>{info.phone}</span>
                            </li>
                        </ul>
                    </div>
                </div>

                {/* COPYRIGHT */}
                <div className="relative border-t border-white/10">
                    <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-2 px-4 py-5 text-center text-sm text-indigo-300 sm:flex-row sm:px-6 sm:text-left lg:px-8">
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
