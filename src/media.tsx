import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import type { JSONContent } from "@tiptap/core";
import { backend, check, type Release } from "./backend";

/** Una imagen del mundo con su origen (versión o publicación). */
export type MediaItem = {
  src: string;
  title: string;
  meta: string;
  href?: string;
  date: string;
};

export function shortDate(value: string | null | undefined) {
  return value
    ? new Date(value).toLocaleDateString("es", {
        day: "numeric",
        month: "short",
        year: "numeric",
      })
    : "";
}

const MARKDOWN_IMAGE = /!\[[^\]]*\]\(\s*<?([^)\s>]+)>?(?:\s+"[^"]*")?\s*\)/g;

function markdownImages(markdown: string) {
  return [...markdown.matchAll(MARKDOWN_IMAGE)].map((m) => m[1]);
}

function documentImages(node: JSONContent | undefined, found: string[] = []) {
  if (!node) return found;
  if (node.type === "image" && typeof node.attrs?.src === "string")
    found.push(node.attrs.src);
  node.content?.forEach((child) => documentImages(child, found));
  return found;
}

type PostMedia = {
  id: string;
  title: string;
  banner_url: string;
  published_at: string | null;
  sections: { image_url?: string; content?: JSONContent }[] | null;
};

/**
 * Todas las imágenes publicadas: portadas e imágenes de las notas de cada versión,
 * y banners e imágenes de las publicaciones. La más reciente primero.
 */
export function useWorldMedia() {
  const [items, setItems] = useState<MediaItem[]>([]);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    (async () => {
      const found: MediaItem[] = [];
      const [releases, posts] = await Promise.all([
        backend.database
          .from("ie_releases")
          .select("id,title,version,cover_url,content,published_at")
          .eq("status", "published")
          .order("published_at", { ascending: false }),
        backend.database
          .from("ie_posts")
          .select("id,title,banner_url,published_at,sections")
          .eq("status", "published")
          .order("published_at", { ascending: false })
          .limit(40),
      ]);
      for (const r of (releases.data || []) as Release[]) {
        const meta = `${r.version} · ${shortDate(r.published_at)}`;
        for (const src of [r.cover_url, ...markdownImages(r.content || "")])
          if (src)
            found.push({
              src,
              title: r.title,
              meta,
              href: "/versiones/" + r.id,
              date: r.published_at || "",
            });
      }
      for (const p of (posts.data || []) as PostMedia[]) {
        const meta = `Publicación · ${shortDate(p.published_at)}`;
        const sources = [p.banner_url];
        for (const s of p.sections || [])
          sources.push(s.image_url || "", ...documentImages(s.content));
        for (const src of sources)
          if (src)
            found.push({
              src,
              title: p.title,
              meta,
              href: "/publicaciones/" + p.id,
              date: p.published_at || "",
            });
      }
      const seen = new Set<string>();
      setItems(
        found
          .filter((m) => !seen.has(m.src) && seen.add(m.src))
          .sort((a, b) => b.date.localeCompare(a.date)),
      );
      setLoading(false);
    })().catch(() => setLoading(false));
  }, []);
  return { items, loading };
}

/** Tarjeta compacta con portada, etiqueta, título y fecha. */
export function MiniCard({
  to,
  image,
  imageFocus = 50,
  tag,
  tagClass = "",
  category,
  title,
  text,
  meta,
}: {
  to: string;
  image: string;
  imageFocus?: number;
  tag: string;
  tagClass?: string;
  category?: string;
  title: string;
  text?: string;
  meta: string;
}) {
  return (
    <Link to={to} className="mini-card" data-reveal="card">
      <div className="mini-card-cover">
        {image && (
          <img
            src={image}
            alt=""
            loading="lazy"
            style={{ objectPosition: `center ${imageFocus}%` }}
          />
        )}
        <span className={"tag " + tagClass} data-cat={category}>
          {tag}
        </span>
      </div>
      <div className="mini-card-body">
        <h3>{title}</h3>
        {text && <p>{text}</p>}
        <small>{meta}</small>
      </div>
    </Link>
  );
}

export function LatestReleaseCards({ count = 3 }: { count?: number }) {
  const [items, setItems] = useState<Release[]>([]);
  useEffect(() => {
    backend.database
      .from("ie_releases")
      .select("id,title,version,summary,cover_url,published_at")
      .eq("status", "published")
      .order("published_at", { ascending: false })
      .limit(count)
      .then(
        (r) => {
          try {
            setItems((check(r) as Release[]) || []);
          } catch {
            setItems([]);
          }
        },
        () => setItems([]),
      );
  }, [count]);
  if (!items.length) return null;
  return (
    <div className="mini-cards" data-motion-group>
      {items.map((r, i) => (
        <MiniCard
          key={r.id}
          to={"/versiones/" + r.id}
          image={r.cover_url || "/images/river.webp"}
          tag={(i === 0 ? "NUEVA · " : "") + r.version}
          tagClass={i === 0 ? "tag-latest" : ""}
          title={r.title}
          text={r.summary}
          meta={shortDate(r.published_at)}
        />
      ))}
    </div>
  );
}

type PostCard = {
  id: string;
  title: string;
  description: string;
  banner_url: string;
  banner_focus: number;
  category: string;
  published_at: string | null;
  author_name: string;
};

export function LatestPostCards({ count = 3 }: { count?: number }) {
  const [items, setItems] = useState<PostCard[] | null>(null);
  useEffect(() => {
    backend.database
      .from("ie_posts")
      .select(
        "id,title,description,banner_url,banner_focus,category,published_at,author_name",
      )
      .eq("status", "published")
      .order("published_at", { ascending: false })
      .limit(count)
      .then(
        (r) => {
          try {
            setItems((check(r) as PostCard[]) || []);
          } catch {
            setItems([]);
          }
        },
        () => setItems([]),
      );
  }, [count]);
  if (!items?.length) return null;
  return (
    <div className="mini-cards" data-motion-group>
      {items.map((p) => (
        <MiniCard
          key={p.id}
          to={"/publicaciones/" + p.id}
          image={p.banner_url}
          imageFocus={p.banner_focus}
          tag={p.category}
          category={p.category}
          title={p.title}
          text={p.description}
          meta={`${shortDate(p.published_at)} · ${p.author_name}`}
        />
      ))}
    </div>
  );
}
