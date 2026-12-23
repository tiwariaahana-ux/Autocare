/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import {
  BarChart3,
  Car,
  FileText,
  LayoutDashboard,
  Menu,
  Plus,
  Receipt,
  Wrench,
  X,
} from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { AnalyticsView } from './components/AnalyticsView.tsx';
import { BillingView } from './components/BillingView.tsx';
import { OverviewView } from './components/OverviewView.tsx';
import { ReportsDataView } from './components/ReportsDataView.tsx';
import { ServiceModal } from './components/ServiceModal.tsx';
import { ServicesView } from './components/ServicesView.tsx';
import {
  inputClass,
  labelClass,
  Modal,
  ToastNotice,
  type ToastMessage,
} from './components/ui.tsx';
import { VehiclesView } from './components/VehiclesView.tsx';
import { nextSuggestedId } from './lib/analytics.ts';
import { api } from './lib/api.ts';
import type {
  AppDataPayload,
  BillingRecord,
  NavSection,
  ServiceRecord,
  Vehicle,
} from './types.ts';

const NAV_ITEMS: Array<{
  id: NavSection;
  label: string;
  description: string;
  icon: typeof LayoutDashboard;
}> = [
  {
    id: 'overview',
    label: 'Overview',
    description: 'Workshop summary and upcoming maintenance',
    icon: LayoutDashboard,
  },
  {
    id: 'vehicles',
    label: 'Vehicles',
    description: 'Customer fleet, owner directory, and vehicle history',
    icon: Car,
  },
  {
    id: 'services',
    label: 'Services',
    description: 'Maintenance records, bookings, and due reminders',
    icon: Wrench,
  },
  {
    id: 'analytics',
    label: 'Analytics',
    description: 'Top models, revenue trends, brands, and top customers',
    icon: BarChart3,
  },
  {
    id: 'billing',
    label: 'Billing',
    description: 'Invoices, tax totals, and payment tracking',
    icon: Receipt,
  },
  {
    id: 'reports',
    label: 'Reports & Data',
    description: 'CSV/JSON storage files, imports, and monthly reports',
    icon: FileText,
  },
];

export default function App() {
  const [section, setSection] = useState<NavSection>('overview');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [data, setData] = useState<AppDataPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [toast, setToast] = useState<ToastMessage | null>(null);

  // Global Service Modal
  const [serviceModalOpen, setServiceModalOpen] = useState(false);
  const [serviceModalVehicleId, setServiceModalVehicleId] = useState<string | undefined>();
  const [serviceModalScheduleMode, setServiceModalScheduleMode] = useState(false);
  const [editingService, setEditingService] = useState<ServiceRecord | null>(null);

  // Quick Register Vehicle Modal (accessible from Overview / Header)
  const [quickVehicleOpen, setQuickVehicleOpen] = useState(false);
  const [qvId, setQvId] = useState('');
  const [qvReg, setQvReg] = useState('');
  const [qvBrand, setQvBrand] = useState('');
  const [qvModel, setQvModel] = useState('');
  const [qvOwner, setQvOwner] = useState('');
  const [qvPhone, setQvPhone] = useState('');
  const [qvYear, setQvYear] = useState('2024');
  const [qvError, setQvError] = useState('');
  const [qvBusy, setQvBusy] = useState(false);

  const showToast = useCallback((kind: ToastMessage['kind'], text: string) => {
    const id = Date.now();
    setToast({ id, kind, text });
    window.setTimeout(() => {
      setToast((curr) => (curr?.id === id ? null : curr));
    }, 3800);
  }, []);

  const loadData = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const payload = await api.fetchAll();
      setData(payload);
    } catch (err) {
      setLoadError(
        err instanceof Error ? err.message : 'Unable to connect to AutoCare server.'
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  function openNewService(vehicleId?: string, scheduleMode = false) {
    setEditingService(null);
    setServiceModalVehicleId(vehicleId);
    setServiceModalScheduleMode(scheduleMode);
    setServiceModalOpen(true);
  }

  function openEditService(srv: ServiceRecord) {
    setEditingService(srv);
    setServiceModalVehicleId(srv.vehicleId);
    setServiceModalScheduleMode(false);
    setServiceModalOpen(true);
  }

  function openQuickRegisterVehicle() {
    setQvId(
      nextSuggestedId(
        'VEH',
        (data?.vehicles ?? []).map((v) => v.vehicleId),
        101
      )
    );
    setQvReg('');
    setQvBrand('');
    setQvModel('');
    setQvOwner('');
    setQvPhone('');
    setQvYear('2024');
    setQvError('');
    setQuickVehicleOpen(true);
  }

  async function handleQuickVehicleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setQvError('');
    if (!qvId.trim() || !qvReg.trim() || !qvBrand.trim() || !qvModel.trim() || !qvOwner.trim()) {
      setQvError('Vehicle ID, Registration Number, Brand, Model, and Owner Name are required.');
      return;
    }
    setQvBusy(true);
    try {
      const updated = await api.createVehicle({
        vehicleId: qvId.trim().toUpperCase(),
        registrationNumber: qvReg.trim().toUpperCase(),
        brand: qvBrand.trim(),
        model: qvModel.trim(),
        ownerName: qvOwner.trim(),
        ownerPhone: qvPhone.trim() || undefined,
        year: qvYear.trim() ? Number.parseInt(qvYear.trim(), 10) : undefined,
      });
      setData(updated);
      setQuickVehicleOpen(false);
      showToast('success', `Vehicle ${qvReg.trim().toUpperCase()} registered and saved to vehicles.csv.`);
    } catch (err) {
      setQvError(err instanceof Error ? err.message : 'Failed to register vehicle.');
    } finally {
      setQvBusy(false);
    }
  }

  async function handleCreateVehicle(payload: Omit<Vehicle, 'createdAt'>) {
    const updated = await api.createVehicle(payload);
    setData(updated);
    showToast('success', `Vehicle ${payload.registrationNumber} saved to vehicles.csv.`);
  }

  async function handleUpdateVehicle(vehicleId: string, payload: Partial<Vehicle>) {
    const updated = await api.updateVehicle(vehicleId, payload);
    setData(updated);
    showToast('success', `Vehicle ${vehicleId} updated.`);
  }

  async function handleDeleteVehicle(vehicleId: string) {
    const updated = await api.deleteVehicle(vehicleId, true);
    setData(updated);
    showToast('success', `Vehicle ${vehicleId} deleted.`);
  }

  async function handleSaveService(
    payload: ServiceRecord & { taxRate?: number },
    isEdit: boolean
  ) {
    if (isEdit) {
      const updated = await api.updateService(payload.serviceId, payload);
      setData(updated);
      showToast('success', `Service record ${payload.serviceId} updated.`);
    } else {
      const updated = await api.createService(payload);
      setData(updated);
      showToast(
        'success',
        `Service ${payload.serviceId} saved to services.json${
          payload.status !== 'Cancelled' ? ' and invoice created' : ''
        }.`
      );
    }
  }

  async function handleUpdateService(serviceId: string, payload: Partial<ServiceRecord>) {
    const updated = await api.updateService(serviceId, payload);
    setData(updated);
    showToast('success', `Service ${serviceId} updated.`);
  }

  async function handleDeleteService(serviceId: string) {
    const updated = await api.deleteService(serviceId);
    setData(updated);
    showToast('success', `Service ${serviceId} removed.`);
  }

  async function handleUpdateBilling(invoiceId: string, payload: Partial<BillingRecord>) {
    const updated = await api.updateBilling(invoiceId, payload);
    setData(updated);
    showToast('success', `Invoice ${invoiceId} updated in billing.json.`);
  }

  const activeNav = NAV_ITEMS.find((item) => item.id === section) ?? NAV_ITEMS[0];

  const renderSidebarContent = () => (
    <div className="flex h-full flex-col">
      <div className="flex h-16 items-center px-6 border-b border-slate-200">
        <button
          type="button"
          onClick={() => {
            setSection('overview');
            setMobileMenuOpen(false);
          }}
          className="font-display text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0"
        >
          AutoCare
        </button>
      </div>

      <nav aria-label="Primary" className="flex-1 space-y-0.5 px-3 py-4">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = section === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                setSection(item.id);
                setMobileMenuOpen(false);
              }}
              className={`flex w-full items-center gap-3 rounded-md px-3 py-2 text-sm font-medium transition-colors whitespace-nowrap shrink-0 ${
                active
                  ? 'bg-blue-50 text-blue-700'
                  : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
              }`}
            >
              <Icon className="h-4 w-4 shrink-0" />
              <span>{item.label}</span>
            </button>
          );
        })}
      </nav>

      <div className="border-t border-slate-200 p-4 text-xs text-slate-500">
        <p className="font-medium text-slate-700">AutoCare Service Center</p>
        <p className="mt-0.5">CSV & JSON local storage</p>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-[#0F172A] flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:fixed lg:inset-y-0 lg:left-0 lg:z-30 lg:flex lg:w-60 lg:flex-col border-r border-slate-200 bg-white no-print">
        {renderSidebarContent()}
      </aside>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 z-40 flex lg:hidden no-print"
          role="dialog"
          aria-modal="true"
          aria-label="Navigation menu"
        >
          <div
            className="fixed inset-0 bg-slate-950/40"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside className="relative z-10 w-64 max-w-[80vw] bg-white shadow-xl">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(false)}
              aria-label="Close navigation menu"
              className="absolute right-3 top-4 rounded-md p-1.5 text-slate-500 hover:bg-slate-100"
            >
              <X className="h-4 w-4" />
            </button>
            {renderSidebarContent()}
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex flex-1 flex-col min-w-0 lg:pl-60">
        {/* Top Bar */}
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between gap-4 border-b border-slate-200 bg-white px-4 sm:px-6 lg:px-8 no-print">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open navigation menu"
              className="rounded-md p-2 text-slate-600 hover:bg-slate-100 lg:hidden shrink-0"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="min-w-0">
              <h1 className="text-lg font-semibold text-slate-900 truncate leading-tight">
                {activeNav.label}
              </h1>
              <p className="hidden sm:block text-xs text-slate-500 truncate">
                {activeNav.description}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => openNewService(undefined, false)}
              className="inline-flex items-center gap-1.5 rounded-md bg-blue-700 px-3.5 py-2 text-sm font-medium text-white hover:bg-blue-800 transition-colors whitespace-nowrap shrink-0"
            >
              <Plus className="h-4 w-4" />
              New Service
            </button>
          </div>
        </header>

        {/* Viewport */}
        <main className="flex-1 px-4 py-6 sm:px-6 lg:px-8 max-w-[1440px] w-full mx-auto">
          {loading ? (
            <div className="space-y-4" aria-label="Loading AutoCare data">
              <div className="h-40 animate-pulse rounded-lg bg-slate-200/70" />
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                {[1, 2, 3, 4].map((n) => (
                  <div key={n} className="h-24 animate-pulse rounded-lg bg-slate-200/70" />
                ))}
              </div>
              <div className="h-64 animate-pulse rounded-lg bg-slate-200/70" />
            </div>
          ) : loadError || !data ? (
            <div className="rounded-lg border border-red-200 bg-white p-8 text-center">
              <p className="text-sm font-semibold text-red-700">
                {loadError || 'Unable to load workshop data.'}
              </p>
              <button
                type="button"
                onClick={() => void loadData()}
                className="mt-4 rounded-md bg-blue-700 px-4 py-2 text-sm font-medium text-white hover:bg-blue-800"
              >
                Retry
              </button>
            </div>
          ) : (
            <>
              {section === 'overview' && (
                <OverviewView
                  vehicles={data.vehicles}
                  services={data.services}
                  billing={data.billing}
                  onNavigate={setSection}
                  onOpenRegisterVehicle={openQuickRegisterVehicle}
                  onOpenNewService={openNewService}
                />
              )}

              {section === 'vehicles' && (
                <VehiclesView
                  vehicles={data.vehicles}
                  services={data.services}
                  onCreateVehicle={handleCreateVehicle}
                  onUpdateVehicle={handleUpdateVehicle}
                  onDeleteVehicle={handleDeleteVehicle}
                  onOpenNewService={openNewService}
                />
              )}

              {section === 'services' && (
                <ServicesView
                  vehicles={data.vehicles}
                  services={data.services}
                  billing={data.billing}
                  onUpdateService={handleUpdateService}
                  onDeleteService={handleDeleteService}
                  onOpenNewService={openNewService}
                  onEditService={openEditService}
                />
              )}

              {section === 'analytics' && (
                <AnalyticsView
                  vehicles={data.vehicles}
                  services={data.services}
                  billing={data.billing}
                />
              )}

              {section === 'billing' && (
                <BillingView
                  vehicles={data.vehicles}
                  services={data.services}
                  billing={data.billing}
                  onUpdateBilling={handleUpdateBilling}
                />
              )}

              {section === 'reports' && (
                <ReportsDataView
                  vehicles={data.vehicles}
                  services={data.services}
                  billing={data.billing}
                  filesInfo={data.filesInfo}
                  onDataReplaced={(nextData, msg) => {
                    setData(nextData);
                    showToast('success', msg);
                  }}
                  onError={(msg) => showToast('error', msg)}
                />
              )}
            </>
          )}
        </main>
      </div>

      {/* Global Add / Edit / Schedule Service Modal */}
      <ServiceModal
        open={serviceModalOpen}
        onClose={() => setServiceModalOpen(false)}
        vehicles={data?.vehicles ?? []}
        existingServiceIds={(data?.services ?? []).map((s) => s.serviceId)}
        initialVehicleId={serviceModalVehicleId}
        initialScheduleMode={serviceModalScheduleMode}
        editingService={editingService}
        onSave={handleSaveService}
      />

      {/* Quick Register Vehicle Modal */}
      <Modal
        open={quickVehicleOpen}
        onClose={() => setQuickVehicleOpen(false)}
        title="Register New Vehicle"
        subtitle="Saved immediately to vehicles.csv."
      >
        <form onSubmit={handleQuickVehicleSubmit} className="space-y-4">
          {qvError && (
            <div className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
              {qvError}
            </div>
          )}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="qv-id" className={labelClass}>
                Vehicle ID *
              </label>
              <input
                id="qv-id"
                type="text"
                value={qvId}
                onChange={(e) => setQvId(e.target.value)}
                className={`${inputClass} font-mono uppercase`}
              />
            </div>
            <div>
              <label htmlFor="qv-reg" className={labelClass}>
                Registration Number *
              </label>
              <input
                id="qv-reg"
                type="text"
                value={qvReg}
                onChange={(e) => setQvReg(e.target.value)}
                placeholder="MH-12-XY-4500"
                className={`${inputClass} font-mono uppercase`}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <label htmlFor="qv-brand" className={labelClass}>
                Brand *
              </label>
              <input
                id="qv-brand"
                type="text"
                value={qvBrand}
                onChange={(e) => setQvBrand(e.target.value)}
                placeholder="Honda"
                className={inputClass}
              />
            </div>
            <div>
              <label htmlFor="qv-model" className={labelClass}>
                Model *
              </label>
              <input
                id="qv-model"
                type="text"
                value={qvModel}
                onChange={(e) => setQvModel(e.target.value)}
                placeholder="City"
                className={inputClass}
              />
            </div>
            <div>
              <label htmlFor="qv-year" className={labelClass}>
                Year
              </label>
              <input
                id="qv-year"
                type="number"
                min="1990"
                max="2028"
                value={qvYear}
                onChange={(e) => setQvYear(e.target.value)}
                className={`${inputClass} tabular-nums`}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="qv-owner" className={labelClass}>
                Owner Name *
              </label>
              <input
                id="qv-owner"
                type="text"
                value={qvOwner}
                onChange={(e) => setQvOwner(e.target.value)}
                placeholder="Customer full name"
                className={inputClass}
              />
            </div>
            <div>
              <label htmlFor="qv-phone" className={labelClass}>
                Phone Number
              </label>
              <input
                id="qv-phone"
                type="tel"
                value={qvPhone}
                onChange={(e) => setQvPhone(e.target.value)}
                placeholder="+91 98230 00000"
                className={inputClass}
              />
            </div>
          </div>

          <div className="flex justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={() => setQuickVehicleOpen(false)}
              className="rounded-md border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={qvBusy}
              className="rounded-md bg-blue-700 px-4 py-2 text-sm font-medium text-white hover:bg-blue-800 disabled:opacity-60"
            >
              {qvBusy ? 'Saving...' : 'Register Vehicle'}
            </button>
          </div>
        </form>
      </Modal>

      <ToastNotice toast={toast} onDismiss={() => setToast(null)} />
    </div>
  );
}
