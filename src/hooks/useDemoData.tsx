import { useLocale } from "../i18n/useLocale";
import Modal from "../components/ui/Modal";
import ErrorText from "../components/ui/ErrorText";
import { useAction } from "./useAction";
import { useFinance } from "./useFinance";
import { useState } from "react";

/** Loads the sample records, with a dialog to render if that fails. */
export const useDemoData = () => {
  const { t } = useLocale();
  const { loadDemoData } = useFinance();
  const { pending, error, run } = useAction();
  const [dismissed, setDismissed] = useState(false);

  const load = () => {
    setDismissed(false);
    void run(loadDemoData);
  };

  const dialog = error && !dismissed && (
    <Modal title={t("demoData.loadFailed")} onClose={() => setDismissed(true)}>
      <ErrorText>{error}</ErrorText>
    </Modal>
  );

  return { load, pending, dialog };
};
