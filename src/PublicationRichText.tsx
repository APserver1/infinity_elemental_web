import { useEffect, useRef, useState } from "react";
import { EditorContent, useEditor, type Editor } from "@tiptap/react";
import { generateHTML, type JSONContent, mergeAttributes } from "@tiptap/core";
import StarterKit from "@tiptap/starter-kit";
import { TextStyleKit } from "@tiptap/extension-text-style";
import TextAlign from "@tiptap/extension-text-align";
import Highlight from "@tiptap/extension-highlight";
import Image from "@tiptap/extension-image";
import { TableKit } from "@tiptap/extension-table";
import DOMPurify from "dompurify";
import {
  Bold,
  Italic,
  Underline,
  Strikethrough,
  AlignLeft,
  AlignCenter,
  AlignRight,
  AlignJustify,
  List,
  ListOrdered,
  Quote,
  Link as LinkIcon,
  Unlink,
  Undo2,
  Redo2,
  ImagePlus,
  Table2,
  Minus,
  RemoveFormatting,
  Highlighter,
  Code,
  WrapText,
} from "lucide-react";
import { emptyDocument } from "./publication-model";

const EditorialImage = Image.extend({
  addAttributes() {
    return {
      ...this.parent?.(),
      width: {
        default: "100%",
        parseHTML: (e) => e.style.width || "100%",
        renderHTML: (a) => ({ "data-width": a.width }),
      },
      alignment: {
        default: "center",
        parseHTML: (e) => e.getAttribute("data-alignment") || "center",
        renderHTML: (a) => ({ "data-alignment": a.alignment }),
      },
    };
  },
  renderHTML({ HTMLAttributes }) {
    const width = String(HTMLAttributes["data-width"] || "100%");
    const align = HTMLAttributes["data-alignment"];
    return [
      "img",
      mergeAttributes(this.options.HTMLAttributes, HTMLAttributes, {
        style: `width:${/^\d{1,3}%$/.test(width) ? width : "100%"};margin-left:${align === "left" ? "0" : "auto"};margin-right:${align === "right" ? "0" : "auto"};display:block`,
      }),
    ];
  },
});
export function richExtensions() {
  return [
    StarterKit.configure({
      link: {
        openOnClick: false,
        HTMLAttributes: { rel: "noopener noreferrer", target: "_blank" },
      },
    }),
    TextStyleKit,
    TextAlign.configure({ types: ["heading", "paragraph"] }),
    Highlight.configure({ multicolor: true }),
    EditorialImage.configure({ allowBase64: false }),
    TableKit.configure({ table: { resizable: true } }),
  ];
}
export function richHTML(content: JSONContent) {
  try {
    return DOMPurify.sanitize(generateHTML(content, richExtensions()), {
      FORBID_TAGS: [
        "script",
        "iframe",
        "object",
        "embed",
        "form",
        "input",
        "button",
        "style",
      ],
      FORBID_ATTR: ["srcset"],
    });
  } catch {
    return "<p>No se pudo mostrar este bloque.</p>";
  }
}
export function RichContent({ content }: { content: JSONContent }) {
  return (
    <div
      className="post-rich-content"
      dangerouslySetInnerHTML={{ __html: richHTML(content) }}
    />
  );
}

function Tool({
  label,
  active = false,
  disabled = false,
  onClick,
  children,
}: {
  label: string;
  active?: boolean;
  disabled?: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      className={`rte-tool ${active ? "is-active" : ""}`}
      aria-label={label}
      title={label}
      aria-pressed={active}
      disabled={disabled}
      onMouseDown={(e) => e.preventDefault()}
      onClick={onClick}
    >
      {children}
    </button>
  );
}
export function RichTextEditor({
  value,
  onChange,
  onUpload,
  label,
}: {
  value: JSONContent;
  onChange: (value: JSONContent) => void;
  onUpload: (file: File) => Promise<string>;
  label: string;
}) {
  const onChangeRef = useRef(onChange);
  onChangeRef.current = onChange;
  const uploadRef = useRef(onUpload);
  uploadRef.current = onUpload;
  const fileInput = useRef<HTMLInputElement>(null);
  const [error, setError] = useState("");
  const [uploading, setUploading] = useState(false);
  const [linkOpen, setLinkOpen] = useState(false);
  const [link, setLink] = useState("");
  const selectionRef = useRef<{ from: number; to: number } | null>(null);
  async function insertImage(file: File, editor: Editor) {
    setError("");
    setUploading(true);
    try {
      const url = await uploadRef.current(file);
      editor
        .chain()
        .focus()
        .setImage({ src: url, alt: file.name.replace(/\.[^.]+$/, "") })
        .run();
    } catch (e) {
      setError(e instanceof Error ? e.message : "No se pudo cargar la imagen.");
    } finally {
      setUploading(false);
    }
  }
  const editor = useEditor({
    extensions: richExtensions(),
    content: value || emptyDocument(),
    shouldRerenderOnTransaction: true,
    onUpdate: ({ editor }) => onChangeRef.current(editor.getJSON()),
    editorProps: {
      attributes: {
        "aria-label": label,
        role: "textbox",
        "aria-multiline": "true",
        class: "post-rich-content",
      },
      handlePaste: (_view, event) => {
        const file = Array.from(event.clipboardData?.files || []).find((f) =>
          f.type.startsWith("image/"),
        );
        if (file && editor) {
          void insertImage(file, editor);
          return true;
        }
        return false;
      },
      handleDrop: (_view, event) => {
        const file = Array.from(event.dataTransfer?.files || []).find((f) =>
          f.type.startsWith("image/"),
        );
        if (file && editor) {
          event.preventDefault();
          void insertImage(file, editor);
          return true;
        }
        return false;
      },
    },
  });
  useEffect(() => {
    if (editor && JSON.stringify(editor.getJSON()) !== JSON.stringify(value))
      editor.commands.setContent(value || emptyDocument(), {
        emitUpdate: false,
      });
  }, [value, editor]);
  if (!editor) return null;
  const apply = (action: (e: Editor) => void) => () => action(editor);
  const textStyle = editor.getAttributes("textStyle");
  function openLink() {
    selectionRef.current = {
      from: editor!.state.selection.from,
      to: editor!.state.selection.to,
    };
    setLink(editor!.getAttributes("link").href || "https://");
    setLinkOpen(true);
  }
  function applyLink() {
    try {
      const url = new URL(link);
      if (!["http:", "https:", "mailto:"].includes(url.protocol))
        throw Error("Usa un enlace https://, http:// o mailto:.");
      let chain = editor!.chain().focus();
      if (selectionRef.current)
        chain = chain.setTextSelection(selectionRef.current);
      chain.extendMarkRange("link").setLink({ href: url.href }).run();
      setLinkOpen(false);
      setError("");
    } catch (e) {
      setError(e instanceof Error ? e.message : "El enlace no es válido.");
    }
  }
  return (
    <div className="rich-editor">
      <div
        className="rte-toolbar"
        role="toolbar"
        aria-label={`Formato de ${label}`}
      >
        <div className="rte-group">
          <select
            aria-label="Tipo de párrafo"
            value={
              editor.isActive("heading")
                ? `h${editor.getAttributes("heading").level}`
                : "p"
            }
            onChange={(e) => {
              const level = Number(e.target.value.slice(1));
              if (level)
                editor
                  .chain()
                  .focus()
                  .setHeading({ level: level as 1 | 2 | 3 | 4 })
                  .run();
              else editor.chain().focus().setParagraph().run();
            }}
          >
            <option value="p">Párrafo</option>
            <option value="h1">Título grande</option>
            <option value="h2">Título</option>
            <option value="h3">Subtítulo</option>
            <option value="h4">Título pequeño</option>
          </select>
          <select
            aria-label="Fuente"
            value={textStyle.fontFamily || ""}
            onChange={(e) =>
              e.target.value
                ? editor.chain().focus().setFontFamily(e.target.value).run()
                : editor.chain().focus().unsetFontFamily().run()
            }
          >
            <option value="">Fuente del sitio</option>
            <option value="DM Sans">DM Sans</option>
            <option value="Space Grotesk">Space Grotesk</option>
            <option value="Georgia">Georgia</option>
            <option value="Arial">Arial</option>
            <option value="Verdana">Verdana</option>
            <option value="Courier New">Monoespaciada</option>
          </select>
          <select
            aria-label="Tamaño del texto"
            value={textStyle.fontSize || ""}
            onChange={(e) =>
              e.target.value
                ? editor.chain().focus().setFontSize(e.target.value).run()
                : editor.chain().focus().unsetFontSize().run()
            }
          >
            <option value="">Tamaño</option>
            {[12, 14, 16, 18, 20, 24, 28, 32, 40, 48, 64, 72].map((size) => (
              <option value={`${size}px`} key={size}>
                {size} px
              </option>
            ))}
          </select>
        </div>
        <div className="rte-group">
          <Tool
            label="Negrita"
            active={editor.isActive("bold")}
            onClick={apply((e) => e.chain().focus().toggleBold().run())}
          >
            <Bold size={17} />
          </Tool>
          <Tool
            label="Cursiva"
            active={editor.isActive("italic")}
            onClick={apply((e) => e.chain().focus().toggleItalic().run())}
          >
            <Italic size={17} />
          </Tool>
          <Tool
            label="Subrayado"
            active={editor.isActive("underline")}
            onClick={apply((e) => e.chain().focus().toggleUnderline().run())}
          >
            <Underline size={17} />
          </Tool>
          <Tool
            label="Tachado"
            active={editor.isActive("strike")}
            onClick={apply((e) => e.chain().focus().toggleStrike().run())}
          >
            <Strikethrough size={17} />
          </Tool>
          <label className="rte-color" title="Color del texto">
            <span>A</span>
            <input
              type="color"
              aria-label="Color del texto"
              value={textStyle.color || "#eee7f3"}
              onChange={(e) =>
                editor.chain().focus().setColor(e.target.value).run()
              }
            />
          </label>
          <Tool
            label="Resaltar texto"
            active={editor.isActive("highlight")}
            onClick={apply((e) =>
              e.chain().focus().toggleHighlight({ color: "#644394" }).run(),
            )}
          >
            <Highlighter size={17} />
          </Tool>
        </div>
        <div className="rte-group">
          {[
            ["left", "Alinear a la izquierda", AlignLeft],
            ["center", "Centrar texto", AlignCenter],
            ["right", "Alinear a la derecha", AlignRight],
            ["justify", "Justificar texto", AlignJustify],
          ].map(([align, title, Icon]) => {
            const I = Icon as typeof AlignLeft;
            return (
              <Tool
                key={String(align)}
                label={String(title)}
                active={editor.isActive({ textAlign: align })}
                onClick={() =>
                  editor.chain().focus().setTextAlign(String(align)).run()
                }
              >
                <I size={17} />
              </Tool>
            );
          })}
          <select
            aria-label="Interlineado"
            value={textStyle.lineHeight || ""}
            onChange={(e) =>
              e.target.value
                ? editor.chain().focus().setLineHeight(e.target.value).run()
                : editor.chain().focus().unsetLineHeight().run()
            }
          >
            <option value="">Interlineado</option>
            {["1", "1.25", "1.5", "1.75", "2"].map((x) => (
              <option key={x}>{x}</option>
            ))}
          </select>
        </div>
        <div className="rte-group">
          <Tool
            label="Lista con viñetas"
            active={editor.isActive("bulletList")}
            onClick={apply((e) => e.chain().focus().toggleBulletList().run())}
          >
            <List size={17} />
          </Tool>
          <Tool
            label="Lista numerada"
            active={editor.isActive("orderedList")}
            onClick={apply((e) => e.chain().focus().toggleOrderedList().run())}
          >
            <ListOrdered size={17} />
          </Tool>
          <Tool
            label="Cita"
            active={editor.isActive("blockquote")}
            onClick={apply((e) => e.chain().focus().toggleBlockquote().run())}
          >
            <Quote size={17} />
          </Tool>
          <Tool
            label="Código"
            active={editor.isActive("codeBlock")}
            onClick={apply((e) => e.chain().focus().toggleCodeBlock().run())}
          >
            <Code size={17} />
          </Tool>
          <Tool
            label="Insertar enlace"
            active={editor.isActive("link")}
            onClick={openLink}
          >
            <LinkIcon size={17} />
          </Tool>
          <Tool
            label="Quitar enlace"
            disabled={!editor.isActive("link")}
            onClick={apply((e) => e.chain().focus().unsetLink().run())}
          >
            <Unlink size={17} />
          </Tool>
          <Tool
            label="Insertar imagen en el texto"
            disabled={uploading}
            onClick={() => fileInput.current?.click()}
          >
            <ImagePlus size={17} />
          </Tool>
          <Tool
            label="Insertar tabla"
            onClick={apply((e) =>
              e
                .chain()
                .focus()
                .insertTable({ rows: 3, cols: 3, withHeaderRow: true })
                .run(),
            )}
          >
            <Table2 size={17} />
          </Tool>
          <Tool
            label="Separador"
            onClick={apply((e) => e.chain().focus().setHorizontalRule().run())}
          >
            <Minus size={17} />
          </Tool>
        </div>
        <div className="rte-group">
          <Tool
            label="Seleccionar párrafo"
            onClick={() => {
              const { $from } = editor.state.selection;
              editor
                .chain()
                .focus()
                .setTextSelection({ from: $from.start(), to: $from.end() })
                .run();
            }}
          >
            <WrapText size={17} />
          </Tool>
          <Tool
            label="Seleccionar todo el texto de la sección"
            onClick={apply((e) => e.chain().focus().selectAll().run())}
          >
            <span className="rte-all">Todo</span>
          </Tool>
          <Tool
            label="Limpiar formato"
            onClick={apply((e) =>
              e.chain().focus().unsetAllMarks().clearNodes().run(),
            )}
          >
            <RemoveFormatting size={17} />
          </Tool>
          <Tool
            label="Deshacer"
            disabled={!editor.can().undo()}
            onClick={apply((e) => e.chain().focus().undo().run())}
          >
            <Undo2 size={17} />
          </Tool>
          <Tool
            label="Rehacer"
            disabled={!editor.can().redo()}
            onClick={apply((e) => e.chain().focus().redo().run())}
          >
            <Redo2 size={17} />
          </Tool>
        </div>
      </div>
      {editor.isActive("table") && (
        <div className="rte-context-tools">
          <button
            type="button"
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => editor.chain().focus().addRowAfter().run()}
          >
            + Fila
          </button>
          <button
            type="button"
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => editor.chain().focus().addColumnAfter().run()}
          >
            + Columna
          </button>
          <button
            type="button"
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => editor.chain().focus().deleteRow().run()}
          >
            Quitar fila
          </button>
          <button
            type="button"
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => editor.chain().focus().deleteColumn().run()}
          >
            Quitar columna
          </button>
          <button
            type="button"
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => editor.chain().focus().mergeOrSplit().run()}
          >
            Combinar / dividir
          </button>
          <button
            type="button"
            onClick={() => editor.chain().focus().deleteTable().run()}
          >
            Quitar tabla
          </button>
        </div>
      )}
      {editor.isActive("image") && (
        <div className="rte-context-tools">
          <span>Imagen seleccionada</span>
          <select
            aria-label="Ancho de la imagen insertada"
            value={editor.getAttributes("image").width || "100%"}
            onChange={(e) =>
              editor
                .chain()
                .focus()
                .updateAttributes("image", { width: e.target.value })
                .run()
            }
          >
            {["25%", "50%", "75%", "100%"].map((x) => (
              <option key={x}>{x}</option>
            ))}
          </select>
          <select
            aria-label="Alineación de la imagen insertada"
            value={editor.getAttributes("image").alignment || "center"}
            onChange={(e) =>
              editor
                .chain()
                .focus()
                .updateAttributes("image", { alignment: e.target.value })
                .run()
            }
          >
            <option value="left">Izquierda</option>
            <option value="center">Centro</option>
            <option value="right">Derecha</option>
          </select>
          <input
            aria-label="Descripción de la imagen insertada"
            value={editor.getAttributes("image").alt || ""}
            onChange={(e) =>
              editor
                .chain()
                .updateAttributes("image", { alt: e.target.value })
                .run()
            }
          />
          <button
            type="button"
            onClick={() => editor.chain().focus().deleteSelection().run()}
          >
            Quitar imagen
          </button>
        </div>
      )}
      {linkOpen && (
        <div className="rte-link-form">
          <label>
            Dirección del enlace
            <input
              type="url"
              value={link}
              onChange={(e) => setLink(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  applyLink();
                }
              }}
            />
          </label>
          <button type="button" className="button small" onClick={applyLink}>
            Aplicar enlace
          </button>
          <button
            type="button"
            className="text-link"
            onClick={() => setLinkOpen(false)}
          >
            Cancelar
          </button>
        </div>
      )}
      <EditorContent editor={editor} />
      <input
        type="file"
        ref={fileInput}
        hidden
        accept="image/png,image/jpeg,image/webp,image/gif"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) void insertImage(f, editor);
          e.target.value = "";
        }}
      />
      <div className="rte-footer">
        <span>
          {uploading
            ? "Subiendo imagen…"
            : "Selecciona palabras para aplicar formato. «Seleccionar párrafo» afecta a la fila o párrafo actual."}
        </span>
        <span>
          {editor.getText().trim().split(/\s+/).filter(Boolean).length} palabras
        </span>
      </div>
      {error && (
        <div role="alert" className="notice error">
          {error}
        </div>
      )}
    </div>
  );
}
