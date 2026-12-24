const ErrorText = ({ children }: { children: string | null }) =>
  children && (
    <p
      role="alert"
      className="bg-negative-soft text-negative rounded-lg px-3 py-2 text-sm"
    >
      {children}
    </p>
  );

export default ErrorText;
