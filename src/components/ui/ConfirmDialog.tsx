import { useLocale } from "../../i18n/useLocale";
import { useAction } from "../../hooks/useAction";
import Button from "./Button";
import ErrorText from "./ErrorText";
import Modal from "./Modal";

/** Asks before something is deleted, and stays open if deleting fails. */
const ConfirmDialog = ({
  title,
  description,
  confirmLabel,
  onConfirm,
  onClose,
}: {
  title: string;
  description: string;
  confirmLabel: string;
  onConfirm: () => Promise<void>;
  onClose: () => void;
}) => {
  const { t } = useLocale();
  const { pending, error, run } = useAction();
  return (
    <Modal title={title} description={description} onClose={onClose}>
      <ErrorText>{error}</ErrorText>
      <div className="mt-4 flex justify-end gap-2 max-sm:*:grow">
        <Button variant="secondary" onClick={onClose}>
          {t("common.cancel")}
        </Button>
        <Button
          variant="danger"
          disabled={pending}
          onClick={() => run(onConfirm, onClose)}
        >
          {confirmLabel}
        </Button>
      </div>
    </Modal>
  );
};

export default ConfirmDialog;
