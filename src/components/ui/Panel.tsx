import type { ReactNode } from "react";
import { cn } from "../../lib/utils";

interface Props {
  title?: string;
  description?: string;
  action?: ReactNode;
  className?: string;
  children: ReactNode;
}

const Panel = ({ title, description, action, className, children }: Props) => (
  <section
    className={cn("bg-panel min-w-0 rounded-xl border p-4 sm:p-6", className)}
  >
    {title && (
      <header className="mb-5 flex flex-wrap items-start justify-between gap-x-4 gap-y-3">
        <div>
          <h2 className="text-lg font-semibold">{title}</h2>
          {description && <p className="text-ink-2 text-sm">{description}</p>}
        </div>
        {action}
      </header>
    )}
    {children}
  </section>
);

export default Panel;
