import { useEditor, EditorContent } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';

type RichTextEditorProps = {
    value: string;
    onChange: (value: string) => void;
    placeholder?: string;
};

/**
 * Gaya isi editor tanpa plugin @tailwindcss/typography.
 * Tailwind preflight menghapus bullet/nomor dan ukuran heading,
 * jadi semuanya dipulihkan manual di sini.
 */
const CONTENT_CLASS = [
    'min-h-[220px] w-full px-4 py-3 text-sm leading-7 text-slate-800 outline-none dark:text-slate-100',
    '[&_p]:my-2',
    '[&_strong]:font-bold [&_em]:italic [&_s]:line-through',
    '[&_h2]:mb-2 [&_h2]:mt-4 [&_h2]:text-xl [&_h2]:font-bold [&_h2]:text-slate-900 dark:[&_h2]:text-white',
    '[&_h3]:mb-2 [&_h3]:mt-3 [&_h3]:text-lg [&_h3]:font-bold [&_h3]:text-slate-900 dark:[&_h3]:text-white',
    '[&_ul]:my-2 [&_ul]:list-disc [&_ul]:pl-6',
    '[&_ol]:my-2 [&_ol]:list-decimal [&_ol]:pl-6',
    '[&_li]:my-1 [&_li>p]:my-0',
].join(' ');

export default function RichTextEditor({
    value,
    onChange,
    placeholder = 'Tulis deskripsi...',
}: RichTextEditorProps) {
    const editor = useEditor({
        extensions: [
            StarterKit.configure({
                heading: {
                    levels: [2, 3],
                },
                bulletList: {
                    keepMarks: true,
                    keepAttributes: false,
                },
                orderedList: {
                    keepMarks: true,
                    keepAttributes: false,
                },
            }),
        ],

        content: value || '',

        immediatelyRender: false,

        // Render ulang toolbar di setiap perubahan seleksi/isi,
        // supaya status aktif (bold, italic, daftar, dst.) selalu terbarui.
        shouldRerenderOnTransaction: true,

        editorProps: {
            attributes: {
                class: CONTENT_CLASS,
                'data-placeholder': placeholder,
            },
        },

        onUpdate: ({ editor }) => {
            onChange(editor.getHTML());
        },
    });

    if (!editor) {
        return (
            <div className="rounded-xl border border-slate-200 bg-white dark:border-white/10 dark:bg-white/[0.04]">
                <div className="flex h-12 items-center px-4 text-sm text-slate-400">
                    Memuat editor...
                </div>
            </div>
        );
    }

    const buttonClass = (active = false) =>
        `inline-flex h-9 min-w-9 items-center justify-center rounded-lg px-2 text-sm font-semibold transition ${
            active
                ? 'bg-indigo-600 text-white shadow-sm'
                : 'text-slate-600 hover:bg-slate-100 hover:text-indigo-600 dark:text-slate-300 dark:hover:bg-white/10 dark:hover:text-indigo-300'
        }`;

    // Cegah tombol mengambil fokus, supaya seleksi teks di editor tidak hilang
    const keepFocus = (e: React.MouseEvent) => e.preventDefault();

    return (
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm dark:border-white/10 dark:bg-white/[0.04]">
            {/* TOOLBAR */}
            <div className="flex flex-wrap items-center gap-1 border-b border-slate-200 bg-slate-50 p-2 dark:border-white/10 dark:bg-white/[0.03]">
                {/* BOLD */}
                <button
                    type="button"
                    title="Tebal"
                    aria-pressed={editor.isActive('bold')}
                    className={buttonClass(editor.isActive('bold'))}
                    onMouseDown={keepFocus}
                    onClick={() => editor.chain().focus().toggleBold().run()}
                >
                    <strong>B</strong>
                </button>

                {/* ITALIC */}
                <button
                    type="button"
                    title="Miring"
                    aria-pressed={editor.isActive('italic')}
                    className={buttonClass(editor.isActive('italic'))}
                    onMouseDown={keepFocus}
                    onClick={() => editor.chain().focus().toggleItalic().run()}
                >
                    <em>I</em>
                </button>

                {/* STRIKETHROUGH */}
                <button
                    type="button"
                    title="Coret"
                    aria-pressed={editor.isActive('strike')}
                    className={buttonClass(editor.isActive('strike'))}
                    onMouseDown={keepFocus}
                    onClick={() => editor.chain().focus().toggleStrike().run()}
                >
                    <s>S</s>
                </button>

                <div className="mx-1 h-6 w-px bg-slate-200 dark:bg-white/10" />

                {/* H2 */}
                <button
                    type="button"
                    title="Heading 2"
                    aria-pressed={editor.isActive('heading', { level: 2 })}
                    className={buttonClass(
                        editor.isActive('heading', { level: 2 }),
                    )}
                    onMouseDown={keepFocus}
                    onClick={() =>
                        editor.chain().focus().toggleHeading({ level: 2 }).run()
                    }
                >
                    H2
                </button>

                {/* H3 */}
                <button
                    type="button"
                    title="Heading 3"
                    aria-pressed={editor.isActive('heading', { level: 3 })}
                    className={buttonClass(
                        editor.isActive('heading', { level: 3 }),
                    )}
                    onMouseDown={keepFocus}
                    onClick={() =>
                        editor.chain().focus().toggleHeading({ level: 3 }).run()
                    }
                >
                    H3
                </button>

                {/* PARAGRAPH */}
                <button
                    type="button"
                    title="Paragraf"
                    aria-pressed={editor.isActive('paragraph')}
                    className={buttonClass(editor.isActive('paragraph'))}
                    onMouseDown={keepFocus}
                    onClick={() => editor.chain().focus().setParagraph().run()}
                >
                    P
                </button>

                <div className="mx-1 h-6 w-px bg-slate-200 dark:bg-white/10" />

                {/* BULLET LIST */}
                <button
                    type="button"
                    title="Daftar titik"
                    aria-pressed={editor.isActive('bulletList')}
                    className={buttonClass(editor.isActive('bulletList'))}
                    onMouseDown={keepFocus}
                    onClick={() =>
                        editor.chain().focus().toggleBulletList().run()
                    }
                >
                    <span className="flex items-center gap-1">
                        <span>•</span>
                        <span className="text-xs">☰</span>
                    </span>
                </button>

                {/* ORDERED LIST */}
                <button
                    type="button"
                    title="Daftar bernomor"
                    aria-pressed={editor.isActive('orderedList')}
                    className={buttonClass(editor.isActive('orderedList'))}
                    onMouseDown={keepFocus}
                    onClick={() =>
                        editor.chain().focus().toggleOrderedList().run()
                    }
                >
                    <span className="flex items-center gap-1">
                        <span>1.</span>
                        <span className="text-xs">☰</span>
                    </span>
                </button>

                <div className="mx-1 h-6 w-px bg-slate-200 dark:bg-white/10" />

                {/* UNDO */}
                <button
                    type="button"
                    title="Undo"
                    disabled={!editor.can().chain().focus().undo().run()}
                    className={`${buttonClass()} disabled:cursor-not-allowed disabled:opacity-40`}
                    onMouseDown={keepFocus}
                    onClick={() => editor.chain().focus().undo().run()}
                >
                    ↶
                </button>

                {/* REDO */}
                <button
                    type="button"
                    title="Redo"
                    disabled={!editor.can().chain().focus().redo().run()}
                    className={`${buttonClass()} disabled:cursor-not-allowed disabled:opacity-40`}
                    onMouseDown={keepFocus}
                    onClick={() => editor.chain().focus().redo().run()}
                >
                    ↷
                </button>
            </div>

            {/* EDITOR */}
            <EditorContent editor={editor} />

            {/* FOOTER */}
            <div className="border-t border-slate-200 px-4 py-2 text-xs text-slate-400 dark:border-white/10 dark:text-slate-500">
                Gunakan toolbar untuk memformat deskripsi.
            </div>
        </div>
    );
}
