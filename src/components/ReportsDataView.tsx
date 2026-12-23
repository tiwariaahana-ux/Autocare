import {
  Download,
  Eye,
  FileJson,
  FileSpreadsheet,
  Printer,
  RotateCcw,
  Upload,
} from 'lucide-react';
import { useMemo, useRef, useState } from 'react';
import {
  computeMonthlyReport,
  formatCurrency,
  formatDate,
  formatMonthLabel,
  getAvailableMonths,
} from '../lib/analytics.ts';
import { api } from '../lib/api.ts';
import { rowsToCsv, triggerFileDownload } from '../lib/csvJson.ts';
import type {
  AppDataPayload,
  BillingRecord,
  FileInfo,
  ServiceRecord,
  Vehicle,
} from '../types.ts';
import { ConfirmDialog, Modal, ServiceStatusText } from './ui.tsx';

interface ReportsDataViewProps {
  vehicles: Vehicle[];
  services: ServiceRecord[];
  billing: BillingRecord[];
  filesInfo: AppDataPayload['filesInfo'];
  onDataReplaced: (data: AppDataPayload, message: string) => void;
  onError: (message: string) => void;
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  return `${(bytes / 1024).toFixed(1)} KB`;
}

export function ReportsDataView({
  vehicles,
  services,
  billing,
  filesInfo,
  onDataReplaced,
  onError,
}: ReportsDataViewProps) {
  const availableMonths = useMemo(() => getAvailableMonths(services), [services]);
  const [selectedMonth, setSelectedMonth] = useState<string>(availableMonths[0] ?? '2026-12');
  const [importMode, setImportMode] = useState<'merge' | 'replace'>('merge');
  const [importing, setImporting] = useState(false);
  const [rawPreview, setRawPreview] = useState<{ name: string; content: string } | null>(
    null
  );
  const [resetConfirmOpen, setResetConfirmOpen] = useState(false);
  const [resetting, setResetting] = useState(false);

  const jsonInputRef = useRef<HTMLInputElement>(null);
  const csvInputRef = useRef<HTMLInputElement>(null);

  const activeMonth = availableMonths.includes(selectedMonth)
    ? selectedMonth
    : availableMonths[0];

  const report = useMemo(
    () => computeMonthlyReport(activeMonth, vehicles, services, billing),
    [activeMonth, vehicles, services, billing]
  );

  function exportReportCsv() {
    const csv = rowsToCsv(
      [
        'Service ID',
        'Date',
        'Vehicle ID',
        'Registration Number',
        'Brand',
        'Model',
        'Owner Name',
        'Service Type',
        'Status',
        'Service Cost',
        'Invoice ID',
        'Invoice Total',
        'Payment Status',
      ],
      report.records.map((r) => [
        r.serviceId,
        r.date,
        r.vehicleId,
        r.vehicle?.registrationNumber ?? '',
        r.vehicle?.brand ?? '',
        r.vehicle?.model ?? '',
        r.vehicle?.ownerName ?? '',
        r.serviceType,
        r.status,
        r.cost,
        r.invoice?.invoiceId ?? '',
        r.invoice?.totalAmount ?? '',
        r.invoice?.paymentStatus ?? '',
      ])
    );
    triggerFileDownload(csv, `autocare-report-${activeMonth}.csv`, 'text/csv;charset=utf-8');
  }

  function exportReportJson() {
    const payload = {
      generatedAt: new Date().toISOString(),
      month: activeMonth,
      label: report.label,
      summary: {
        totalServices: report.totalServices,
        completedCount: report.completedCount,
        scheduledCount: report.scheduledCount,
        inProgressCount: report.inProgressCount,
        cancelledCount: report.cancelledCount,
        grossServiceValue: report.grossServiceValue,
        completedRevenue: report.completedRevenue,
        billedTotal: report.billedTotal,
        collectedAmount: report.collectedAmount,
        pendingAmount: report.pendingAmount,
        avgCost: report.avgCost,
        topServiceType: report.topServiceType,
      },
      brandBreakdown: report.brandBreakdown,
      typeBreakdown: report.typeBreakdown,
      records: report.records,
    };
    triggerFileDownload(
      JSON.stringify(payload, null, 2),
      `autocare-report-${activeMonth}.json`,
      'application/json'
    );
  }

  async function inspectFile(name: 'vehicles.csv' | 'services.json' | 'billing.json') {
    try {
      const content = await api.fetchRawFile(name);
      setRawPreview({ name, content });
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Unable to preview file.');
    }
  }

  async function handleJsonImport(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setImporting(true);
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      const records = Array.isArray(parsed)
        ? parsed
        : Array.isArray((parsed as { records?: unknown }).records)
        ? (parsed as { records: unknown[] }).records
        : null;
      if (!records) {
        throw new Error('JSON file must contain an array of service records.');
      }
      const res = await api.importServicesJson(records, importMode);
      onDataReplaced(
        res.data,
        `Loaded ${res.importedCount} service records from ${file.name} (${importMode}).`
      );
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Failed to load JSON file.');
    } finally {
      setImporting(false);
    }
  }

  async function handleCsvImport(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setImporting(true);
    try {
      const csvText = await file.text();
      const res = await api.importVehiclesCsv(csvText, importMode);
      onDataReplaced(
        res.data,
        `Loaded ${res.importedCount} vehicles from ${file.name} (${importMode}).`
      );
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Failed to load CSV file.');
    } finally {
      setImporting(false);
    }
  }

  async function handleResetSample() {
    setResetting(true);
    try {
      const data = await api.resetSample();
      onDataReplaced(data, 'Sample AutoCare dataset restored to CSV and JSON files.');
      setResetConfirmOpen(false);
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Failed to reset sample data.');
    } finally {
      setResetting(false);
    }
  }

  const dataCards: Array<{
    key: 'vehicles.csv' | 'services.json' | 'billing.json';
    title: string;
    subtitle: string;
    downloadUrl: string;
    info: FileInfo;
    icon: typeof FileSpreadsheet;
  }> = [
    {
      key: 'vehicles.csv',
      title: 'vehicles.csv',
      subtitle: 'All registered customer vehicles in CSV format',
      downloadUrl: '/api/vehicles/export/csv',
      info: filesInfo.vehiclesCsv,
      icon: FileSpreadsheet,
    },
    {
      key: 'services.json',
      title: 'services.json',
      subtitle: 'Complete service history and scheduled appointments',
      downloadUrl: '/api/services/export/json',
      info: filesInfo.servicesJson,
      icon: FileJson,
    },
    {
      key: 'billing.json',
      title: 'billing.json',
      subtitle: 'Invoices, tax calculations, and payment records',
      downloadUrl: '/api/billing/export/json',
      info: filesInfo.billingJson,
      icon: FileJson,
    },
  ];

  return (
    <div className="space-y-6">
      {/* Persistent Storage Files (D.1, D.2, D.3) */}
      <section className="no-print">
        <div className="mb-3">
          <h3 className="text-base font-semibold text-slate-900">
            Saved Data Files
          </h3>
          <p className="text-xs text-slate-500">
            Every change syncs automatically to CSV and JSON files on disk.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          {dataCards.map((card) => {
            const Icon = card.icon;
            return (
              <div
                key={card.key}
                className="flex flex-col justify-between rounded-lg border border-slate-200 bg-white p-5"
              >
                <div>
                  <div className="flex items-center gap-2.5">
                    <div className="rounded-md bg-slate-100 p-2 text-slate-700">
                      <Icon className="h-4 w-4" />
                    </div>
                    <div>
                      <h4 className="font-mono text-sm font-semibold text-slate-900">
                        {card.title}
                      </h4>
                      <p className="text-xs text-slate-500 tabular-nums">
                        {card.info.recordCount} records · {formatBytes(card.info.bytes)}
                      </p>
                    </div>
                  </div>
                  <p className="mt-3 text-xs text-slate-600 leading-relaxed">
                    {card.subtitle}
                  </p>
                </div>

                <div className="mt-4 flex items-center gap-2 pt-3 border-t border-slate-100">
                  <a
                    href={card.downloadUrl}
                    className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-md bg-blue-700 px-3 py-1.5 text-xs font-medium text-white hover:bg-blue-800 transition-colors whitespace-nowrap"
                  >
                    <Download className="h-3.5 w-3.5" />
                    Download
                  </a>
                  <button
                    type="button"
                    onClick={() => inspectFile(card.key)}
                    className="inline-flex items-center justify-center gap-1.5 rounded-md border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 transition-colors whitespace-nowrap"
                  >
                    <Eye className="h-3.5 w-3.5" />
                    View
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Load Previous Records (D.4) */}
      <section className="rounded-lg border border-slate-200 bg-white p-5 no-print">
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div>
            <h3 className="text-base font-semibold text-slate-900">
              Load Previous Records
            </h3>
            <p className="mt-0.5 text-xs text-slate-500">
              Import a saved services JSON file or vehicles CSV file to merge or restore records.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="inline-flex items-center rounded-md bg-slate-100 p-1">
              <button
                type="button"
                onClick={() => setImportMode('merge')}
                className={`rounded px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap ${
                  importMode === 'merge'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600'
                }`}
              >
                Merge with existing
              </button>
              <button
                type="button"
                onClick={() => setImportMode('replace')}
                className={`rounded px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap ${
                  importMode === 'replace'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600'
                }`}
              >
                Replace all
              </button>
            </div>

            <input
              ref={jsonInputRef}
              type="file"
              accept=".json,application/json"
              onChange={handleJsonImport}
              className="hidden"
            />
            <input
              ref={csvInputRef}
              type="file"
              accept=".csv,text/csv"
              onChange={handleCsvImport}
              className="hidden"
            />

            <button
              type="button"
              disabled={importing}
              onClick={() => jsonInputRef.current?.click()}
              className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap disabled:opacity-60"
            >
              <Upload className="h-3.5 w-3.5" />
              Load Services JSON
            </button>

            <button
              type="button"
              disabled={importing}
              onClick={() => csvInputRef.current?.click()}
              className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap disabled:opacity-60"
            >
              <Upload className="h-3.5 w-3.5" />
              Load Vehicles CSV
            </button>

            <button
              type="button"
              onClick={() => setResetConfirmOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-600 hover:text-slate-900 whitespace-nowrap"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Reset Sample Data
            </button>
          </div>
        </div>
      </section>

      {/* Monthly Service & Revenue Report (D.5) */}
      <section className="rounded-lg border border-slate-200 bg-white print-full">
        <div className="flex flex-col gap-3 border-b border-slate-200 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h3 className="text-base font-semibold text-slate-900">
              Monthly Service & Revenue Report — {report.label}
            </h3>
            <p className="mt-0.5 text-xs text-slate-500">
              Itemized service activity, brand summary, and collected revenue
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 no-print">
            <select
              aria-label="Select report month"
              value={activeMonth}
              onChange={(e) => setSelectedMonth(e.target.value)}
              className="rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-800 focus:border-blue-700 focus:outline-none"
            >
              {availableMonths.map((ym) => (
                <option key={ym} value={ym}>
                  {formatMonthLabel(ym)}
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={exportReportCsv}
              className="inline-flex items-center gap-1 rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap"
            >
              <Download className="h-3.5 w-3.5" />
              CSV
            </button>
            <button
              type="button"
              onClick={exportReportJson}
              className="inline-flex items-center gap-1 rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap"
            >
              <Download className="h-3.5 w-3.5" />
              JSON
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1 rounded-md bg-slate-900 px-3 py-1.5 text-xs font-medium text-white hover:bg-slate-800 whitespace-nowrap"
            >
              <Printer className="h-3.5 w-3.5" />
              Print Report
            </button>
          </div>
        </div>

        {/* Summary Metrics */}
        <div className="grid grid-cols-2 divide-x divide-y divide-slate-200 border-b border-slate-200 sm:grid-cols-4 sm:divide-y-0">
          <div className="p-4">
            <p className="text-[11px] font-medium text-slate-500">Total Services</p>
            <p className="mt-1 font-mono text-xl font-semibold text-slate-900 tabular-nums">
              {report.totalServices}
            </p>
            <p className="text-[11px] text-slate-500 tabular-nums">
              {report.completedCount} done · {report.scheduledCount} scheduled
            </p>
          </div>
          <div className="p-4">
            <p className="text-[11px] font-medium text-slate-500">Completed Revenue</p>
            <p className="mt-1 font-mono text-xl font-semibold text-slate-900 tabular-nums">
              {formatCurrency(report.completedRevenue)}
            </p>
            <p className="text-[11px] text-slate-500 tabular-nums">
              Avg {formatCurrency(report.avgCost)} per service
            </p>
          </div>
          <div className="p-4">
            <p className="text-[11px] font-medium text-slate-500">Collected (Incl. Tax)</p>
            <p className="mt-1 font-mono text-xl font-semibold text-emerald-700 tabular-nums">
              {formatCurrency(report.collectedAmount)}
            </p>
            <p className="text-[11px] text-slate-500 tabular-nums">
              {formatCurrency(report.pendingAmount)} pending
            </p>
          </div>
          <div className="p-4">
            <p className="text-[11px] font-medium text-slate-500">Top Service Type</p>
            <p className="mt-1 text-sm font-semibold text-slate-900 truncate">
              {report.topServiceType}
            </p>
            <p className="text-[11px] text-slate-500">
              {report.brandBreakdown.length} brands serviced
            </p>
          </div>
        </div>

        {/* Itemized Report Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-medium text-slate-500">
                <th className="py-2.5 pl-5 pr-3">Service ID</th>
                <th className="px-3 py-2.5">Date</th>
                <th className="px-3 py-2.5">Vehicle</th>
                <th className="px-3 py-2.5">Owner</th>
                <th className="px-3 py-2.5">Service Type</th>
                <th className="px-3 py-2.5">Status</th>
                <th className="px-3 py-2.5 text-right">Service Cost</th>
                <th className="py-2.5 pl-3 pr-5 text-right">Invoice Total</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {report.records.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-10 text-center text-slate-500">
                    No service records logged for {report.label}.
                  </td>
                </tr>
              ) : (
                report.records.map((r) => (
                  <tr key={r.serviceId} className="h-10">
                    <td className="py-2.5 pl-5 pr-3 font-mono text-xs text-slate-700 whitespace-nowrap">
                      {r.serviceId}
                    </td>
                    <td className="px-3 py-2.5 font-mono text-xs text-slate-600 whitespace-nowrap tabular-nums">
                      {formatDate(r.date)}
                    </td>
                    <td className="px-3 py-2.5 whitespace-nowrap">
                      {r.vehicle ? `${r.vehicle.brand} ${r.vehicle.model}` : r.vehicleId}
                      {r.vehicle && (
                        <span className="ml-1.5 font-mono text-xs text-slate-500">
                          {r.vehicle.registrationNumber}
                        </span>
                      )}
                    </td>
                    <td className="px-3 py-2.5 text-slate-700 whitespace-nowrap">
                      {r.vehicle?.ownerName ?? '—'}
                    </td>
                    <td className="px-3 py-2.5 text-slate-800 whitespace-nowrap">
                      {r.serviceType}
                    </td>
                    <td className="px-3 py-2.5">
                      <ServiceStatusText status={r.status} />
                    </td>
                    <td className="px-3 py-2.5 text-right font-mono text-xs text-slate-700 tabular-nums whitespace-nowrap">
                      {formatCurrency(r.cost)}
                    </td>
                    <td className="py-2.5 pl-3 pr-5 text-right font-mono text-xs font-semibold text-slate-900 tabular-nums whitespace-nowrap">
                      {r.invoice ? formatCurrency(r.invoice.totalAmount) : '—'}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* Raw File Viewer Modal */}
      <Modal
        open={Boolean(rawPreview)}
        onClose={() => setRawPreview(null)}
        title={rawPreview ? `Raw File Preview: ${rawPreview.name}` : 'File Preview'}
        subtitle="Live contents persisted in the AutoCare data directory"
        widthClass="max-w-3xl"
      >
        {rawPreview && (
          <pre className="max-h-[60vh] overflow-auto rounded-md border border-slate-200 bg-slate-950 p-4 font-mono text-xs text-slate-100 leading-relaxed">
            {rawPreview.content}
          </pre>
        )}
      </Modal>

      <ConfirmDialog
        open={resetConfirmOpen}
        title="Restore Sample Dataset"
        description="This will replace vehicles.csv, services.json, and billing.json with the default sample workshop dataset."
        confirmLabel="Restore Sample Data"
        destructive={false}
        busy={resetting}
        onConfirm={handleResetSample}
        onCancel={() => setResetConfirmOpen(false)}
      />
    </div>
  );
}
