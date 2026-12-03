// resources/js/components/rich-text.tsx
import { ChevronDown } from "lucide-react";
import { useEffect, useRef, useState } from "react";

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

export const stripTags = (html: string) =>
    html
        .replace(/<\/(p|h[1-6]|li|div|blockquote)>/gi, "$& ")
        .replace(/<[^>]*>/g, " ")
        .replace(/\s+/g, " ")
        .trim();

/** Pembersih ringan di sisi klien: hanya tag aman, tanpa atribut selain href. */
export function sanitizeHtml(html: string): string {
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

type Tone = "light" | "dark";

const BASE = [
    "leading-relaxed break-words",
    "[&>*:first-child]:mt-0 [&>*:last-child]:mb-0",
    "[&_p]:my-2 [&_p:empty]:hidden",
    "[&_ul]:my-2 [&_ul]:list-disc [&_ul]:pl-5",
    "[&_ol]:my-2 [&_ol]:list-decimal [&_ol]:pl-5",
    "[&_li]:my-0.5 [&_li>p]:my-0",
    "[&_a]:underline",
    "[&_blockquote]:border-l-2 [&_blockquote]:pl-3",
    "[&_h1]:my-2 [&_h1]:text-base [&_h1]:font-bold",
    "[&_h2]:my-2 [&_h2]:text-base [&_h2]:font-bold",
    "[&_h3]:my-2 [&_h3]:text-base [&_h3]:font-bold",
    "[&_h4]:my-2 [&_h4]:text-base [&_h4]:font-bold",
    "[&_strong]:font-semibold",
].join(" ");

const TONES: Record<Tone, string> = {
    // untuk latar gelap (kartu layanan, footer)
    dark: [
        "text-indigo-200",
        "[&_h1]:text-white [&_h2]:text-white [&_h3]:text-white [&_h4]:text-white",
        "[&_strong]:text-white",
        "[&_a]:text-teal-300 hover:[&_a]:text-teal-200",
        "[&_blockquote]:border-white/20",
    ].join(" "),
    // untuk latar terang
    light: [
        "text-slate-600 dark:text-slate-300",
        "[&_h1]:text-indigo-950 [&_h2]:text-indigo-950 [&_h3]:text-indigo-950 [&_h4]:text-indigo-950",
        "dark:[&_h1]:text-white dark:[&_h2]:text-white dark:[&_h3]:text-white dark:[&_h4]:text-white",
        "[&_a]:text-indigo-700 dark:[&_a]:text-indigo-300",
        "[&_blockquote]:border-indigo-200 dark:[&_blockquote]:border-white/20",
    ].join(" "),
};

const TOGGLE_TONES: Record<Tone, string> = {
    dark: "text-teal-300 hover:text-white focus-visible:ring-teal-300/40",
    light: "text-indigo-700 hover:text-indigo-900 focus-visible:ring-indigo-500/30 dark:text-indigo-300 dark:hover:text-white",
};

/** Toleransi: teks yang hanya lebih panjang sedikit dari batas tidak perlu diringkas. */
const TOLERANCE = 24;

type Props = {
    content: string;
    tone?: Tone;
    className?: string;
    /** Potong teks panjang dan beri tombol "Selengkapnya" / "Sembunyikan". */
    collapsible?: boolean;
    /** Tinggi teks saat diringkas (px). Sekitar 4 baris untuk 96. */
    collapsedHeight?: number;
};

/**
 * Menampilkan teks dari editor. Teks biasa tetap teks; HTML dibersihkan
 * lalu dirender. Sebelum dibersihkan (render awal / SSR) tampil teks polos,
 * jadi tag mentah tidak pernah terlihat.
 */
export default function RichText({
    content,
    tone = "light",
    className = "",
    collapsible = false,
    collapsedHeight = 96,
}: Props) {
    const isHtml = content.trimStart().startsWith("<");
    const [html, setHtml] = useState<string | null>(null);
    const [expanded, setExpanded] = useState(false);
    const [fullHeight, setFullHeight] = useState(0);
    const innerRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        setHtml(isHtml ? sanitizeHtml(content) : null);
    }, [content, isHtml]);

    // Ukur tinggi asli teks; ukur ulang saat lebar layar atau isi berubah.
    useEffect(() => {
        const el = innerRef.current;

        if (!collapsible || !el) {
            return;
        }

        const measure = () => setFullHeight(el.offsetHeight);

        measure();

        const observer = new ResizeObserver(measure);
        observer.observe(el);

        return () => observer.disconnect();
    }, [collapsible, content, html]);

    const cls = `${BASE} ${TONES[tone]}`;

    const body = !isHtml ? (
        <p className={`${cls} whitespace-pre-line`}>{content}</p>
    ) : html === null ? (
        <p className={cls}>{stripTags(content)}</p>
    ) : (
        <div className={cls} dangerouslySetInnerHTML={{ __html: html }} />
    );

    if (!collapsible) {
        return <div className={className}>{body}</div>;
    }

    const measured = fullHeight > 0;
    const isLong = measured && fullHeight > collapsedHeight + TOLERANCE;
    const collapsed = isLong && !expanded;

    // Sebelum terukur, batasi tinggi dulu supaya teks panjang tidak sempat tampil penuh.
    const maxHeight = !measured
        ? collapsedHeight + TOLERANCE
        : !isLong
          ? undefined
          : collapsed
            ? collapsedHeight
            : fullHeight;

    const fade = "linear-gradient(to bottom, black 55%, transparent 100%)";

    return (
        <div className={className}>
            <div
                className="overflow-hidden transition-[max-height] duration-500 ease-in-out motion-reduce:transition-none"
                style={{
                    maxHeight,
                    ...(collapsed && {
                        maskImage: fade,
                        WebkitMaskImage: fade,
                    }),
                }}
            >
                <div ref={innerRef}>{body}</div>
            </div>

            {isLong && (
                <button
                    type="button"
                    onClick={() => setExpanded((v) => !v)}
                    aria-expanded={expanded}
                    className={`mt-2 inline-flex items-center gap-1 rounded-md text-sm font-semibold transition focus-visible:ring-4 focus-visible:outline-none ${TOGGLE_TONES[tone]}`}
                >
                    {expanded ? "Sembunyikan" : "Selengkapnya"}
                    <ChevronDown
                        className={`h-4 w-4 transition-transform duration-300 ${
                            expanded ? "rotate-180" : ""
                        }`}
                    />
                </button>
            )}
        </div>
    );
}
