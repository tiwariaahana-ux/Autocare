import {
  CalendarPlus,
  Pencil,
  Plus,
  Search,
  Trash2,
  Wrench,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import {
  computeDueForServiceList,
  formatCurrency,
  formatDate,
} from '../lib/analytics.ts';
import {
  SERVICE_STATUSES,
  type BillingRecord,
  type ServiceRecord,
  type ServiceStatus,
  type Vehicle,
} from '../types.ts';
import {
  ConfirmDialog,
  DueStatusText,
  PaymentStatusText,
} from './ui.tsx';

interface ServicesViewProps {
  vehicles: Vehicle[];
  services: ServiceRecord[];
  billing: BillingRecord[];
  onUpdateService: (serviceId: string, payload: Partial<ServiceRecord>) => Promise<void>;
  onDeleteService: (serviceId: string) => Promise<void>;
  onOpenNewService: (vehicleId?: string, scheduleMode?: boolean) => void;
  onEditService: (service: ServiceRecord) => void;
}

export function ServicesView({
  vehicles,
  services,
  billing,
  onUpdateService,
  onDeleteService,
  onOpenNewService,
  onEditService,
}: ServicesViewProps) {
  const [tab, setTab] = useState<'history' | 'appointments' | 'due'>('history');
  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [vehicleFilter, setVehicleFilter] = useState<string>('ALL');
  const [deleteTarget, setDeleteTarget] = useState<ServiceRecord | null>(null);
  const [updatingId, setUpdatingId] = useState<string | null>(null);

  const vehicleById = useMemo(
    () => new Map(vehicles.map((v) => [v.vehicleId, v])),
    [vehicles]
  );
  const invoiceByService = useMemo(
    () => new Map(billing.map((b) => [b.serviceId, b])),
    [billing]
  );
  const dueList = useMemo(
    () => computeDueForServiceList(vehicles, services),
    [vehicles, services]
  );

  const filteredServices = useMemo(() => {
    const q = query.trim().toLowerCase();
    return services
      .filter((s) => {
        if (tab === 'appointments' && s.status !== 'Scheduled' && s.status !== 'In Progress') {
          return false;
        }
        if (tab === 'history' && statusFilter !== 'ALL' && s.status !== statusFilter) {
          return false;
        }
        if (vehicleFilter !== 'ALL' && s.vehicleId !== vehicleFilter) return false;
        if (!q) return true;
        const v = vehicleById.get(s.vehicleId);
        return (
          s.serviceId.toLowerCase().includes(q) ||
          s.serviceType.toLowerCase().includes(q) ||
          s.vehicleId.toLowerCase().includes(q) ||
          (v?.registrationNumber.toLowerCase().includes(q) ?? false) ||
          (v?.model.toLowerCase().includes(q) ?? false) ||
          (v?.brand.toLowerCase().includes(q) ?? false) ||
          (v?.ownerName.toLowerCase().includes(q) ?? false)
        );
      })
      .sort((a, b) =>
        tab === 'appointments'
          ? a.date.localeCompare(b.date)
          : b.date.localeCompare(a.date)
      );
  }, [services, tab, statusFilter, vehicleFilter, query, vehicleById]);

  const filteredDue = useMemo(() => {
    const q = query.trim().toLowerCase();
    return dueList.filter((item) => {
      if (!q) return true;
      return (
        item.vehicle.vehicleId.toLowerCase().includes(q) ||
        item.vehicle.registrationNumber.toLowerCase().includes(q) ||
        item.vehicle.brand.toLowerCase().includes(q) ||
        item.vehicle.model.toLowerCase().includes(q) ||
        item.vehicle.ownerName.toLowerCase().includes(q)
      );
    });
  }, [dueList, query]);

  const appointmentCount = services.filter(
    (s) => s.status === 'Scheduled' || s.status === 'In Progress'
  ).length;
  const dueAttentionCount = dueList.filter(
    (d) => d.dueCategory === 'Overdue' || d.dueCategory === 'Due Soon' || d.dueCategory === 'Never Serviced'
  ).length;

  async function handleStatusChange(serviceId: string, status: ServiceStatus) {
    setUpdatingId(serviceId);
    try {
      await onUpdateService(serviceId, { status });
    } finally {
      setUpdatingId(null);
    }
  }

  async function confirmDelete() {
    if (!deleteTarget) return;
    setUpdatingId(deleteTarget.serviceId);
    try {
      await onDeleteService(deleteTarget.serviceId);
      setDeleteTarget(null);
    } finally {
      setUpdatingId(null);
    }
  }

  const totalFilteredCost = filteredServices
    .filter((s) => s.status !== 'Cancelled')
    .reduce((sum, s) => sum + s.cost, 0);

  return (
    <div className="space-y-5">
      {/* Segmented Navigation + Actions */}
      <div className="flex flex-col gap-3 rounded-lg border border-slate-200 bg-white p-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="inline-flex flex-wrap items-center gap-1 rounded-md bg-slate-100 p-1">
          <button
            type="button"
            onClick={() => setTab('history')}
            className={`rounded px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
              tab === 'history'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Service History ({services.length})
          </button>
          <button
            type="button"
            onClick={() => setTab('appointments')}
            className={`rounded px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
              tab === 'appointments'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Appointments ({appointmentCount})
          </button>
          <button
            type="button"
            onClick={() => setTab('due')}
            className={`rounded px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
              tab === 'due'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Due for Service ({dueAttentionCount})
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => onOpenNewService(undefined, true)}
            className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0"
          >
            <CalendarPlus className="h-4 w-4" />
            Schedule Appointment
          </button>
          <button
            type="button"
            onClick={() => onOpenNewService(undefined, false)}
            className="inline-flex items-center gap-1.5 rounded-md bg-blue-700 px-3.5 py-2 text-sm font-medium text-white hover:bg-blue-800 transition-colors whitespace-nowrap shrink-0"
          >
            <Plus className="h-4 w-4" />
            Add Service Record
          </button>
        </div>
      </div>

      {/* Filters Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-1 flex-wrap items-center gap-2.5">
          <div className="relative flex-1 min-w-[220px] max-w-sm">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={
                tab === 'due'
                  ? 'Search vehicles due for service...'
                  : 'Search service ID, type, reg no., or owner...'
              }
              className="w-full rounded-md border border-slate-300 bg-white py-2 pl-9 pr-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-700/15"
            />
          </div>

          {tab === 'history' && (
            <select
              aria-label="Filter by status"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-700 focus:border-blue-700 focus:outline-none"
            >
              <option value="ALL">All Statuses</option>
              {SERVICE_STATUSES.map((st) => (
                <option key={st} value={st}>
                  {st}
                </option>
              ))}
            </select>
          )}

          {tab !== 'due' && (
            <select
              aria-label="Filter by vehicle"
              value={vehicleFilter}
              onChange={(e) => setVehicleFilter(e.target.value)}
              className="rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-700 focus:border-blue-700 focus:outline-none"
            >
              <option value="ALL">All Vehicles</option>
              {vehicles.map((v) => (
                <option key={v.vehicleId} value={v.vehicleId}>
                  {v.registrationNumber} — {v.brand} {v.model}
                </option>
              ))}
            </select>
          )}
        </div>

        {tab !== 'due' && (
          <div className="text-xs text-slate-600 tabular-nums">
            Showing <span className="font-semibold text-slate-900">{filteredServices.length}</span>{' '}
            records · Total cost:{' '}
            <span className="font-mono font-semibold text-slate-900">
              {formatCurrency(totalFilteredCost)}
            </span>
          </div>
        )}
      </div>

      {/* Table Views */}
      {tab !== 'due' ? (
        <div className="overflow-hidden rounded-lg border border-slate-200 bg-white">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-medium text-slate-500">
                  <th className="py-2.5 pl-5 pr-3">Service ID</th>
                  <th className="px-3 py-2.5">Vehicle</th>
                  <th className="px-3 py-2.5">Service Type</th>
                  <th className="px-3 py-2.5">Date</th>
                  <th className="px-3 py-2.5">Next Due</th>
                  <th className="px-3 py-2.5">Status</th>
                  <th className="px-3 py-2.5">Payment</th>
                  <th className="px-3 py-2.5 text-right">Cost</th>
                  <th className="py-2.5 pl-3 pr-5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {filteredServices.length === 0 ? (
                  <tr>
                    <td colSpan={9} className="py-14 text-center">
                      <Wrench className="mx-auto h-6 w-6 text-slate-300" />
                      <p className="mt-2 text-sm font-medium text-slate-700">
                        {tab === 'appointments'
                          ? 'No scheduled appointments'
                          : 'No service records match your filters'}
                      </p>
                      <p className="mt-0.5 text-xs text-slate-500">
                        Use the buttons above to log a service or book an upcoming visit.
                      </p>
                    </td>
                  </tr>
                ) : (
                  filteredServices.map((srv) => {
                    const vehicle = vehicleById.get(srv.vehicleId);
                    const inv = invoiceByService.get(srv.serviceId);
                    return (
                      <tr
                        key={srv.serviceId}
                        className="h-11 hover:bg-slate-50/80 transition-colors"
                      >
                        <td className="py-2.5 pl-5 pr-3 font-mono text-xs text-slate-700 whitespace-nowrap">
                          {srv.serviceId}
                        </td>
                        <td className="px-3 py-2.5 whitespace-nowrap">
                          <div className="font-medium text-slate-900 leading-tight">
                            {vehicle ? `${vehicle.brand} ${vehicle.model}` : srv.vehicleId}
                          </div>
                          <div className="text-[11px] text-slate-500">
                            <span className="font-mono">
                              {vehicle?.registrationNumber ?? srv.vehicleId}
                            </span>
                            {vehicle?.ownerName ? ` · ${vehicle.ownerName}` : ''}
                          </div>
                        </td>
                        <td className="px-3 py-2.5 text-slate-800 whitespace-nowrap">
                          {srv.serviceType}
                          {srv.timeSlot && (
                            <span className="ml-1.5 text-xs text-slate-500">
                              · {srv.timeSlot}
                            </span>
                          )}
                        </td>
                        <td className="px-3 py-2.5 font-mono text-xs text-slate-600 whitespace-nowrap tabular-nums">
                          {formatDate(srv.date)}
                        </td>
                        <td className="px-3 py-2.5 font-mono text-xs text-slate-600 whitespace-nowrap tabular-nums">
                          {formatDate(srv.nextServiceDue)}
                        </td>
                        <td className="px-3 py-2.5 whitespace-nowrap">
                          <select
                            aria-label={`Update status for ${srv.serviceId}`}
                            value={srv.status}
                            disabled={updatingId === srv.serviceId}
                            onChange={(e) =>
                              handleStatusChange(srv.serviceId, e.target.value as ServiceStatus)
                            }
                            className={`rounded border border-slate-200 bg-white px-2 py-1 text-xs font-medium focus:border-blue-700 focus:outline-none ${
                              srv.status === 'Completed'
                                ? 'text-emerald-700'
                                : srv.status === 'In Progress'
                                ? 'text-blue-700'
                                : srv.status === 'Scheduled'
                                ? 'text-amber-700'
                                : 'text-slate-500'
                            }`}
                          >
                            {SERVICE_STATUSES.map((st) => (
                              <option key={st} value={st} className="text-slate-900">
                                {st}
                              </option>
                            ))}
                          </select>
                        </td>
                        <td className="px-3 py-2.5 whitespace-nowrap">
                          {inv ? (
                            <PaymentStatusText status={inv.paymentStatus} />
                          ) : (
                            <span className="text-xs text-slate-400">—</span>
                          )}
                        </td>
                        <td className="px-3 py-2.5 text-right font-mono text-xs font-medium text-slate-900 whitespace-nowrap tabular-nums">
                          {formatCurrency(srv.cost)}
                        </td>
                        <td className="py-2.5 pl-3 pr-5 text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => onEditService(srv)}
                              title="Edit service record"
                              aria-label={`Edit ${srv.serviceId}`}
                              className="rounded p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900 transition-colors"
                            >
                              <Pencil className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setDeleteTarget(srv)}
                              title="Delete service record"
                              aria-label={`Delete ${srv.serviceId}`}
                              className="rounded p-1.5 text-slate-500 hover:bg-red-50 hover:text-red-700 transition-colors"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        /* Vehicles Due for Next Service (Requirement B.6) */
        <div className="overflow-hidden rounded-lg border border-slate-200 bg-white">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-medium text-slate-500">
                  <th className="py-2.5 pl-5 pr-3">Vehicle</th>
                  <th className="px-3 py-2.5">Owner</th>
                  <th className="px-3 py-2.5">Last Service</th>
                  <th className="px-3 py-2.5">Next Due Date</th>
                  <th className="px-3 py-2.5">Maintenance Status</th>
                  <th className="px-3 py-2.5 text-right">Lifetime Cost</th>
                  <th className="py-2.5 pl-3 pr-5 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {filteredDue.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="py-12 text-center text-slate-500">
                      No vehicles found.
                    </td>
                  </tr>
                ) : (
                  filteredDue.map((item) => (
                    <tr
                      key={item.vehicle.vehicleId}
                      className="h-11 hover:bg-slate-50/80 transition-colors"
                    >
                      <td className="py-2.5 pl-5 pr-3 whitespace-nowrap">
                        <div className="font-medium text-slate-900">
                          {item.vehicle.brand} {item.vehicle.model}
                        </div>
                        <div className="font-mono text-xs text-slate-500">
                          {item.vehicle.vehicleId} · {item.vehicle.registrationNumber}
                        </div>
                      </td>
                      <td className="px-3 py-2.5 text-slate-700 whitespace-nowrap">
                        {item.vehicle.ownerName}
                      </td>
                      <td className="px-3 py-2.5 font-mono text-xs text-slate-600 whitespace-nowrap tabular-nums">
                        {item.lastService ? (
                          <div>
                            <div>{formatDate(item.lastService.date)}</div>
                            <div className="font-sans text-[11px] text-slate-500">
                              {item.lastService.serviceType}
                            </div>
                          </div>
                        ) : (
                          'Never serviced'
                        )}
                      </td>
                      <td className="px-3 py-2.5 font-mono text-xs text-slate-700 whitespace-nowrap tabular-nums">
                        {formatDate(item.nextDueDate)}
                      </td>
                      <td className="px-3 py-2.5 whitespace-nowrap">
                        <DueStatusText
                          category={item.dueCategory}
                          daysUntilDue={item.daysUntilDue}
                        />
                      </td>
                      <td className="px-3 py-2.5 text-right font-mono text-xs font-medium text-slate-900 whitespace-nowrap tabular-nums">
                        {formatCurrency(item.totalCost)}
                      </td>
                      <td className="py-2.5 pl-3 pr-5 text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => onOpenNewService(item.vehicle.vehicleId, true)}
                          className="rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:border-blue-400 hover:text-blue-700 transition-colors whitespace-nowrap"
                        >
                          Schedule Service
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Service Record"
        description={
          deleteTarget
            ? `Delete service record ${deleteTarget.serviceId} (${deleteTarget.serviceType}) and its linked invoice?`
            : ''
        }
        confirmLabel="Delete Record"
        busy={Boolean(updatingId)}
        onConfirm={confirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
