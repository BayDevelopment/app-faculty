// resources/js/components/youtube-preview.tsx

/** Sama dengan accessor youtube_id di model News (watch?v=, youtu.be/, embed/, shorts/, live/). */
const YT_RE =
    /(?:youtu\.be\/|youtube\.com\/(?:watch\?(?:.*&)?v=|embed\/|shorts\/|live\/))([\w-]{11})/;

export const youtubeIdOf = (url: string | null | undefined) =>
    url?.match(YT_RE)?.[1] ?? null;

/**
 * Preview video. Lebar mengikuti container, tinggi otomatis 16:9,
 * jadi pas di HP maupun desktop tanpa breakpoint tambahan.
 */
export function YoutubePreview({
    id,
    title = "Video YouTube",
}: {
    id: string;
    title?: string;
}) {
    return (
        <div className="aspect-video w-full overflow-hidden rounded-2xl border border-slate-200 bg-slate-950 dark:border-white/10">
            <iframe
                src={`https://www.youtube-nocookie.com/embed/${id}`}
                title={title}
                loading="lazy"
                allowFullScreen
                allow="accelerometer; encrypted-media; gyroscope; picture-in-picture"
                referrerPolicy="strict-origin-when-cross-origin"
                className="h-full w-full border-0"
            />
        </div>
    );
}
