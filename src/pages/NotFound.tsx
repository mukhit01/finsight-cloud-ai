import { useLocale } from "../i18n/useLocale";
import { Link } from "react-router-dom";
import EmptyState from "../components/ui/EmptyState";
import Panel from "../components/ui/Panel";

const NotFound = () => {
  const { t } = useLocale();
  return (
    <Panel>
      <EmptyState
        title={t("notFound.title")}
        action={
          <Link to="/" className="text-brand font-medium underline">
            {t("notFound.home")}
          </Link>
        }
      >
        {t("notFound.text")}
      </EmptyState>
    </Panel>
  );
};

export default NotFound;
