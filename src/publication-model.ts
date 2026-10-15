import type { JSONContent } from "@tiptap/core";
export const categories = [
  "Noticias",
  "Novedades",
  "Curiosidades",
  "Guías",
  "Comunidad",
  "Otros",
] as const;
export type SectionLayout =
  | "text"
  | "image-left"
  | "image-right"
  | "image-top"
  | "image-bottom"
  | "image-only";
export type PublicationSection = {
  id: string;
  layout: SectionLayout;
  content: JSONContent;
  image_url: string;
  image_alt: string;
  caption: string;
  image_width: number;
  image_fit: "cover" | "contain";
  image_aspect: string;
  image_focus: number;
  vertical_align: "start" | "center" | "end";
  surface: "plain" | "panel" | "accent";
};
export type Publication = {
  id: string;
  title: string;
  subtitle: string;
  description: string;
  banner_url: string;
  banner_focus: number;
  author_id: string | null;
  author_name: string;
  category: string;
  status: "draft" | "published";
  sections: PublicationSection[];
  revision: number;
  created_at: string;
  updated_at: string;
  published_at: string | null;
};
export const emptyDocument = (): JSONContent => ({
  type: "doc",
  content: [{ type: "paragraph" }],
});
export function newSection(layout: SectionLayout = "text"): PublicationSection {
  return {
    id: crypto.randomUUID(),
    layout,
    content: emptyDocument(),
    image_url: "",
    image_alt: "",
    caption: "",
    image_width: 40,
    image_fit: "cover",
    image_aspect: ["image-top", "image-bottom", "image-only"].includes(layout)
      ? "16 / 9"
      : "4 / 3",
    image_focus: 50,
    vertical_align: "center",
    surface: "plain",
  };
}
export function normalizeSections(value: unknown): PublicationSection[] {
  if (!Array.isArray(value)) return [];
  return value
    .filter((s) => s && typeof s === "object")
    .map((s) => ({
      ...newSection(),
      ...s,
      id: typeof s.id === "string" ? s.id : crypto.randomUUID(),
      content: s.content?.type === "doc" ? s.content : emptyDocument(),
    }));
}
