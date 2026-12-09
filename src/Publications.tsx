import { useEffect, useRef, useState, type CSSProperties } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import {
  ArrowUpRight,
  ArrowLeft,
  Plus,
  Search,
  FileText,
  LoaderCircle,
  Eye,
  Pencil,
  Save,
  Send,
  ImagePlus,
  ArrowUp,
  ArrowDown,
  Copy,
  Trash2,
  ChevronDown,
  Check,
  RotateCcw,
  BookOpen,
  X,
} from "lucide-react";
import { backend, check, message } from "./backend";
import {
  categories,
  newSection,
  normalizeSections,
  type Publication,
  type PublicationSection,
  type SectionLayout,
} from "./publication-model";
import { RichContent, RichTextEditor } from "./PublicationRichText";
import "./publications.css";

const layouts: { value: SectionLayout; label: string; diagram: string }[] = [
  { value: "text", label: "Solo texto", diagram: "≡" },
  { value: "image-left", label: "Imagen a la izquierda", diagram: "▧ ≡" },
  { value: "image-right", label: "Imagen a la derecha", diagram: "≡ ▧" },
  { value: "image-top", label: "Imagen arriba", diagram: "▧ / ≡" },
  { value: "image-bottom", label: "Imagen abajo", diagram: "≡ / ▧" },
  { value: "image-only", label: "Solo imagen", diagram: "▧" },
];
function Feedback({ error, success }: { error?: string; success?: string }) {
  return error || success ? (
    <div
      className={`notice ${error ? "error" : "success"}`}
      role={error ? "alert" : "status"}
    >
      {error || success}
    </div>
  ) : null;
}
function Spinner() {
  return (
    <div className="loading">
      <LoaderCircle className="spin" />
      Cargando publicaciones…
    </div>
  );
}
function date(value: string | null) {
  return value
    ? new Date(value).toLocaleDateString("es", {
        day: "numeric",
        month: "long",
        year: "numeric",
      })
    : "Sin publicar";
}
function emptyPost(authorId: string, authorName: string): Publication {
  return {
    id: "",
    title: "",
    subtitle: "",
    description: "",
    banner_url: "",
    banner_focus: 50,
    author_id: authorId,
    author_name: authorName,
    category: "Novedades",
    status: "draft",
    sections: [newSection("text")],
    revision: 1,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
    published_at: null,
  };
}

export function Publications({ admin = false }: { admin?: boolean }) {
  const [posts, setPosts] = useState<Publication[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [category, setCategory] = useState("Todas");
  const [search, setSearch] = useState("");
  const [drafts, setDrafts] = useState(false);
  const [page, setPage] = useState(0);
  const [more, setMore] = useState(false);
  useEffect(() => {
    let alive = true;
    setLoading(true);
    setError("");
    (async () => {
      try {
        let q = backend.database
          .from("ie_posts")
          .select(
            "id,title,subtitle,description,banner_url,banner_focus,author_name,category,status,published_at,updated_at",
          )
          .eq("status", admin && drafts ? "draft" : "published")
          .order(admin && drafts ? "updated_at" : "published_at", {
            ascending: false,
          })
          .range(page * 12, page * 12 + 12);
        if (category !== "Todas") q = q.eq("category", category);
        const rows = check(await q) as Publication[];
        if (alive) {
          setMore(rows.length > 12);
          setPosts(rows.slice(0, 12));
        }
      } catch (e) {
        if (alive) setError(message(e));
      } finally {
        if (alive) setLoading(false);
      }
    })();
    return () => {
      alive = false;
    };
  }, [category, drafts, admin, page]);
  const visible = posts.filter((p) =>
    `${p.title} ${p.description}`
      .toLocaleLowerCase("es")
      .includes(search.toLocaleLowerCase("es")),
  );
  return (
    <section className="page publications-page">
      <div className="publications-intro">
        <div>
          <span className="eyebrow">HISTORIAS DESDE NUESTRO UNIVERSO</span>
          <h1>Más allá de los bloques.</h1>
          <p>
            Noticias, curiosidades y nuevas formas de descubrir Infinity
            Elemental.
          </p>
        </div>
        {admin && (
          <Link className="button" to="/publicaciones/nueva">
            <Plus size={18} />
            Nueva publicación
          </Link>
        )}
      </div>
      <div className="post-filters">
        <div className="post-category-tabs" aria-label="Categorías">
          {["Todas", ...categories].map((c) => (
            <button
              className={category === c ? "active" : ""}
              type="button"
              key={c}
              onClick={() => {
                setCategory(c);
                setPage(0);
              }}
            >
              {c}
            </button>
          ))}
        </div>
        <label className="post-search">
          <Search size={17} />
          <input
            type="search"
            aria-label="Buscar publicaciones en esta página"
            placeholder="Buscar en esta página…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </label>
      </div>
      {admin && (
        <div className="post-admin-filters">
          <button
            type="button"
            className={!drafts ? "active" : ""}
            onClick={() => {
              setDrafts(false);
              setPage(0);
            }}
          >
            Publicadas
          </button>
          <button
            type="button"
            className={drafts ? "active" : ""}
            onClick={() => {
              setDrafts(true);
              setPage(0);
            }}
          >
            Borradores del equipo
          </button>
        </div>
      )}
      <Feedback error={error} />
      {loading ? (
        <Spinner />
      ) : visible.length ? (
        <div className="post-cards">
          {visible.map((post) => (
            <article className="post-card" key={post.id}>
              <Link to={`/publicaciones/${post.id}`} className="post-card-link">
                <div className="post-card-cover">
                  {post.banner_url ? (
                    <img
                      src={post.banner_url}
                      style={{ objectPosition: `center ${post.banner_focus}%` }}
                      alt={post.title}
                      loading="lazy"
                    />
                  ) : (
                    <FileText size={42} />
                  )}
                  <span
                    className="tag"
                    data-cat={post.status === "draft" ? undefined : post.category}
                  >
                    {post.status === "draft" ? "BORRADOR" : post.category}
                  </span>
                </div>
                <div className="post-card-body">
                  <span className="post-date">{date(post.published_at)}</span>
                  <h2>{post.title}</h2>
                  <p>{post.description}</p>
                  <span className="text-link">
                    Leer publicación <ArrowUpRight size={17} />
                  </span>
                </div>
              </Link>
              <div className="post-card-footer">
                <span>Por {post.author_name}</span>
                {admin && (
                  <Link
                    to={`/publicaciones/${post.id}/editar`}
                    className="text-link"
                  >
                    <Pencil size={14} />
                    Editar
                  </Link>
                )}
              </div>
            </article>
          ))}
        </div>
      ) : (
        !error && (
          <div className="empty">
            <BookOpen size={42} />
            <h2>
              {search
                ? "No encontramos coincidencias."
                : drafts
                  ? "Aquí empiezan las próximas historias."
                  : "Hay historias por contar."}
            </h2>
            <p>
              {search
                ? "Prueba con otro texto o cambia de página."
                : drafts
                  ? "Crea un borrador y dale forma antes de publicarlo."
                  : "Las publicaciones del equipo aparecerán aquí cuando estén listas."}
            </p>
            {admin && (
              <Link className="button glass" to="/publicaciones/nueva">
                <Plus size={17} />
                Escribir una publicación
              </Link>
            )}
          </div>
        )
      )}
      <div className="post-pagination">
        {page > 0 && (
          <button
            className="button glass"
            onClick={() => setPage((p) => p - 1)}
          >
            Página anterior
          </button>
        )}
        {(more || page > 0) && <span>Página {page + 1}</span>}
        {more && (
          <button
            className="button glass"
            onClick={() => setPage((p) => p + 1)}
          >
            Siguiente página
          </button>
        )}
      </div>
    </section>
  );
}

export function ArticleView({
  post,
  preview = false,
}: {
  post: Publication;
  preview?: boolean;
}) {
  return (
    <article
      className={`publication-article ${preview ? "article-preview" : ""}`}
    >
      <div className="post-banner">
        {post.banner_url ? (
          <img
            src={post.banner_url}
            alt={post.title || "Banner de la publicación"}
            style={{ objectPosition: `center ${post.banner_focus}%` }}
          />
        ) : (
          <div className="post-banner-placeholder">
            <ImagePlus size={42} />
            <span>Banner de la publicación</span>
          </div>
        )}
      </div>
      <header className="post-article-heading">
        <div className="post-article-meta">
          <span className="eyebrow" data-cat={post.category}>
            {post.category}
            {post.status === "draft" ? " · BORRADOR" : ""}
          </span>
          <span>
            Escrito por{" "}
            <strong>{post.author_name || "Equipo Infinity Elemental"}</strong>
            <small>{date(post.published_at)}</small>
          </span>
        </div>
        <h1>{post.title || "El título de tu próxima historia"}</h1>
        {post.subtitle && <h2>{post.subtitle}</h2>}
        {post.description && (
          <p className="post-description">{post.description}</p>
        )}
      </header>
      <div className="post-article-sections">
        {normalizeSections(post.sections).map((section) => (
          <ArticleSection section={section} key={section.id} />
        ))}
      </div>
    </article>
  );
}
function ArticleSection({ section }: { section: PublicationSection }) {
  const showImage = section.layout !== "text" && section.image_url;
  const showText = section.layout !== "image-only";
  const style = {
    "--post-image-width": `${Math.max(20, Math.min(70, section.image_width))}%`,
    alignItems: section.vertical_align,
  } as CSSProperties;
  return (
    <section
      className={`post-article-section post-layout-${section.layout} post-surface-${section.surface}`}
      style={style}
    >
      {showImage && (
        <figure className="post-section-figure">
          <img
            src={section.image_url}
            alt={section.image_alt}
            style={{
              objectFit: section.image_fit,
              objectPosition: `center ${section.image_focus}%`,
              aspectRatio: section.image_aspect,
              minHeight: section.image_aspect === "auto" ? 0 : undefined,
            }}
            loading="lazy"
          />
          {section.caption && <figcaption>{section.caption}</figcaption>}
        </figure>
      )}
      {showText && (
        <div className="post-section-copy">
          <RichContent content={section.content} />
        </div>
      )}
    </section>
  );
}
export function PublicationPage({ canEdit = false }: { canEdit?: boolean }) {
  const { id } = useParams();
  const [post, setPost] = useState<Publication | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    let alive = true;
    setLoading(true);
    (async () => {
      try {
        const row = check(
          await backend.database
            .from("ie_posts")
            .select("*")
            .eq("id", id!)
            .single(),
        ) as Publication;
        if (alive) setPost(row);
      } catch (e) {
        if (alive) setError(message(e));
      } finally {
        if (alive) setLoading(false);
      }
    })();
    return () => {
      alive = false;
    };
  }, [id]);
  return (
    <section className="publication-reader">
      <div className="post-reader-nav">
        <Link className="text-link" to="/publicaciones">
          <ArrowLeft size={16} />
          Todas las publicaciones
        </Link>
        {canEdit && post && (
          <Link
            className="button glass small"
            to={`/publicaciones/${post.id}/editar`}
          >
            <Pencil size={15} />
            Editar publicación
          </Link>
        )}
      </div>
      {loading ? (
        <Spinner />
      ) : post ? (
        <ArticleView post={post} />
      ) : (
        <div className="page">
          <h1>Publicación no disponible.</h1>
          <p>Puede ser un borrador o una publicación que se retiró.</p>
          <Feedback error={error} />
        </div>
      )}
    </section>
  );
}

export function PublicationEditor({
  userId,
  authorName,
}: {
  userId: string;
  authorName: string;
}) {
  const { id } = useParams();
  const navigate = useNavigate();
  const [post, setPost] = useState<Publication>(() =>
    emptyPost(userId, authorName),
  );
  const [loading, setLoading] = useState(!!id);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [dirty, setDirty] = useState(false);
  const [saving, setSaving] = useState(false);
  const [uploads, setUploads] = useState(0);
  const [preview, setPreview] = useState(false);
  const [recovery, setRecovery] = useState<Publication | null>(null);
  const [confirm, setConfirm] = useState<
    "delete" | "unpublish" | "leave" | null
  >(null);
  const [sectionPicker, setSectionPicker] = useState(false);
  const documentRef = useRef(post);
  documentRef.current = post;
  const dirtyRef = useRef(dirty);
  dirtyRef.current = dirty;
  const changes = useRef(0);
  const sectionNodes = useRef<Record<string, HTMLElement | null>>({});
  const localKey = `ie-post-draft:${userId}:${id || "new"}`;
  useEffect(() => {
    let alive = true;
    setLoading(!!id);
    setError("");
    setSuccess("");
    setDirty(false);
    setRecovery(null);
    (async () => {
      try {
        if (id) {
          const row = check(
            await backend.database
              .from("ie_posts")
              .select("*")
              .eq("id", id)
              .single(),
          ) as Publication;
          if (alive)
            setPost({ ...row, sections: normalizeSections(row.sections) });
        } else if (alive) setPost(emptyPost(userId, authorName));
        if (alive) {
          try {
            const local = localStorage.getItem(localKey);
            if (local) {
              const parsed = JSON.parse(local);
              if (parsed?.owner === userId && parsed?.post?.sections)
                setRecovery(parsed.post);
            }
          } catch {
            /* A blocked browser store does not prevent editing. */
          }
        }
      } catch (e) {
        if (alive) setError(message(e));
      } finally {
        if (alive) setLoading(false);
      }
    })();
    return () => {
      alive = false;
    };
  }, [id, userId]);
  useEffect(() => {
    if (!dirty || loading) return;
    const persist = () => {
      if (dirtyRef.current) {
        try {
          localStorage.setItem(
            localKey,
            JSON.stringify({ owner: userId, post: documentRef.current }),
          );
        } catch {
          /* Server saving remains available. */
        }
      }
    };
    const timer = setTimeout(persist, 700);
    return () => {
      clearTimeout(timer);
      persist();
    };
  }, [post, dirty, loading, localKey, userId]);
  useEffect(() => {
    const warn = (event: BeforeUnloadEvent) => {
      if (dirty || uploads > 0) {
        event.preventDefault();
        event.returnValue = "";
      }
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty, uploads]);
  function update(patch: Partial<Publication>) {
    changes.current++;
    setPost((p) => ({ ...p, ...patch }));
    setDirty(true);
    setSuccess("");
  }
  function updateSection(
    sectionId: string,
    patch: Partial<PublicationSection>,
  ) {
    changes.current++;
    setPost((p) => ({
      ...p,
      sections: p.sections.map((s) =>
        s.id === sectionId ? { ...s, ...patch } : s,
      ),
    }));
    setDirty(true);
    setSuccess("");
  }
  function clearLocal(key = localKey) {
    try {
      localStorage.removeItem(key);
    } catch {
      /* Ignore unavailable browser storage. */
    }
  }
  async function uploadImage(file: File) {
    if (
      !["image/png", "image/jpeg", "image/webp", "image/gif"].includes(
        file.type,
      )
    )
      throw Error("Usa una imagen PNG, JPG, WebP o GIF.");
    if (file.size > 10 * 1024 * 1024)
      throw Error("Cada imagen debe ser de 10 MB o menos.");
    setUploads((n) => n + 1);
    try {
      const key = `${userId}/publicaciones/${crypto.randomUUID()}-${file.name.replace(/[^a-zA-Z0-9._-]/g, "_")}`;
      return check(await backend.storage.from("ie-media").upload(key, file))!
        .url;
    } finally {
      setUploads((n) => n - 1);
    }
  }
  async function chooseBanner(file: File) {
    setError("");
    try {
      update({ banner_url: await uploadImage(file) });
    } catch (e) {
      setError(message(e));
    }
  }
  function addSection(layout: SectionLayout) {
    const section = newSection(layout);
    update({ sections: [...documentRef.current.sections, section] });
    setSectionPicker(false);
    requestAnimationFrame(() =>
      sectionNodes.current[section.id]?.scrollIntoView({
        behavior: "smooth",
        block: "start",
      }),
    );
  }
  function moveSection(sectionId: string, direction: number) {
    const rows = [...documentRef.current.sections];
    const index = rows.findIndex((s) => s.id === sectionId);
    const target = index + direction;
    if (target < 0 || target >= rows.length) return;
    [rows[index], rows[target]] = [rows[target], rows[index]];
    update({ sections: rows });
  }
  function duplicateSection(section: PublicationSection) {
    const rows = [...documentRef.current.sections];
    const index = rows.findIndex((s) => s.id === section.id);
    rows.splice(index + 1, 0, {
      ...structuredClone(section),
      id: crypto.randomUUID(),
    });
    update({ sections: rows });
  }
  async function save(status: "draft" | "published") {
    if (saving || uploads) return;
    const snapshot = documentRef.current;
    const version = changes.current;
    setError("");
    setSuccess("");
    if (!snapshot.title.trim()) {
      setError("Escribe un título para guardar la publicación.");
      return;
    }
    if (status === "published") {
      if (!snapshot.banner_url || !snapshot.description.trim()) {
        setError("Añade un banner y una descripción antes de publicar.");
        return;
      }
      const missing = snapshot.sections.findIndex(
        (s) => s.layout !== "text" && !s.image_url,
      );
      if (missing >= 0) {
        setError(
          `Añade la imagen de la sección ${missing + 1} o cambia su composición a «Solo texto».`,
        );
        return;
      }
    }
    setSaving(true);
    if (document.activeElement instanceof HTMLElement)
      document.activeElement.blur();
    try {
      const record = {
        title: snapshot.title.trim(),
        subtitle: snapshot.subtitle.trim(),
        description: snapshot.description.trim(),
        banner_url: snapshot.banner_url,
        banner_focus: snapshot.banner_focus,
        category: snapshot.category,
        sections: snapshot.sections,
        status,
        published_at:
          status === "published"
            ? snapshot.published_at || new Date().toISOString()
            : snapshot.published_at,
        author_id: snapshot.author_id || userId,
      };
      const result = snapshot.id
        ? await backend.database
            .from("ie_posts")
            .update(record)
            .eq("id", snapshot.id)
            .eq("revision", snapshot.revision)
            .select()
            .maybeSingle()
        : await backend.database
            .from("ie_posts")
            .insert(record)
            .select()
            .single();
      const saved = check(result) as Publication | null;
      if (!saved)
        throw Error(
          "Otra persona guardó cambios en esta publicación. Conserva tu copia local y recarga antes de volver a guardar.",
        );
      if (changes.current === version) {
        setPost({ ...saved, sections: normalizeSections(saved.sections) });
        setDirty(false);
        clearLocal();
      } else
        setPost((p) => ({
          ...p,
          id: saved.id,
          revision: saved.revision,
          status: saved.status,
          published_at: saved.published_at,
        }));
      setSuccess(
        status === "published"
          ? "Publicación guardada y visible para los lectores."
          : "Borrador guardado en el servidor.",
      );
      if (!id && changes.current === version)
        navigate(`/publicaciones/${saved.id}/editar`, { replace: true });
    } catch (e) {
      setError(message(e));
    } finally {
      setSaving(false);
      setConfirm(null);
    }
  }
  async function removePost() {
    if (!post.id) return;
    setSaving(true);
    try {
      check(await backend.database.from("ie_posts").delete().eq("id", post.id));
      clearLocal();
      setDirty(false);
      navigate("/publicaciones");
    } catch (e) {
      setError(message(e));
    } finally {
      setSaving(false);
      setConfirm(null);
    }
  }
  function leave() {
    if (dirty || uploads) setConfirm("leave");
    else navigate("/publicaciones");
  }
  if (loading) return <Spinner />;
  if (id && !post.id)
    return (
      <section className="page">
        <Feedback error={error || "No se encontró la publicación."} />
        <Link to="/publicaciones">Volver a publicaciones</Link>
      </section>
    );
  return (
    <section className={`post-editor ${preview ? "is-preview" : ""}`}>
      <header className="post-editor-bar">
        <div className="post-editor-title">
          <button
            className="icon-button"
            type="button"
            aria-label="Volver a publicaciones"
            onClick={leave}
          >
            <ArrowLeft size={19} />
          </button>
          <div>
            <span className="eyebrow">ESTUDIO EDITORIAL</span>
            <h1>{post.id ? "Editar publicación" : "Nueva publicación"}</h1>
          </div>
          <span className={`post-save-state ${dirty ? "unsaved" : ""}`}>
            {saving ? (
              <>
                <LoaderCircle className="spin" size={14} />
                Guardando…
              </>
            ) : uploads ? (
              <>
                <LoaderCircle className="spin" size={14} />
                Subiendo imagen…
              </>
            ) : dirty ? (
              "Cambios sin guardar"
            ) : post.id ? (
              <>
                <Check size={14} />
                Guardado
              </>
            ) : (
              "Borrador nuevo"
            )}
          </span>
        </div>
        <div className="post-editor-actions">
          <button
            type="button"
            className="button glass small"
            onClick={() => setPreview((p) => !p)}
          >
            {preview ? <Pencil size={15} /> : <Eye size={15} />}{" "}
            {preview ? "Seguir editando" : "Vista previa"}
          </button>
          <button
            type="button"
            className="button glass small"
            disabled={saving || !!uploads}
            onClick={() => void save(post.status)}
          >
            <Save size={15} />
            {post.status === "published"
              ? "Guardar cambios"
              : "Guardar borrador"}
          </button>
          {post.status === "draft" && (
            <button
              type="button"
              className="button small"
              disabled={saving || !!uploads}
              onClick={() => void save("published")}
            >
              <Send size={15} />
              Publicar
            </button>
          )}
        </div>
      </header>
      <div className="post-editor-messages">
        <Feedback error={error} success={success} />
        {recovery && (
          <div className="post-recovery">
            <div>
              <RotateCcw size={18} />
              <span>Hay una copia local con cambios de esta publicación.</span>
            </div>
            <button
              type="button"
              className="text-link"
              onClick={() => {
                setPost({
                  ...recovery,
                  id: post.id,
                  revision: post.revision,
                  author_id: post.author_id,
                  author_name: post.author_name,
                });
                setRecovery(null);
                setDirty(true);
                changes.current++;
              }}
            >
              Recuperar cambios
            </button>
            <button
              type="button"
              className="text-link"
              onClick={() => {
                clearLocal();
                setRecovery(null);
              }}
            >
              Descartar copia
            </button>
          </div>
        )}
      </div>
      {preview ? (
        <div className="post-editor-preview">
          <div className="post-preview-notice">
            <Eye size={16} />
            Vista previa · los cambios no se publican hasta que pulses Publicar
            o Guardar cambios.
          </div>
          <ArticleView post={post} preview />
        </div>
      ) : (
        <div className="post-editor-workspace" inert={saving}>
          <aside className="post-outline">
            <span className="eyebrow">TU PUBLICACIÓN</span>
            <button
              type="button"
              onClick={() =>
                document
                  .getElementById("post-header-editor")
                  ?.scrollIntoView({ behavior: "smooth" })
              }
            >
              <ImagePlus size={16} />
              Cabecera y banner
            </button>
            {post.sections.map((s, i) => (
              <button
                type="button"
                key={s.id}
                onClick={() =>
                  sectionNodes.current[s.id]?.scrollIntoView({
                    behavior: "smooth",
                    block: "start",
                  })
                }
              >
                <span className="post-outline-number">
                  {String(i + 1).padStart(2, "0")}
                </span>
                {layouts.find((l) => l.value === s.layout)?.label || "Sección"}
              </button>
            ))}
            <button
              type="button"
              className="post-outline-add"
              onClick={() => {
                setSectionPicker(true);
                document
                  .getElementById("post-add-section")
                  ?.scrollIntoView({ behavior: "smooth" });
              }}
            >
              <Plus size={16} />
              Añadir sección
            </button>
            <p>
              Selecciona una palabra, una línea o un párrafo dentro de cada
              sección para darle su propio formato.
            </p>
            {post.id && (
              <Link
                className="text-link"
                to={`/publicaciones/${post.id}`}
                target="_blank"
              >
                <Eye size={15} />
                Abrir página
              </Link>
            )}
            <div className="post-outline-bottom">
              {post.status === "published" && (
                <button type="button" onClick={() => setConfirm("unpublish")}>
                  Retirar publicación
                </button>
              )}
              {post.id && (
                <button
                  type="button"
                  className="post-danger"
                  onClick={() => setConfirm("delete")}
                >
                  <Trash2 size={14} />
                  Eliminar publicación
                </button>
              )}
            </div>
          </aside>
          <div className="post-editor-canvas">
            <section id="post-header-editor" className="post-header-editor">
              <div className="post-block-heading">
                <span className="eyebrow">00 / CABECERA DE LA PUBLICACIÓN</span>
                <span className="tag">
                  Escrito por {post.author_name || authorName}
                </span>
              </div>
              <div className="post-banner-editor">
                {post.banner_url ? (
                  <img
                    src={post.banner_url}
                    alt="Banner de la publicación"
                    style={{ objectPosition: `center ${post.banner_focus}%` }}
                  />
                ) : (
                  <div className="post-banner-placeholder">
                    <ImagePlus size={40} />
                    <h2>La primera mirada a tu historia.</h2>
                    <p>
                      Añade un banner horizontal. PNG, JPG, WebP o GIF · hasta
                      10 MB.
                    </p>
                  </div>
                )}
                <label className="button glass post-banner-upload">
                  <ImagePlus size={17} />
                  {post.banner_url ? "Cambiar banner" : "Subir banner"}
                  <input
                    type="file"
                    accept="image/png,image/jpeg,image/webp,image/gif"
                    disabled={!!uploads}
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) void chooseBanner(file);
                      e.target.value = "";
                    }}
                  />
                </label>
              </div>
              {post.banner_url && (
                <label className="post-range-label">
                  Encuadre vertical del banner{" "}
                  <input
                    aria-label="Encuadre del banner"
                    type="range"
                    min={0}
                    max={100}
                    value={post.banner_focus}
                    onChange={(e) =>
                      update({ banner_focus: Number(e.target.value) })
                    }
                  />
                </label>
              )}
              <label className="post-title-input">
                Título de la publicación
                <input
                  name="post-title"
                  value={post.title}
                  onChange={(e) => update({ title: e.target.value })}
                  maxLength={180}
                  placeholder="Una nueva historia de Infinity Elemental"
                />
              </label>
              <label>
                Subtítulo <span className="post-optional">opcional</span>
                <input
                  name="post-subtitle"
                  value={post.subtitle}
                  onChange={(e) => update({ subtitle: e.target.value })}
                  maxLength={240}
                  placeholder="Una segunda línea para despertar la curiosidad"
                />
              </label>
              <label>
                Descripción
                <textarea
                  name="post-description"
                  value={post.description}
                  onChange={(e) => update({ description: e.target.value })}
                  maxLength={1200}
                  rows={3}
                  placeholder="Presenta tu historia. Este texto también aparece en las tarjetas de Publicaciones."
                />
                <small>
                  {post.description.length}/1200 caracteres · visible en la
                  cabecera y en las tarjetas.
                </small>
              </label>
              <div className="post-header-bottom">
                <label>
                  Categoría
                  <select
                    aria-label="Categoría de la publicación"
                    value={post.category}
                    onChange={(e) => update({ category: e.target.value })}
                  >
                    {categories.map((c) => (
                      <option key={c}>{c}</option>
                    ))}
                  </select>
                </label>
                <p>
                  <FileText size={17} />
                  {post.sections.length} secciones ·{" "}
                  {post.status === "published"
                    ? "Publicada"
                    : "Solo visible para administradores"}
                </p>
              </div>
            </section>
            {post.sections.map((section, index) => (
              <section
                className="post-section-editor"
                key={section.id}
                ref={(node) => {
                  sectionNodes.current[section.id] = node;
                }}
                aria-label={`Sección ${index + 1}`}
              >
                <div className="post-block-heading">
                  <div>
                    <span className="post-outline-number">
                      {String(index + 1).padStart(2, "0")}
                    </span>
                    <h2>Sección {index + 1}</h2>
                  </div>
                  <div className="post-block-actions">
                    <button
                      type="button"
                      className="icon-button"
                      aria-label={`Subir sección ${index + 1}`}
                      disabled={index === 0}
                      onClick={() => moveSection(section.id, -1)}
                    >
                      <ArrowUp size={17} />
                    </button>
                    <button
                      type="button"
                      className="icon-button"
                      aria-label={`Bajar sección ${index + 1}`}
                      disabled={index === post.sections.length - 1}
                      onClick={() => moveSection(section.id, 1)}
                    >
                      <ArrowDown size={17} />
                    </button>
                    <button
                      type="button"
                      className="icon-button"
                      aria-label={`Duplicar sección ${index + 1}`}
                      onClick={() => duplicateSection(section)}
                    >
                      <Copy size={17} />
                    </button>
                    <button
                      type="button"
                      className="icon-button post-danger"
                      aria-label={`Eliminar sección ${index + 1}`}
                      onClick={() =>
                        update({
                          sections: post.sections.filter(
                            (s) => s.id !== section.id,
                          ),
                        })
                      }
                    >
                      <Trash2 size={17} />
                    </button>
                  </div>
                </div>
                <div className="post-section-options">
                  <label>
                    Composición
                    <select
                      aria-label={`Composición de sección ${index + 1}`}
                      value={section.layout}
                      onChange={(e) =>
                        updateSection(section.id, {
                          layout: e.target.value as SectionLayout,
                        })
                      }
                    >
                      {layouts.map((l) => (
                        <option key={l.value} value={l.value}>
                          {l.label}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label>
                    Fondo
                    <select
                      aria-label={`Fondo de sección ${index + 1}`}
                      value={section.surface}
                      onChange={(e) =>
                        updateSection(section.id, {
                          surface: e.target
                            .value as PublicationSection["surface"],
                        })
                      }
                    >
                      <option value="plain">Integrado con la página</option>
                      <option value="panel">Panel suave</option>
                      <option value="accent">Acento violeta</option>
                    </select>
                  </label>
                  {["image-left", "image-right"].includes(section.layout) && (
                    <label>
                      Alineación vertical
                      <select
                        value={section.vertical_align}
                        aria-label={`Alineación vertical de sección ${index + 1}`}
                        onChange={(e) =>
                          updateSection(section.id, {
                            vertical_align: e.target
                              .value as PublicationSection["vertical_align"],
                          })
                        }
                      >
                        <option value="start">Arriba</option>
                        <option value="center">Centro</option>
                        <option value="end">Abajo</option>
                      </select>
                    </label>
                  )}
                </div>
                <div
                  className={`post-edit-section-body edit-layout-${section.layout}`}
                  style={
                    {
                      "--post-image-width": `${section.image_width}%`,
                    } as CSSProperties
                  }
                >
                  {section.layout !== "text" && (
                    <SectionImage
                      section={section}
                      index={index}
                      upload={uploadImage}
                      onChange={(patch) => updateSection(section.id, patch)}
                      onError={setError}
                    />
                  )}{" "}
                  {section.layout !== "image-only" && (
                    <RichTextEditor
                      value={section.content}
                      onChange={(content) =>
                        updateSection(section.id, { content })
                      }
                      onUpload={uploadImage}
                      label={`Texto de sección ${index + 1}`}
                    />
                  )}
                </div>
              </section>
            ))}
            <section className="post-add-section" id="post-add-section">
              <button
                type="button"
                className="post-add-trigger"
                onClick={() => setSectionPicker((p) => !p)}
              >
                <Plus size={24} />
                <span>
                  Añadir una sección
                  <small>
                    Texto, imágenes y nuevas posibilidades para tu historia.
                  </small>
                </span>
                <ChevronDown size={19} />
              </button>
              {sectionPicker && (
                <div className="post-layout-picker">
                  {layouts.map((layout) => (
                    <button
                      type="button"
                      key={layout.value}
                      onClick={() => addSection(layout.value)}
                    >
                      <span>{layout.diagram}</span>
                      <strong>{layout.label}</strong>
                      <small>Añadir bloque</small>
                    </button>
                  ))}
                </div>
              )}
            </section>
            <div className="post-editor-end">
              <div>
                <span>
                  Tu historia crece contigo. Añade las secciones que necesites.
                </span>
                {post.id && (
                  <div className="post-end-management">
                    {post.status === "published" && (
                      <button
                        type="button"
                        className="text-link"
                        onClick={() => setConfirm("unpublish")}
                      >
                        Retirar publicación
                      </button>
                    )}
                    <button
                      type="button"
                      className="text-link post-danger"
                      onClick={() => setConfirm("delete")}
                    >
                      Eliminar publicación
                    </button>
                  </div>
                )}
              </div>
              <button
                type="button"
                className="button"
                disabled={saving || !!uploads}
                onClick={() =>
                  void save(post.status === "published" ? "published" : "draft")
                }
              >
                <Save size={16} />
                Guardar {post.status === "published" ? "cambios" : "borrador"}
              </button>
            </div>
          </div>
        </div>
      )}
      {confirm && (
        <div className="post-modal-overlay">
          <div
            className="post-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="post-confirm-title"
            onKeyDown={(event) => {
              if (event.key === "Escape") setConfirm(null);
              if (event.key === "Tab") {
                const buttons = Array.from(
                  event.currentTarget.querySelectorAll<HTMLButtonElement>(
                    "button:not(:disabled)",
                  ),
                );
                const first = buttons[0],
                  last = buttons[buttons.length - 1];
                if (event.shiftKey && document.activeElement === first) {
                  event.preventDefault();
                  last?.focus();
                } else if (!event.shiftKey && document.activeElement === last) {
                  event.preventDefault();
                  first?.focus();
                }
              }
            }}
          >
            <button
              type="button"
              className="icon-button post-modal-close"
              aria-label="Cerrar confirmación"
              onClick={() => setConfirm(null)}
            >
              <X size={20} />
            </button>
            <h2 id="post-confirm-title">
              {confirm === "delete"
                ? "¿Eliminar esta publicación?"
                : confirm === "unpublish"
                  ? "¿Retirarla de Publicaciones?"
                  : "Tienes cambios sin guardar."}
            </h2>
            <p>
              {confirm === "delete"
                ? "Se eliminará la página y su contenido. Esta acción no se puede deshacer."
                : confirm === "unpublish"
                  ? "La página dejará de estar disponible para los lectores y quedará como borrador."
                  : "Puedes quedarte para guardar. También tendrás una copia local de los últimos cambios en este navegador."}
            </p>
            <div>
              <button
                type="button"
                className="button glass"
                autoFocus
                onClick={() => setConfirm(null)}
              >
                Cancelar
              </button>
              <button
                type="button"
                className="button"
                disabled={saving}
                onClick={() => {
                  if (confirm === "delete") void removePost();
                  else if (confirm === "unpublish") void save("draft");
                  else navigate("/publicaciones");
                }}
              >
                {confirm === "delete"
                  ? "Eliminar"
                  : confirm === "unpublish"
                    ? "Retirar publicación"
                    : "Salir del editor"}
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}

function SectionImage({
  section,
  index,
  upload,
  onChange,
  onError,
}: {
  section: PublicationSection;
  index: number;
  upload: (file: File) => Promise<string>;
  onChange: (patch: Partial<PublicationSection>) => void;
  onError: (error: string) => void;
}) {
  const [busy, setBusy] = useState(false);
  return (
    <div className="post-image-controls">
      <div className="post-section-image-preview">
        {section.image_url ? (
          <img
            src={section.image_url}
            alt={section.image_alt || `Imagen de sección ${index + 1}`}
            style={{
              objectFit: section.image_fit,
              objectPosition: `center ${section.image_focus}%`,
            }}
          />
        ) : (
          <div>
            <ImagePlus size={32} />
            <span>Una imagen para esta sección</span>
          </div>
        )}
        <label className="button glass small">
          <ImagePlus size={16} />
          {busy
            ? "Subiendo…"
            : section.image_url
              ? "Cambiar imagen"
              : "Subir imagen"}
          <input
            type="file"
            aria-label={`Subir imagen de sección ${index + 1}`}
            accept="image/png,image/jpeg,image/webp,image/gif"
            disabled={busy}
            onChange={async (e) => {
              const file = e.target.files?.[0];
              e.target.value = "";
              if (!file) return;
              setBusy(true);
              onError("");
              try {
                onChange({
                  image_url: await upload(file),
                  image_alt:
                    section.image_alt || file.name.replace(/\.[^.]+$/, ""),
                });
              } catch (error) {
                onError(message(error));
              } finally {
                setBusy(false);
              }
            }}
          />
        </label>
      </div>
      {section.image_url && (
        <>
          <label>
            Texto alternativo
            <input
              aria-label={`Texto alternativo de imagen ${index + 1}`}
              value={section.image_alt}
              maxLength={300}
              onChange={(e) => onChange({ image_alt: e.target.value })}
              placeholder="Describe la imagen para quien no pueda verla"
            />
          </label>
          <label>
            Pie de imagen
            <input
              aria-label={`Pie de imagen ${index + 1}`}
              value={section.caption}
              maxLength={400}
              onChange={(e) => onChange({ caption: e.target.value })}
              placeholder="Un detalle o crédito opcional"
            />
          </label>
          <label>
            Ajuste
            <select
              value={section.image_fit}
              onChange={(e) =>
                onChange({ image_fit: e.target.value as "cover" | "contain" })
              }
            >
              <option value="cover">Rellenar el espacio</option>
              <option value="contain">Mostrar imagen completa</option>
            </select>
          </label>
          <label>
            Formato de la imagen
            <select
              aria-label={`Formato de imagen ${index + 1}`}
              value={section.image_aspect}
              onChange={(e) => onChange({ image_aspect: e.target.value })}
            >
              <option value="4 / 3">Horizontal · 4:3</option>
              <option value="3 / 4">Vertical · 3:4</option>
              <option value="1 / 1">Cuadrado · 1:1</option>
              <option value="16 / 9">Panorámico · 16:9</option>
              <option value="9 / 16">Vertical largo · 9:16</option>
              <option value="auto">Proporción original</option>
            </select>
          </label>
          <label className="post-range-label">
            Encuadre vertical
            <input
              type="range"
              min={0}
              max={100}
              value={section.image_focus}
              aria-label={`Encuadre de imagen ${index + 1}`}
              onChange={(e) =>
                onChange({ image_focus: Number(e.target.value) })
              }
            />
          </label>
          {["image-left", "image-right"].includes(section.layout) && (
            <label className="post-range-label">
              Ancho de la imagen · {section.image_width}%
              <input
                type="range"
                min={25}
                max={65}
                value={section.image_width}
                aria-label={`Ancho de imagen ${index + 1}`}
                onChange={(e) =>
                  onChange({ image_width: Number(e.target.value) })
                }
              />
            </label>
          )}
          <button
            type="button"
            className="text-link post-danger"
            onClick={() =>
              onChange({ image_url: "", image_alt: "", caption: "" })
            }
          >
            <Trash2 size={14} />
            Quitar imagen
          </button>
        </>
      )}
    </div>
  );
}
