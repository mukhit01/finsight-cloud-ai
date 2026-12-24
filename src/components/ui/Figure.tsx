import type { ReactNode } from "react";

const Figure = ({
  label,
  value,
  note,
}: {
  label: string;
  value: string;
  note?: ReactNode;
}) => (
  <div className="min-w-0">
    <dt className="text-ink-2">{label}</dt>
    <dd>
      <span className="money block text-xl font-semibold">{value}</span>
      {note}
    </dd>
  </div>
);

export default Figure;
