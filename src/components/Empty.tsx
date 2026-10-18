import type { ReactNode } from "react";

export function Empty({ emoji, title, children }: { emoji: string; title: string; children?: ReactNode }) {
  return (
    <div className="card flex flex-col items-center gap-2 py-10 text-center">
      <div className="text-5xl" aria-hidden>
        {emoji}
      </div>
      <p className="text-lg font-black">{title}</p>
      {children && <div className="text-muted max-w-sm text-sm">{children}</div>}
    </div>
  );
}
