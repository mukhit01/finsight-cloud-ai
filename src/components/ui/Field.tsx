import { useId, type ReactNode } from "react";

interface ControlProps {
  id: string;
  className: string;
  "aria-invalid": boolean;
  "aria-describedby"?: string;
}

/** Ties a label and its error message to whichever control it wraps. */
const Field = ({
  label,
  error,
  hint,
  children,
}: {
  label: string;
  error?: string;
  hint?: string;
  children: (props: ControlProps) => ReactNode;
}) => {
  const id = useId();
  const note = error ?? hint;
  return (
    <div className="min-w-0">
      <label htmlFor={id} className="mb-1 block text-sm font-medium">
        {label}
      </label>
      {children({
        id,
        className: "field",
        "aria-invalid": Boolean(error),
        "aria-describedby": note ? `${id}-note` : undefined,
      })}
      {note && (
        <p
          id={`${id}-note`}
          className={`mt-1 text-sm ${error ? "text-negative" : "text-ink-2"}`}
        >
          {note}
        </p>
      )}
    </div>
  );
};

export default Field;
