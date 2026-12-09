import React from "react";
import { LoaderCircle } from "lucide-react";
export function Notice({ error, text }: { error?: string; text?: string }) {
  return error || text ? (
    <div
      role={error ? "alert" : "status"}
      className={`notice ${error ? "error" : "success"}`}
    >
      {error || text}
    </div>
  ) : null;
}

export function Loading() {
  return (
    <div className="loading">
      <LoaderCircle className="spin" /> Cargando…
    </div>
  );
}

export function PageIntro({
  label,
  title,
  children,
}: {
  label: string;
  title: string;
  children?: React.ReactNode;
}) {
  return (
    <div className="page-intro" data-reveal="intro">
      <span className="eyebrow">{label}</span>
      <h1>{title}</h1>
      {children && <p>{children}</p>}
    </div>
  );
}
