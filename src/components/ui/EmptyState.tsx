import type { ReactNode } from "react";

const EmptyState = ({
  title,
  children,
  action,
}: {
  title: string;
  children: ReactNode;
  action?: ReactNode;
}) => (
  <div className="flex flex-col items-center px-4 py-10 text-center">
    <p className="font-semibold">{title}</p>
    <p className="text-ink-2 max-w-md">{children}</p>
    {action && (
      <div className="mt-4 flex flex-wrap justify-center gap-2">{action}</div>
    )}
  </div>
);

export default EmptyState;
