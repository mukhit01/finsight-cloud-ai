import type { ReactNode } from "react";

const PageHeader = ({
  title,
  description,
  children,
}: {
  title: string;
  description: string;
  children?: ReactNode;
}) => (
  <header className="mb-6 flex flex-wrap items-end justify-between gap-4">
    <div>
      <h1 className="text-2xl font-semibold tracking-tight sm:text-[1.75rem]">
        {title}
      </h1>
      <p className="text-ink-2">{description}</p>
    </div>
    {children && <div className="flex flex-wrap gap-2">{children}</div>}
  </header>
);

export default PageHeader;
