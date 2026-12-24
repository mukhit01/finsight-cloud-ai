import { useLocale } from "../../i18n/useLocale";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { FlowPoint } from "../../utils/finance";
import ChartTooltip from "./ChartTooltip";
import Legend from "./Legend";
import { INITIAL_SIZE, X_AXIS, Y_AXIS } from "./axis";
import { SERIES } from "./series";

const FlowBarChart = ({ data }: { data: FlowPoint[] }) => {
  const { t, format } = useLocale();
  return (
    <>
      <Legend keys={["income", "expenses"]} />
      <div className="h-70">
        <ResponsiveContainer initialDimension={INITIAL_SIZE}>
          <BarChart data={data} barGap={2} barCategoryGap="25%">
            <CartesianGrid vertical={false} stroke="var(--line)" />
            <XAxis {...X_AXIS} />
            <YAxis {...Y_AXIS} tickFormatter={format.compact} />
            <Tooltip
              content={<ChartTooltip />}
              cursor={{ fill: "var(--sunk)" }}
            />
            {(["income", "expenses"] as const).map((key) => (
              <Bar
                key={key}
                dataKey={key}
                name={t(`series.${key}`)}
                fill={SERIES[key].color}
                maxBarSize={22}
                radius={[4, 4, 0, 0]}
                isAnimationActive={false}
              />
            ))}
          </BarChart>
        </ResponsiveContainer>
      </div>
    </>
  );
};

export default FlowBarChart;
