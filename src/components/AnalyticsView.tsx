import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  computeAnalytics,
  formatCurrency,
  formatDate,
} from '../lib/analytics.ts';
import type { BillingRecord, ServiceRecord, Vehicle } from '../types.ts';

interface AnalyticsViewProps {
  vehicles: Vehicle[];
  services: ServiceRecord[];
  billing: BillingRecord[];
}

const CHART_COLORS = ['#1D4ED8', '#3B82F6', '#60A5FA', '#94A3B8', '#CBD5E1'];

export function AnalyticsView({
  vehicles,
  services,
  billing,
}: AnalyticsViewProps) {
  const analytics = computeAnalytics(vehicles, services, billing);

  const maxModelVisits = Math.max(
    1,
    ...analytics.top3Models.map((m) => m.serviceCount)
  );

  return (
    <div className="space-y-6">
      {/* Headline Analytics KPI Row (C.2, C.3, C.4) */}
      <section className="grid grid-cols-1 divide-y divide-slate-200 rounded-lg border border-slate-200 bg-white sm:grid-cols-2 sm:divide-y-0 lg:grid-cols-4 lg:divide-x">
        <div className="p-5">
          <p className="text-xs font-medium text-slate-500">Total Service Revenue</p>
          <p className="mt-1.5 font-mono text-2xl font-semibold text-slate-900 tabular-nums">
            {formatCurrency(analytics.totalRevenue)}
          </p>
          <p className="mt-1 text-xs text-slate-500 tabular-nums">
            +{formatCurrency(analytics.scheduledPipeline)} scheduled / in progress
          </p>
        </div>

        <div className="p-5 sm:border-l sm:border-slate-200 lg:border-l-0">
          <p className="text-xs font-medium text-slate-500">Average Service Cost</p>
          <p className="mt-1.5 font-mono text-2xl font-semibold text-slate-900 tabular-nums">
            {formatCurrency(analytics.averageServiceCost)}
          </p>
          <p className="mt-1 text-xs text-slate-500 tabular-nums">
            Median {formatCurrency(analytics.medianServiceCost)} · Max{' '}
            {formatCurrency(analytics.maxServiceCost)}
          </p>
        </div>

        <div className="p-5 sm:border-t sm:border-slate-200 lg:border-t-0">
          <p className="text-xs font-medium text-slate-500">Most Popular Service</p>
          <p className="mt-1.5 text-lg font-semibold text-slate-900 leading-snug truncate">
            {analytics.mostPopularServiceType?.serviceType ?? '—'}
          </p>
          <p className="mt-1 text-xs text-slate-500 tabular-nums">
            {analytics.mostPopularServiceType
              ? `${analytics.mostPopularServiceType.count} visits (${analytics.mostPopularServiceType.sharePercent}% share)`
              : 'No data yet'}
          </p>
        </div>

        <div className="p-5 sm:border-l sm:border-t sm:border-slate-200 lg:border-l-0 lg:border-t-0">
          <p className="text-xs font-medium text-slate-500">Completed Services</p>
          <p className="mt-1.5 font-mono text-2xl font-semibold text-slate-900 tabular-nums">
            {analytics.completedServices}
          </p>
          <p className="mt-1 text-xs text-slate-500 tabular-nums">
            {analytics.totalServices} total non-cancelled records
          </p>
        </div>
      </section>

      {/* Row 1: Top 3 Models (C.1) + Revenue Trend */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-stretch">
        <section className="flex flex-col rounded-lg border border-slate-200 bg-white p-5 lg:col-span-5">
          <h3 className="text-base font-semibold text-slate-900">
            Top 3 Frequently Serviced Models
          </h3>
          <p className="mt-0.5 text-xs text-slate-500">
            Ranked by total active and completed workshop visits
          </p>

          <div className="mt-5 flex-1 space-y-5">
            {analytics.top3Models.length === 0 ? (
              <p className="py-10 text-center text-sm text-slate-500">
                No serviced vehicle models recorded yet.
              </p>
            ) : (
              analytics.top3Models.map((model, idx) => {
                const widthPct = Math.round((model.serviceCount / maxModelVisits) * 100);
                return (
                  <div key={model.modelKey} className="space-y-2">
                    <div className="flex items-baseline justify-between gap-3">
                      <div className="min-w-0">
                        <span className="font-mono text-xs font-semibold text-blue-700 mr-2">
                          0{idx + 1}.
                        </span>
                        <span className="font-semibold text-slate-900">
                          {model.brand} {model.model}
                        </span>
                        <span className="ml-2 text-xs text-slate-500">
                          {model.vehicleCount}{' '}
                          {model.vehicleCount === 1 ? 'unit' : 'units'}
                        </span>
                      </div>
                      <div className="shrink-0 text-right tabular-nums">
                        <span className="font-mono text-sm font-semibold text-slate-900">
                          {model.serviceCount}
                        </span>
                        <span className="ml-1 text-xs text-slate-500">visits</span>
                      </div>
                    </div>
                    <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
                      <div
                        className="h-full rounded-full transition-all duration-300"
                        style={{
                          width: `${widthPct}%`,
                          backgroundColor: CHART_COLORS[idx] ?? '#1D4ED8',
                        }}
                      />
                    </div>
                    <p className="text-xs text-slate-500 tabular-nums">
                      Service value: {formatCurrency(model.revenue)}
                    </p>
                  </div>
                );
              })
            )}
          </div>
        </section>

        <section className="flex flex-col rounded-lg border border-slate-200 bg-white p-5 lg:col-span-7">
          <h3 className="text-base font-semibold text-slate-900">
            Service Type Popularity
          </h3>
          <p className="mt-0.5 text-xs text-slate-500">
            Number of jobs performed per maintenance category
          </p>
          <div className="mt-4 h-64 w-full min-w-0">
            {analytics.popularServiceTypes.length === 0 ? (
              <div className="flex h-full items-center justify-center text-sm text-slate-500">
                No service data available.
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={analytics.popularServiceTypes.slice(0, 7)}
                  layout="vertical"
                  margin={{ top: 4, right: 20, left: 10, bottom: 4 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" horizontal={false} />
                  <XAxis
                    type="number"
                    allowDecimals={false}
                    tick={{ fill: '#64748B', fontSize: 11 }}
                    axisLine={{ stroke: '#E2E8F0' }}
                    tickLine={false}
                  />
                  <YAxis
                    type="category"
                    dataKey="serviceType"
                    width={142}
                    tick={{ fill: '#334155', fontSize: 12 }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip
                    formatter={(value: unknown, _name: unknown, props: { payload?: { revenue?: number; sharePercent?: number } }) => [
                      `${value} jobs (${props.payload?.sharePercent ?? 0}% · ${formatCurrency(
                        props.payload?.revenue ?? 0
                      )})`,
                      'Count',
                    ]}
                    contentStyle={{
                      borderRadius: '6px',
                      border: '1px solid #E2E8F0',
                      boxShadow: '0 4px 12px rgba(15, 23, 42, 0.08)',
                      fontSize: '12px',
                    }}
                  />
                  <Bar dataKey="count" radius={[0, 4, 4, 0]} maxBarSize={24}>
                    {analytics.popularServiceTypes.slice(0, 7).map((entry, idx) => (
                      <Cell
                        key={entry.serviceType}
                        fill={idx === 0 ? '#1D4ED8' : '#64748B'}
                      />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </section>
      </div>

      {/* Row 2: Brand-wise Statistics (C.5) + Revenue Chart */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-stretch">
        <section className="overflow-hidden rounded-lg border border-slate-200 bg-white lg:col-span-7">
          <div className="border-b border-slate-200 px-5 py-4">
            <h3 className="text-base font-semibold text-slate-900">
              Brand-wise Service Statistics
            </h3>
            <p className="mt-0.5 text-xs text-slate-500">
              Fleet size, visit volume, average ticket cost, and revenue share by brand
            </p>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-medium text-slate-500">
                  <th className="py-2.5 pl-5 pr-3">Brand</th>
                  <th className="px-3 py-2.5 text-right">Vehicles</th>
                  <th className="px-3 py-2.5 text-right">Services</th>
                  <th className="px-3 py-2.5 text-right">Avg Cost</th>
                  <th className="px-3 py-2.5 text-right">Revenue</th>
                  <th className="py-2.5 pl-3 pr-5 text-right">Share</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {analytics.brandStats.map((b) => (
                  <tr key={b.brand} className="h-10 hover:bg-slate-50/80">
                    <td className="py-2.5 pl-5 pr-3 font-medium text-slate-900">
                      {b.brand}
                    </td>
                    <td className="px-3 py-2.5 text-right font-mono text-xs text-slate-700 tabular-nums">
                      {b.vehicleCount}
                    </td>
                    <td className="px-3 py-2.5 text-right font-mono text-xs text-slate-700 tabular-nums">
                      {b.serviceCount}
                    </td>
                    <td className="px-3 py-2.5 text-right font-mono text-xs text-slate-600 tabular-nums">
                      {formatCurrency(b.avgCost)}
                    </td>
                    <td className="px-3 py-2.5 text-right font-mono text-xs font-medium text-slate-900 tabular-nums">
                      {formatCurrency(b.revenue)}
                    </td>
                    <td className="py-2.5 pl-3 pr-5 text-right font-mono text-xs text-slate-600 tabular-nums">
                      {b.revenueShare}%
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        {/* Customers with Highest Service Frequency (C.6) */}
        <section className="overflow-hidden rounded-lg border border-slate-200 bg-white lg:col-span-5">
          <div className="border-b border-slate-200 px-5 py-4">
            <h3 className="text-base font-semibold text-slate-900">
              Highest-Frequency Customers
            </h3>
            <p className="mt-0.5 text-xs text-slate-500">
              Owners ranked by service visits and lifetime spend
            </p>
          </div>
          <div className="divide-y divide-slate-100">
            {analytics.topCustomers.length === 0 ? (
              <p className="py-10 text-center text-sm text-slate-500">
                No customer visit records yet.
              </p>
            ) : (
              analytics.topCustomers.map((customer, idx) => (
                <div
                  key={customer.ownerName}
                  className="flex items-center justify-between gap-4 px-5 py-3 hover:bg-slate-50/70"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-xs text-slate-400">
                        {idx + 1}.
                      </span>
                      <span className="font-medium text-slate-900 truncate">
                        {customer.ownerName}
                      </span>
                    </div>
                    <p className="mt-0.5 pl-5 text-xs text-slate-500">
                      {customer.vehicles.length}{' '}
                      {customer.vehicles.length === 1 ? 'vehicle' : 'vehicles'} · Last:{' '}
                      {formatDate(customer.lastVisit)}
                    </p>
                  </div>
                  <div className="shrink-0 text-right tabular-nums">
                    <div className="font-mono text-xs font-semibold text-slate-900">
                      {customer.totalServices} visits
                    </div>
                    <div className="font-mono text-xs text-slate-500">
                      {formatCurrency(customer.totalSpend)}
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
