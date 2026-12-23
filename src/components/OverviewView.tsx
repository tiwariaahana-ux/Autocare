import { ArrowRight, CalendarPlus, Plus, Wrench } from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  computeAnalytics,
  computeDueForServiceList,
  formatCurrency,
  formatDate,
} from '../lib/analytics.ts';
import type {
  BillingRecord,
  NavSection,
  ServiceRecord,
  Vehicle,
} from '../types.ts';
import { DueStatusText, ServiceStatusText } from './ui.tsx';

interface OverviewViewProps {
  vehicles: Vehicle[];
  services: ServiceRecord[];
  billing: BillingRecord[];
  onNavigate: (section: NavSection) => void;
  onOpenRegisterVehicle: () => void;
  onOpenNewService: (vehicleId?: string, scheduleMode?: boolean) => void;
}

const SERVICE_BAY_IMAGE = '/src/assets/images/autocare_service_bay_1798012867894.jpg';

export function OverviewView({
  vehicles,
  services,
  billing,
  onNavigate,
  onOpenRegisterVehicle,
  onOpenNewService,
}: OverviewViewProps) {
  const analytics = computeAnalytics(vehicles, services, billing);
  const dueList = computeDueForServiceList(vehicles, services);
  const urgentDue = dueList.filter(
    (d) => d.dueCategory === 'Overdue' || d.dueCategory === 'Due Soon' || d.dueCategory === 'Never Serviced'
  );
  const vehicleById = new Map(vehicles.map((v) => [v.vehicleId, v]));
  const recentServices = [...services]
    .sort((a, b) => b.date.localeCompare(a.date))
    .slice(0, 6);

  return (
    <div className="space-y-6">
      {/* Compact Workshop Hero Strip */}
      <section className="relative overflow-hidden rounded-lg border border-slate-200 bg-slate-900">
        <img
          src={SERVICE_BAY_IMAGE}
          alt="AutoCare modern automotive service bay with vehicle on hydraulic lift"
          referrerPolicy="no-referrer"
          className="h-44 w-full object-cover object-center opacity-70 sm:h-48"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-slate-950/90 via-slate-900/65 to-slate-900/20" />
        <div className="absolute inset-0 flex flex-col justify-between p-6 sm:flex-row sm:items-end">
          <div className="max-w-xl">
            <p className="text-xs font-medium text-blue-200">
              Workshop Operations Summary
            </p>
            <h2 className="mt-1 text-2xl font-semibold tracking-tight text-white text-balance">
              Keep every vehicle serviced, billed, and on schedule.
            </h2>
            <p className="mt-1.5 text-sm text-slate-200/90">
              {vehicles.length} registered vehicles · {analytics.inProgressServices} in bay ·{' '}
              {analytics.scheduledServices} upcoming appointments
            </p>
          </div>
          <div className="mt-4 flex flex-wrap items-center gap-2.5 sm:mt-0">
            <button
              type="button"
              onClick={() => onOpenNewService(undefined, true)}
              className="inline-flex items-center gap-1.5 rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 transition-colors whitespace-nowrap shrink-0"
            >
              <CalendarPlus className="h-4 w-4" />
              Schedule Service
            </button>
            <button
              type="button"
              onClick={onOpenRegisterVehicle}
              className="inline-flex items-center gap-1.5 rounded-md border border-white/25 bg-white/10 px-4 py-2 text-sm font-medium text-white backdrop-blur-xs hover:bg-white/20 transition-colors whitespace-nowrap shrink-0"
            >
              <Plus className="h-4 w-4" />
              Register Vehicle
            </button>
          </div>
        </div>
      </section>

      {/* Primary KPI Strip (flat single-elevation row with hairline dividers) */}
      <section className="grid grid-cols-1 divide-y divide-slate-200 rounded-lg border border-slate-200 bg-white sm:grid-cols-2 sm:divide-y-0 lg:grid-cols-4 lg:divide-x">
        <div className="p-5">
          <p className="text-xs font-medium text-slate-500">Registered Vehicles</p>
          <p className="mt-1.5 font-mono text-2xl font-semibold text-slate-900 tabular-nums">
            {vehicles.length}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            {analytics.brandStats.length} active brands
          </p>
        </div>

        <div className="p-5 sm:border-l sm:border-slate-200 lg:border-l-0">
          <p className="text-xs font-medium text-slate-500">Service Revenue</p>
          <p className="mt-1.5 font-mono text-2xl font-semibold text-slate-900 tabular-nums">
            {formatCurrency(analytics.totalRevenue)}
          </p>
          <p className="mt-1 text-xs text-slate-500 tabular-nums">
            {formatCurrency(analytics.pendingRevenue)} pending invoices
          </p>
        </div>

        <div className="p-5 sm:border-t sm:border-slate-200 lg:border-t-0">
          <p className="text-xs font-medium text-slate-500">Average Service Cost</p>
          <p className="mt-1.5 font-mono text-2xl font-semibold text-slate-900 tabular-nums">
            {formatCurrency(analytics.averageServiceCost)}
          </p>
          <p className="mt-1 text-xs text-slate-500 tabular-nums">
            Across {analytics.totalServices} active records
          </p>
        </div>

        <div className="p-5 sm:border-l sm:border-t sm:border-slate-200 lg:border-l-0 lg:border-t-0">
          <p className="text-xs font-medium text-slate-500">Due for Next Service</p>
          <p className="mt-1.5 font-mono text-2xl font-semibold text-slate-900 tabular-nums">
            {urgentDue.length}
          </p>
          <p className="mt-1 text-xs text-slate-500 tabular-nums">
            {dueList.filter((d) => d.dueCategory === 'Overdue').length} overdue ·{' '}
            {dueList.filter((d) => d.dueCategory === 'Due Soon').length} due in 30d
          </p>
        </div>
      </section>

      {/* Main 2-column section: Revenue Chart + Due Vehicles */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-stretch">
        <section className="flex flex-col rounded-lg border border-slate-200 bg-white p-5 lg:col-span-7">
          <div className="flex items-center justify-between gap-4">
            <div>
              <h3 className="text-base font-semibold text-slate-900">
                Monthly Completed Revenue
              </h3>
              <p className="mt-0.5 text-xs text-slate-500">
                Billed labor and maintenance value by month
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('analytics')}
              className="inline-flex items-center gap-1 text-xs font-medium text-blue-700 hover:text-blue-800 whitespace-nowrap shrink-0"
            >
              Full Analytics
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
          <div className="mt-5 h-64 w-full min-w-0">
            {analytics.monthlySeries.length === 0 ? (
              <div className="flex h-full items-center justify-center text-sm text-slate-500">
                No completed service records yet.
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={analytics.monthlySeries}
                  margin={{ top: 8, right: 8, left: 0, bottom: 0 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                  <XAxis
                    dataKey="label"
                    tick={{ fill: '#64748B', fontSize: 12 }}
                    axisLine={{ stroke: '#E2E8F0' }}
                    tickLine={false}
                  />
                  <YAxis
                    tick={{ fill: '#64748B', fontSize: 11 }}
                    axisLine={false}
                    tickLine={false}
                    tickFormatter={(v: number) => `₹${Math.round(v / 1000)}k`}
                    width={52}
                  />
                  <Tooltip
                    formatter={(value: unknown) => [
                      formatCurrency(Number(value) || 0),
                      'Revenue',
                    ]}
                    contentStyle={{
                      borderRadius: '6px',
                      border: '1px solid #E2E8F0',
                      boxShadow: '0 4px 12px rgba(15, 23, 42, 0.08)',
                      fontSize: '12px',
                    }}
                  />
                  <Bar
                    dataKey="revenue"
                    fill="#1D4ED8"
                    radius={[4, 4, 0, 0]}
                    maxBarSize={44}
                  />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </section>

        <section className="flex flex-col rounded-lg border border-slate-200 bg-white lg:col-span-5">
          <div className="flex items-center justify-between gap-4 border-b border-slate-200 px-5 py-4">
            <div>
              <h3 className="text-base font-semibold text-slate-900">
                Maintenance Due Soon
              </h3>
              <p className="mt-0.5 text-xs text-slate-500">
                Vehicles overdue or due within 30 days
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('services')}
              className="text-xs font-medium text-blue-700 hover:text-blue-800 whitespace-nowrap shrink-0"
            >
              View All
            </button>
          </div>
          <div className="flex-1 divide-y divide-slate-100">
            {urgentDue.length === 0 ? (
              <div className="flex h-full min-h-[180px] flex-col items-center justify-center p-6 text-center">
                <Wrench className="h-6 w-6 text-slate-300" />
                <p className="mt-2 text-sm font-medium text-slate-700">
                  All vehicles are up to date
                </p>
                <p className="mt-0.5 text-xs text-slate-500">
                  No overdue or upcoming 30-day service reminders.
                </p>
              </div>
            ) : (
              urgentDue.slice(0, 5).map((item) => (
                <div
                  key={item.vehicle.vehicleId}
                  className="flex items-center justify-between gap-3 px-5 py-3.5 hover:bg-slate-50 transition-colors"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 text-sm font-medium text-slate-900">
                      <span className="truncate">
                        {item.vehicle.brand} {item.vehicle.model}
                      </span>
                      <span className="font-mono text-xs text-slate-500 shrink-0">
                        {item.vehicle.registrationNumber}
                      </span>
                    </div>
                    <div className="mt-0.5 flex items-center gap-2 text-xs text-slate-500">
                      <span className="truncate">{item.vehicle.ownerName}</span>
                      <span aria-hidden="true">·</span>
                      <DueStatusText
                        category={item.dueCategory}
                        daysUntilDue={item.daysUntilDue}
                      />
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => onOpenNewService(item.vehicle.vehicleId, true)}
                    className="rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:border-blue-300 hover:text-blue-700 transition-colors whitespace-nowrap shrink-0"
                  >
                    Schedule
                  </button>
                </div>
              ))
            )}
          </div>
        </section>
      </div>

      {/* Recent Service History */}
      <section className="rounded-lg border border-slate-200 bg-white">
        <div className="flex items-center justify-between gap-4 border-b border-slate-200 px-5 py-4">
          <div>
            <h3 className="text-base font-semibold text-slate-900">
              Recent Service Activity
            </h3>
            <p className="mt-0.5 text-xs text-slate-500">
              Latest bookings and completed maintenance records
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('services')}
            className="inline-flex items-center gap-1 text-xs font-medium text-blue-700 hover:text-blue-800 whitespace-nowrap shrink-0"
          >
            Open Service Log
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-medium text-slate-500">
                <th className="py-2.5 pl-5 pr-3">Service ID</th>
                <th className="px-3 py-2.5">Vehicle</th>
                <th className="px-3 py-2.5">Owner</th>
                <th className="px-3 py-2.5">Service Type</th>
                <th className="px-3 py-2.5">Date</th>
                <th className="px-3 py-2.5">Status</th>
                <th className="py-2.5 pl-3 pr-5 text-right">Cost</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {recentServices.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-10 text-center text-slate-500">
                    No service records logged yet.
                  </td>
                </tr>
              ) : (
                recentServices.map((srv) => {
                  const vehicle = vehicleById.get(srv.vehicleId);
                  return (
                    <tr
                      key={srv.serviceId}
                      className="h-10 hover:bg-slate-50/80 transition-colors"
                    >
                      <td className="py-2.5 pl-5 pr-3 font-mono text-xs text-slate-700 whitespace-nowrap">
                        {srv.serviceId}
                      </td>
                      <td className="px-3 py-2.5 whitespace-nowrap">
                        <span className="font-medium text-slate-900">
                          {vehicle ? `${vehicle.brand} ${vehicle.model}` : srv.vehicleId}
                        </span>
                        {vehicle && (
                          <span className="ml-2 font-mono text-xs text-slate-500">
                            {vehicle.registrationNumber}
                          </span>
                        )}
                      </td>
                      <td className="px-3 py-2.5 text-slate-600 whitespace-nowrap">
                        {vehicle?.ownerName ?? '—'}
                      </td>
                      <td className="px-3 py-2.5 text-slate-700 whitespace-nowrap">
                        {srv.serviceType}
                      </td>
                      <td className="px-3 py-2.5 font-mono text-xs text-slate-600 whitespace-nowrap tabular-nums">
                        {formatDate(srv.date)}
                      </td>
                      <td className="px-3 py-2.5">
                        <ServiceStatusText status={srv.status} />
                      </td>
                      <td className="py-2.5 pl-3 pr-5 text-right font-mono text-xs font-medium text-slate-900 whitespace-nowrap tabular-nums">
                        {formatCurrency(srv.cost)}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
