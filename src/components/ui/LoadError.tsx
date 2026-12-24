import { useLocale } from "../../i18n/useLocale";
import Button from "./Button";

const LoadError = ({
  message,
  onRetry,
}: {
  message: string;
  onRetry: () => void;
}) => {
  const { t } = useLocale();
  return (
    <main className="mx-auto max-w-lg p-8" role="alert">
      <h1 className="text-xl font-semibold">{t("errors.loadTitle")}</h1>
      <p className="text-ink-2 mt-1 mb-4">{message}</p>
      <Button onClick={onRetry}>{t("errors.retry")}</Button>
    </main>
  );
};

export default LoadError;
