import { useLocale } from "../../i18n/useLocale";
import { SERIES, type SeriesKey } from "./series";

const Legend = ({ keys }: { keys: SeriesKey[] }) => {
  const { t } = useLocale();
  return (
    <ul className="text-ink-2 mb-3 flex flex-wrap gap-x-5 gap-y-1 text-sm">
      {keys.map((key) => (
        <li key={key} className="flex items-center gap-2">
          <span
            className="size-2.5 rounded-xs"
            style={{ background: SERIES[key].color }}
          />
          {t(`series.${key}`)}
        </li>
      ))}
    </ul>
  );
};

export default Legend;
