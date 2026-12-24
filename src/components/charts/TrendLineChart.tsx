import { useLocale } from "../../i18n/useLocale";
import {
  CartesianGrid,
  Line,
  LineChart,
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

const TrendLineChart = ({ data }: { data: FlowPoint[] }) => {
  const { t, format } = useLocale();
  return (
    <>
      <Legend keys={["income", "expenses"]} />
      <div className="h-70">
        <ResponsiveContainer initialDimension={INITIAL_SIZE}>
          <LineChart data={data} margin={{ top: 8, right: 16 }}>
            <CartesianGrid vertical={false} stroke="var(--line)" />
            <XAxis {...X_AXIS} />
            <YAxis {...Y_AXIS} tickFormatter={format.compact} />
            <Tooltip
              content={<ChartTooltip />}
              cursor={{ stroke: "var(--field-line)" }}
            />
            {(["income", "expenses"] as const).map((key) => (
              <Line
                key={key}
                dataKey={key}
                name={t(`series.${key}`)}
                stroke={SERIES[key].color}
                strokeWidth={2}
                dot={{
                  r: 4,
                  fill: SERIES[key].color,
                  stroke: "var(--panel)",
                  strokeWidth: 2,
                }}
                activeDot={{ r: 5 }}
                isAnimationActive={false}
              />
            ))}
          </LineChart>
        </ResponsiveContainer>
      </div>
    </>
  );
};

export default TrendLineChart;
