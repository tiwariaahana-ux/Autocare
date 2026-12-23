import {
  CalendarPlus,
  Car,
  ChevronDown,
  ChevronRight,
  Eye,
  Pencil,
  Plus,
  Search,
  Trash2,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import {
  computeDueForServiceList,
  computeOwnerGroups,
  computeVehicleCostMap,
  formatCurrency,
  formatDate,
  nextSuggestedId,
} from '../lib/analytics.ts';
import type { ServiceRecord, Vehicle } from '../types.ts';
import {
  ConfirmDialog,
  DueStatusText,
  inputClass,
  labelClass,
  Modal,
  ServiceStatusText,
} from './ui.tsx';

interface VehiclesViewProps {
  vehicles: Vehicle[];
  services: ServiceRecord[];
  onCreateVehicle: (payload: Omit<Vehicle, 'createdAt'>) => Promise<void>;
  onUpdateVehicle: (vehicleId: string, payload: Partial<Vehicle>) => Promise<void>;
  onDeleteVehicle: (vehicleId: string) => Promise<void>;
  onOpenNewService: (vehicleId?: string, scheduleMode?: boolean) => void;
}

export function VehiclesView({
  vehicles,
  services,
  onCreateVehicle,
  onUpdateVehicle,
  onDeleteVehicle,
  onOpenNewService,
}: VehiclesViewProps) {
  const [viewMode, setViewMode] = useState<'all' | 'owners'>('all');
  const [query, setQuery] = useState('');
  const [brandFilter, setBrandFilter] = useState('ALL');
  const [sortBy, setSortBy] = useState<'id' | 'spend' | 'services' | 'owner'>('id');
  const [expandedOwners, setExpandedOwners] = useState<Set<string>>(new Set());

  const [formOpen, setFormOpen] = useState(false);
  const [editingVehicle, setEditingVehicle] = useState<Vehicle | null>(null);
  const [detailVehicleId, setDetailVehicleId] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Vehicle | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState('');

  // Form state
  const [vehicleId, setVehicleId] = useState('');
  const [registrationNumber, setRegistrationNumber] = useState('');
  const [brand, setBrand] = useState('');
  const [model, setModel] = useState('');
  const [ownerName, setOwnerName] = useState('');
  const [ownerPhone, setOwnerPhone] = useState('');
  const [ownerEmail, setOwnerEmail] = useState('');
  const [year, setYear] = useState('');

  const costMap = useMemo(() => computeVehicleCostMap(services), [services]);
  const dueMap = useMemo(() => {
    const items = computeDueForServiceList(vehicles, services);
    return new Map(items.map((item) => [item.vehicle.vehicleId, item]));
  }, [vehicles, services]);

  const brands = useMemo(() => {
    const set = new Set(vehicles.map((v) => v.brand));
    return Array.from(set).sort();
  }, [vehicles]);

  const filteredVehicles = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = vehicles.filter((v) => {
      if (brandFilter !== 'ALL' && v.brand !== brandFilter) return false;
      if (!q) return true;
      return (
        v.vehicleId.toLowerCase().includes(q) ||
        v.registrationNumber.toLowerCase().includes(q) ||
        v.brand.toLowerCase().includes(q) ||
        v.model.toLowerCase().includes(q) ||
        v.ownerName.toLowerCase().includes(q)
      );
    });

    return [...list].sort((a, b) => {
      if (sortBy === 'spend') {
        return (costMap.get(b.vehicleId)?.totalCost ?? 0) - (costMap.get(a.vehicleId)?.totalCost ?? 0);
      }
      if (sortBy === 'services') {
        return (
          (costMap.get(b.vehicleId)?.serviceCount ?? 0) -
          (costMap.get(a.vehicleId)?.serviceCount ?? 0)
        );
      }
      if (sortBy === 'owner') {
        return a.ownerName.localeCompare(b.ownerName);
      }
      return a.vehicleId.localeCompare(b.vehicleId);
    });
  }, [vehicles, query, brandFilter, sortBy, costMap]);

  const ownerGroups = useMemo(
    () => computeOwnerGroups(filteredVehicles, services),
    [filteredVehicles, services]
  );

  const detailVehicle = useMemo(
    () => vehicles.find((v) => v.vehicleId === detailVehicleId) ?? null,
    [vehicles, detailVehicleId]
  );

  const detailServices = useMemo(
    () =>
      detailVehicle
        ? services
            .filter((s) => s.vehicleId === detailVehicle.vehicleId)
            .sort((a, b) => b.date.localeCompare(a.date))
        : [],
    [services, detailVehicle]
  );

  function openAddModal() {
    setEditingVehicle(null);
    setVehicleId(nextSuggestedId('VEH', vehicles.map((v) => v.vehicleId), 101));
    setRegistrationNumber('');
    setBrand('');
    setModel('');
    setOwnerName('');
    setOwnerPhone('');
    setOwnerEmail('');
    setYear('2024');
    setFormError('');
    setFormOpen(true);
  }

  function openEditModal(v: Vehicle) {
    setEditingVehicle(v);
    setVehicleId(v.vehicleId);
    setRegistrationNumber(v.registrationNumber);
    setBrand(v.brand);
    setModel(v.model);
    setOwnerName(v.ownerName);
    setOwnerPhone(v.ownerPhone ?? '');
    setOwnerEmail(v.ownerEmail ?? '');
    setYear(v.year ? String(v.year) : '');
    setFormError('');
    setFormOpen(true);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setFormError('');
    if (
      !vehicleId.trim() ||
      !registrationNumber.trim() ||
      !brand.trim() ||
      !model.trim() ||
      !ownerName.trim()
    ) {
      setFormError('Vehicle ID, Registration Number, Brand, Model, and Owner Name are required.');
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        vehicleId: vehicleId.trim().toUpperCase(),
        registrationNumber: registrationNumber.trim().toUpperCase(),
        brand: brand.trim(),
        model: model.trim(),
        ownerName: ownerName.trim(),
        ownerPhone: ownerPhone.trim() || undefined,
        ownerEmail: ownerEmail.trim() || undefined,
        year: year.trim() ? Number.parseInt(year.trim(), 10) : undefined,
      };
      if (editingVehicle) {
        await onUpdateVehicle(editingVehicle.vehicleId, payload);
      } else {
        await onCreateVehicle(payload);
      }
      setFormOpen(false);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Unable to save vehicle.');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleConfirmDelete() {
    if (!deleteTarget) return;
    setSubmitting(true);
    try {
      await onDeleteVehicle(deleteTarget.vehicleId);
      setDeleteTarget(null);
      if (detailVehicleId === deleteTarget.vehicleId) {
        setDetailVehicleId(null);
      }
    } finally {
      setSubmitting(false);
    }
  }

  function toggleOwner(key: string) {
    setExpandedOwners((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  }

  const linkedServicesCount = deleteTarget
    ? services.filter((s) => s.vehicleId === deleteTarget.vehicleId).length
    : 0;

  return (
    <div className="space-y-5">
      {/* Toolbar */}
      <div className="flex flex-col gap-3 rounded-lg border border-slate-200 bg-white p-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-1 flex-wrap items-center gap-3">
          <div className="relative flex-1 min-w-[220px] max-w-sm">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search by Reg No., Vehicle ID, model, or owner..."
              className="w-full rounded-md border border-slate-300 bg-white py-2 pl-9 pr-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-700/15"
            />
          </div>

          <select
            aria-label="Filter by brand"
            value={brandFilter}
            onChange={(e) => setBrandFilter(e.target.value)}
            className="rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-700 focus:border-blue-700 focus:outline-none"
          >
            <option value="ALL">All Brands</option>
            {brands.map((b) => (
              <option key={b} value={b}>
                {b}
              </option>
            ))}
          </select>

          {viewMode === 'all' && (
            <select
              aria-label="Sort vehicles"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
              className="rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-700 focus:border-blue-700 focus:outline-none"
            >
              <option value="id">Sort: Vehicle ID</option>
              <option value="spend">Sort: Highest Cost</option>
              <option value="services">Sort: Most Serviced</option>
              <option value="owner">Sort: Owner Name</option>
            </select>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="inline-flex items-center rounded-md bg-slate-100 p-1">
            <button
              type="button"
              onClick={() => setViewMode('all')}
              className={`rounded px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                viewMode === 'all'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              All Vehicles ({filteredVehicles.length})
            </button>
            <button
              type="button"
              onClick={() => setViewMode('owners')}
              className={`rounded px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                viewMode === 'owners'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              By Owner ({ownerGroups.length})
            </button>
          </div>

          <button
            type="button"
            onClick={openAddModal}
            className="inline-flex items-center gap-1.5 rounded-md bg-blue-700 px-3.5 py-2 text-sm font-medium text-white hover:bg-blue-800 transition-colors whitespace-nowrap shrink-0"
          >
            <Plus className="h-4 w-4" />
            Register Vehicle
          </button>
        </div>
      </div>

      {/* All Vehicles Table */}
      {viewMode === 'all' ? (
        <div className="overflow-hidden rounded-lg border border-slate-200 bg-white">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-medium text-slate-500">
                  <th className="py-2.5 pl-5 pr-3">Vehicle ID</th>
                  <th className="px-3 py-2.5">Reg. Number</th>
                  <th className="px-3 py-2.5">Vehicle</th>
                  <th className="px-3 py-2.5">Owner</th>
                  <th className="px-3 py-2.5 text-right">Visits</th>
                  <th className="px-3 py-2.5 text-right">Total Cost</th>
                  <th className="px-3 py-2.5">Last Service</th>
                  <th className="px-3 py-2.5">Next Due</th>
                  <th className="py-2.5 pl-3 pr-5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {filteredVehicles.length === 0 ? (
                  <tr>
                    <td colSpan={9} className="py-14 text-center">
                      <Car className="mx-auto h-6 w-6 text-slate-300" />
                      <p className="mt-2 text-sm font-medium text-slate-700">
                        No matching vehicles found
                      </p>
                      <p className="mt-0.5 text-xs text-slate-500">
                        Try clearing your search or register a new customer vehicle.
                      </p>
                    </td>
                  </tr>
                ) : (
                  filteredVehicles.map((v) => {
                    const summary = costMap.get(v.vehicleId);
                    const due = dueMap.get(v.vehicleId);
                    return (
                      <tr
                        key={v.vehicleId}
                        className="h-11 hover:bg-slate-50/80 transition-colors"
                      >
                        <td className="py-2.5 pl-5 pr-3 font-mono text-xs text-slate-700 whitespace-nowrap">
                          {v.vehicleId}
                        </td>
                        <td className="px-3 py-2.5 font-mono text-xs font-medium text-slate-900 whitespace-nowrap">
                          {v.registrationNumber}
                        </td>
                        <td className="px-3 py-2.5 whitespace-nowrap">
                          <span className="font-medium text-slate-900">
                            {v.brand} {v.model}
                          </span>
                          {v.year && (
                            <span className="ml-1.5 text-xs text-slate-500 tabular-nums">
                              · {v.year}
                            </span>
                          )}
                        </td>
                        <td className="px-3 py-2.5 text-slate-700 whitespace-nowrap">
                          {v.ownerName}
                        </td>
                        <td className="px-3 py-2.5 text-right font-mono text-xs text-slate-700 tabular-nums">
                          {summary?.serviceCount ?? 0}
                        </td>
                        <td className="px-3 py-2.5 text-right font-mono text-xs font-medium text-slate-900 tabular-nums whitespace-nowrap">
                          {formatCurrency(summary?.totalCost ?? 0)}
                        </td>
                        <td className="px-3 py-2.5 font-mono text-xs text-slate-600 whitespace-nowrap tabular-nums">
                          {formatDate(summary?.lastService?.date)}
                        </td>
                        <td className="px-3 py-2.5 whitespace-nowrap">
                          {due ? (
                            <DueStatusText
                              category={due.dueCategory}
                              daysUntilDue={due.daysUntilDue}
                            />
                          ) : (
                            '—'
                          )}
                        </td>
                        <td className="py-2.5 pl-3 pr-5 text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => setDetailVehicleId(v.vehicleId)}
                              title="View maintenance history"
                              aria-label={`View history for ${v.registrationNumber}`}
                              className="rounded p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900 transition-colors"
                            >
                              <Eye className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => onOpenNewService(v.vehicleId, true)}
                              title="Schedule service"
                              aria-label={`Schedule service for ${v.registrationNumber}`}
                              className="rounded p-1.5 text-slate-500 hover:bg-blue-50 hover:text-blue-700 transition-colors"
                            >
                              <CalendarPlus className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => openEditModal(v)}
                              title="Edit vehicle"
                              aria-label={`Edit ${v.registrationNumber}`}
                              className="rounded p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900 transition-colors"
                            >
                              <Pencil className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setDeleteTarget(v)}
                              title="Delete vehicle"
                              aria-label={`Delete ${v.registrationNumber}`}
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
        /* Owner-wise Vehicle Information (Requirement A.6) */
        <div className="divide-y divide-slate-200 overflow-hidden rounded-lg border border-slate-200 bg-white">
          {ownerGroups.length === 0 ? (
            <div className="py-14 text-center text-sm text-slate-500">
              No owner records match the current filter.
            </div>
          ) : (
            ownerGroups.map((group) => {
              const key = group.ownerName.toLowerCase();
              const isOpen = expandedOwners.has(key) || ownerGroups.length <= 4;
              return (
                <div key={key}>
                  <button
                    type="button"
                    onClick={() => toggleOwner(key)}
                    className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left hover:bg-slate-50 transition-colors"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      {isOpen ? (
                        <ChevronDown className="h-4 w-4 shrink-0 text-slate-400" />
                      ) : (
                        <ChevronRight className="h-4 w-4 shrink-0 text-slate-400" />
                      )}
                      <div className="min-w-0">
                        <div className="font-semibold text-slate-900 truncate">
                          {group.ownerName}
                        </div>
                        <div className="mt-0.5 text-xs text-slate-500">
                          {group.ownerPhone || 'No phone'} · {group.vehicles.length}{' '}
                          {group.vehicles.length === 1 ? 'vehicle' : 'vehicles'}
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-6 shrink-0 text-right">
                      <div>
                        <div className="text-[11px] text-slate-500">Visits</div>
                        <div className="font-mono text-sm font-medium text-slate-900 tabular-nums">
                          {group.totalServices}
                        </div>
                      </div>
                      <div>
                        <div className="text-[11px] text-slate-500">Total Spend</div>
                        <div className="font-mono text-sm font-semibold text-slate-900 tabular-nums">
                          {formatCurrency(group.totalSpend)}
                        </div>
                      </div>
                      <div className="hidden sm:block">
                        <div className="text-[11px] text-slate-500">Last Visit</div>
                        <div className="font-mono text-xs text-slate-600 tabular-nums">
                          {formatDate(group.lastVisit)}
                        </div>
                      </div>
                    </div>
                  </button>
                  {isOpen && (
                    <div className="border-t border-slate-100 bg-slate-50/50 px-5 py-3">
                      <div className="divide-y divide-slate-200/70">
                        {group.vehicles.map((v) => {
                          const s = costMap.get(v.vehicleId);
                          return (
                            <div
                              key={v.vehicleId}
                              className="flex flex-wrap items-center justify-between gap-3 py-2.5 text-sm"
                            >
                              <div className="flex flex-wrap items-center gap-2 min-w-0">
                                <span className="font-mono text-xs text-slate-500">
                                  {v.vehicleId}
                                </span>
                                <span aria-hidden="true" className="text-slate-300">
                                  ·
                                </span>
                                <span className="font-medium text-slate-900">
                                  {v.brand} {v.model}
                                </span>
                                <span className="font-mono text-xs text-slate-600">
                                  {v.registrationNumber}
                                </span>
                              </div>
                              <div className="flex items-center gap-4 text-xs">
                                <span className="text-slate-600 tabular-nums">
                                  {s?.serviceCount ?? 0} services
                                </span>
                                <span className="font-mono font-medium text-slate-900 tabular-nums">
                                  {formatCurrency(s?.totalCost ?? 0)}
                                </span>
                                <button
                                  type="button"
                                  onClick={() => setDetailVehicleId(v.vehicleId)}
                                  className="font-medium text-blue-700 hover:underline whitespace-nowrap"
                                >
                                  History
                                </button>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      )}

      {/* Register / Edit Vehicle Modal */}
      <Modal
        open={formOpen}
        onClose={() => setFormOpen(false)}
        title={editingVehicle ? 'Edit Vehicle Details' : 'Register New Vehicle'}
        subtitle="All vehicle records are saved directly to vehicles.csv."
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          {formError && (
            <div className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
              {formError}
            </div>
          )}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="veh-id" className={labelClass}>
                Vehicle ID *
              </label>
              <input
                id="veh-id"
                type="text"
                value={vehicleId}
                disabled={Boolean(editingVehicle)}
                onChange={(e) => setVehicleId(e.target.value)}
                placeholder="VEH-111"
                className={`${inputClass} font-mono uppercase disabled:bg-slate-50 disabled:text-slate-500`}
              />
            </div>
            <div>
              <label htmlFor="veh-reg" className={labelClass}>
                Registration Number *
              </label>
              <input
                id="veh-reg"
                type="text"
                value={registrationNumber}
                onChange={(e) => setRegistrationNumber(e.target.value)}
                placeholder="MH-12-AB-1234"
                className={`${inputClass} font-mono uppercase`}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <label htmlFor="veh-brand" className={labelClass}>
                Brand *
              </label>
              <input
                id="veh-brand"
                type="text"
                value={brand}
                onChange={(e) => setBrand(e.target.value)}
                placeholder="Honda"
                className={inputClass}
              />
            </div>
            <div>
              <label htmlFor="veh-model" className={labelClass}>
                Model *
              </label>
              <input
                id="veh-model"
                type="text"
                value={model}
                onChange={(e) => setModel(e.target.value)}
                placeholder="City"
                className={inputClass}
              />
            </div>
            <div>
              <label htmlFor="veh-year" className={labelClass}>
                Model Year
              </label>
              <input
                id="veh-year"
                type="number"
                min="1990"
                max="2028"
                value={year}
                onChange={(e) => setYear(e.target.value)}
                placeholder="2024"
                className={`${inputClass} tabular-nums`}
              />
            </div>
          </div>

          <div>
            <label htmlFor="veh-owner" className={labelClass}>
              Owner Name *
            </label>
            <input
              id="veh-owner"
              type="text"
              value={ownerName}
              onChange={(e) => setOwnerName(e.target.value)}
              placeholder="Rohan Deshmukh"
              className={inputClass}
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="veh-phone" className={labelClass}>
                Phone Number
              </label>
              <input
                id="veh-phone"
                type="tel"
                value={ownerPhone}
                onChange={(e) => setOwnerPhone(e.target.value)}
                placeholder="+91 98230 00000"
                className={inputClass}
              />
            </div>
            <div>
              <label htmlFor="veh-email" className={labelClass}>
                Email Address
              </label>
              <input
                id="veh-email"
                type="email"
                value={ownerEmail}
                onChange={(e) => setOwnerEmail(e.target.value)}
                placeholder="owner@example.com"
                className={inputClass}
              />
            </div>
          </div>

          <div className="flex items-center justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={() => setFormOpen(false)}
              className="rounded-md border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="rounded-md bg-blue-700 px-4 py-2 text-sm font-medium text-white hover:bg-blue-800 disabled:opacity-60"
            >
              {submitting
                ? 'Saving...'
                : editingVehicle
                ? 'Save Changes'
                : 'Register Vehicle'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Vehicle Maintenance History & Total Cost Modal (Requirement B.4 / B.5) */}
      <Modal
        open={Boolean(detailVehicle)}
        onClose={() => setDetailVehicleId(null)}
        title={
          detailVehicle
            ? `${detailVehicle.brand} ${detailVehicle.model}`
            : 'Vehicle Details'
        }
        subtitle={
          detailVehicle
            ? `${detailVehicle.vehicleId} · ${detailVehicle.registrationNumber} · Owned by ${detailVehicle.ownerName}`
            : undefined
        }
        widthClass="max-w-2xl"
      >
        {detailVehicle && (
          <div className="space-y-5">
            <div className="grid grid-cols-3 divide-x divide-slate-200 rounded-lg border border-slate-200 bg-slate-50/60">
              <div className="p-4">
                <p className="text-xs text-slate-500">Total Maintenance Cost</p>
                <p className="mt-1 font-mono text-lg font-semibold text-slate-900 tabular-nums">
                  {formatCurrency(costMap.get(detailVehicle.vehicleId)?.totalCost ?? 0)}
                </p>
              </div>
              <div className="p-4">
                <p className="text-xs text-slate-500">Service Visits</p>
                <p className="mt-1 font-mono text-lg font-semibold text-slate-900 tabular-nums">
                  {costMap.get(detailVehicle.vehicleId)?.serviceCount ?? 0}
                </p>
              </div>
              <div className="p-4">
                <p className="text-xs text-slate-500">Next Service Due</p>
                <div className="mt-1.5">
                  {(() => {
                    const due = dueMap.get(detailVehicle.vehicleId);
                    return due ? (
                      <DueStatusText
                        category={due.dueCategory}
                        daysUntilDue={due.daysUntilDue}
                      />
                    ) : (
                      '—'
                    );
                  })()}
                </div>
              </div>
            </div>

            <div>
              <div className="mb-2.5 flex items-center justify-between">
                <h3 className="text-sm font-semibold text-slate-900">Service History</h3>
                <button
                  type="button"
                  onClick={() => {
                    const id = detailVehicle.vehicleId;
                    setDetailVehicleId(null);
                    onOpenNewService(id, false);
                  }}
                  className="inline-flex items-center gap-1 text-xs font-medium text-blue-700 hover:text-blue-800"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Add Service Record
                </button>
              </div>

              {detailServices.length === 0 ? (
                <div className="rounded-md border border-dashed border-slate-200 py-8 text-center text-xs text-slate-500">
                  No service records recorded for this vehicle yet.
                </div>
              ) : (
                <div className="overflow-x-auto rounded-md border border-slate-200">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="border-b border-slate-200 bg-slate-50 text-slate-500">
                        <th className="px-3 py-2 font-medium">Service ID</th>
                        <th className="px-3 py-2 font-medium">Type</th>
                        <th className="px-3 py-2 font-medium">Date</th>
                        <th className="px-3 py-2 font-medium">Status</th>
                        <th className="px-3 py-2 font-medium text-right">Cost</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {detailServices.map((s) => (
                        <tr key={s.serviceId}>
                          <td className="px-3 py-2 font-mono text-slate-700">
                            {s.serviceId}
                          </td>
                          <td className="px-3 py-2 font-medium text-slate-900">
                            {s.serviceType}
                          </td>
                          <td className="px-3 py-2 font-mono text-slate-600 tabular-nums">
                            {formatDate(s.date)}
                          </td>
                          <td className="px-3 py-2">
                            <ServiceStatusText status={s.status} />
                          </td>
                          <td className="px-3 py-2 text-right font-mono font-medium text-slate-900 tabular-nums">
                            {formatCurrency(s.cost)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        )}
      </Modal>

      {/* Delete Confirmation */}
      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Vehicle Record"
        description={
          deleteTarget
            ? `Delete ${deleteTarget.brand} ${deleteTarget.model} (${deleteTarget.registrationNumber}) owned by ${deleteTarget.ownerName}?${
                linkedServicesCount > 0
                  ? ` This will also remove ${linkedServicesCount} linked service and billing record${
                      linkedServicesCount === 1 ? '' : 's'
                    }.`
                  : ''
              }`
            : ''
        }
        confirmLabel="Delete Vehicle"
        busy={submitting}
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
