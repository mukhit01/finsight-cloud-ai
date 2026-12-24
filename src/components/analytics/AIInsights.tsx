import { LoaderCircle, Sparkles } from "lucide-react";
import { useState } from "react";
import { useAction } from "../../hooks/useAction";
import { useFinance } from "../../hooks/useFinance";
import { useLocale } from "../../i18n/useLocale";
import {
  insightsEnabled,
  requestInsights,
} from "../../services/insightsService";
import type { Analysis } from "../../types/analysis";
import type { MonthKey, Transaction } from "../../types/finance";
import { inMonth } from "../../utils/finance";
import Badge from "../ui/Badge";
import Button from "../ui/Button";
import ErrorText from "../ui/ErrorText";
import Panel from "../ui/Panel";

const Result = ({ analysis }: { analysis: Analysis }) => {
  const { t } = useLocale();
  return (
    <div className="grid gap-6">
      <section>
        <h3 className="mb-1 font-semibold">{t("insights.summary")}</h3>
        <p className="max-w-prose">{analysis.summary}</p>
      </section>
      <div className="grid gap-6 lg:grid-cols-2">
        <section>
          <h3 className="mb-3 font-semibold">{t("insights.observations")}</h3>
          <dl className="grid max-w-prose gap-3">
            {analysis.observations.map(({ topic, text }) => (
              <div key={topic}>
                <dt className="text-ink-2 text-sm">
                  {t(`insights.topics.${topic}`)}
                </dt>
                <dd>{text}</dd>
              </div>
            ))}
          </dl>
        </section>
        <section>
          <h3 className="mb-3 font-semibold">
            {t("insights.recommendations")}
          </h3>
          <ol className="marker:text-ink-2 grid max-w-prose list-decimal gap-3 pl-5">
            {analysis.recommendations.map((text) => (
              <li key={text}>{text}</li>
            ))}
          </ol>
        </section>
      </div>
      <p className="text-ink-2 text-sm">{t("insights.disclaimer")}</p>
    </div>
  );
};

/** An AI commentary on one month, written only when the person asks for it. */
const AIInsights = ({ month }: { month: MonthKey }) => {
  const { t, language } = useLocale();
  const { transactions, budgets } = useFinance();
  const { pending, error, run } = useAction();
  const [result, setResult] = useState<{
    analysis: Analysis;
    basedOn: Transaction[];
  } | null>(null);

  // An answer in another language, or about records that have changed since, no
  // longer fits the page.
  const current =
    result?.analysis.language === language && result.basedOn === transactions
      ? result.analysis
      : null;
  const isEmpty = inMonth(transactions, month).length === 0;

  const analyze = () =>
    run(async () => {
      const analysis = await requestInsights({
        month,
        language,
        budgets: budgets.filter((b) => b.month === month),
      });
      setResult({ analysis, basedOn: transactions });
    });

  return (
    <Panel
      title={t("insights.title")}
      action={!insightsEnabled && <Badge>{t("insights.notConnected")}</Badge>}
    >
      <p className="text-ink-2 mb-5 max-w-prose">
        {isEmpty ? t("insights.empty") : t("insights.text")}
      </p>
      <div aria-live="polite" className="mb-5 empty:hidden">
        {pending ? (
          <p className="text-ink-2 flex items-center gap-2">
            <LoaderCircle size={18} className="motion-safe:animate-spin" />
            {t("insights.waiting")}
          </p>
        ) : error ? (
          <ErrorText>{error}</ErrorText>
        ) : (
          current && <Result analysis={current} />
        )}
      </div>
      <Button
        variant={current && !error ? "secondary" : "primary"}
        disabled={!insightsEnabled || pending || isEmpty}
        onClick={() => void analyze()}
        className="max-sm:w-full"
      >
        <Sparkles size={18} />
        {pending
          ? t("insights.analyzing")
          : error
            ? t("errors.retry")
            : current
              ? t("insights.again")
              : t("insights.analyze")}
      </Button>
    </Panel>
  );
};

export default AIInsights;
