import { useLocale } from "../../i18n/useLocale";
import Button from "./Button";
import ErrorText from "./ErrorText";

const FormActions = ({
  submitLabel,
  pending,
  error,
  onCancel,
}: {
  submitLabel: string;
  pending: boolean;
  error: string | null;
  onCancel: () => void;
}) => {
  const { t } = useLocale();
  return (
    <div className="mt-1 grid gap-3">
      <ErrorText>{error}</ErrorText>
      <div className="flex justify-end gap-2 max-sm:*:grow">
        <Button variant="secondary" onClick={onCancel}>
          {t("common.cancel")}
        </Button>
        <Button type="submit" disabled={pending}>
          {pending ? t("common.saving") : submitLabel}
        </Button>
      </div>
    </div>
  );
};

export default FormActions;
