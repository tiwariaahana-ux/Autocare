import { Check, Printer, Receipt, Search } from 'lucide-react';
import { useMemo, useState } from 'react';
import { formatCurrency, formatDate } from '../lib/analytics.ts';
import {
  PAYMENT_METHODS,
  PAYMENT_STATUSES,
  type BillingRecord,
  type PaymentMethod,
  type PaymentStatus,
  type ServiceRecord,
  type Vehicle,
} from '../types.ts';
import { inputClass, labelClass, Modal, PaymentStatusText } from './ui.tsx';

interface BillingViewProps {
  vehicles: Vehicle[];
  services: ServiceRecord[];
  billing: BillingRecord[];
  onUpdateBilling: (invoiceId: string, payload: Partial<BillingRecord>) => Promise<void>;
}

export function BillingView({
  vehicles,
  services,
  billing,
  onUpdateBilling,
}: BillingViewProps) {
  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [editingInvoice, setEditingInvoice] = useState<BillingRecord | null>(null);
  const [viewingInvoice, setViewingInvoice] = useState<BillingRecord | null>(null);
  const [paymentStatus, setPaymentStatus] = useState<PaymentStatus>('Paid');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('UPI');
  const [taxRate, setTaxRate] = useState('18');
  const [saving, setSaving] = useState(false);

  const vehicleById = useMemo(
    () => new Map(vehicles.map((v) => [v.vehicleId, v])),
    [vehicles]
  );
  const serviceById = useMemo(
    () => new Map(services.map((s) => [s.serviceId, s])),
    [services]
  );

  const filteredInvoices = useMemo(() => {
    const q = query.trim().toLowerCase();
    return billing
      .filter((inv) => {
        if (statusFilter !== 'ALL' && inv.paymentStatus !== statusFilter) return false;
        if (!q) return true;
        const v = vehicleById.get(inv.vehicleId);
        const s = serviceById.get(inv.serviceId);
        return (
          inv.invoiceId.toLowerCase().includes(q) ||
          inv.serviceId.toLowerCase().includes(q) ||
          (v?.registrationNumber.toLowerCase().includes(q) ?? false) ||
          (v?.ownerName.toLowerCase().includes(q) ?? false) ||
          (s?.serviceType.toLowerCase().includes(q) ?? false)
        );
      })
      .sort((a, b) => b.issuedDate.localeCompare(a.issuedDate));
  }, [billing, statusFilter, query, vehicleById, serviceById]);

  const totalBilled = billing.reduce((s, b) => s + b.totalAmount, 0);
  const totalCollected = billing
    .filter((b) => b.paymentStatus === 'Paid')
    .reduce((s, b) => s + b.totalAmount, 0);
  const totalPending = billing
    .filter((b) => b.paymentStatus === 'Pending')
    .reduce((s, b) => s + b.totalAmount, 0);
  const totalOverdue = billing
    .filter((b) => b.paymentStatus === 'Overdue')
    .reduce((s, b) => s + b.totalAmount, 0);

  function openPaymentModal(inv: BillingRecord) {
    setEditingInvoice(inv);
    setPaymentStatus(inv.paymentStatus === 'Paid' ? 'Paid' : 'Paid');
    setPaymentMethod(inv.paymentMethod !== 'Unpaid' ? inv.paymentMethod : 'UPI');
    setTaxRate(String(inv.taxRate));
  }

  async function handleSavePayment(e: React.FormEvent) {
    e.preventDefault();
    if (!editingInvoice) return;
    setSaving(true);
    try {
      await onUpdateBilling(editingInvoice.invoiceId, {
        paymentStatus,
        paymentMethod: paymentStatus === 'Paid' ? paymentMethod : 'Unpaid',
        taxRate: Number.parseFloat(taxRate) || 0,
      });
      setEditingInvoice(null);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-5">
      {/* Billing KPI Strip */}
      <section className="grid grid-cols-1 divide-y divide-slate-200 rounded-lg border border-slate-200 bg-white sm:grid-cols-2 sm:divide-y-0 lg:grid-cols-4 lg:divide-x">
        <div className="p-5">
          <p className="text-xs font-medium text-slate-500">Total Billed (Incl. Tax)</p>
          <p className="mt-1.5 font-mono text-2xl font-semibold text-slate-900 tabular-nums">
            {formatCurrency(totalBilled)}
          </p>
          <p className="mt-1 text-xs text-slate-500 tabular-nums">
            {billing.length} invoices issued
          </p>
        </div>
        <div className="p-5 sm:border-l sm:border-slate-200 lg:border-l-0">
          <p className="text-xs font-medium text-slate-500">Collected</p>
          <p className="mt-1.5 font-mono text-2xl font-semibold text-emerald-700 tabular-nums">
            {formatCurrency(totalCollected)}
          </p>
          <p className="mt-1 text-xs text-slate-500 tabular-nums">
            {billing.filter((b) => b.paymentStatus === 'Paid').length} paid invoices
          </p>
        </div>
        <div className="p-5 sm:border-t sm:border-slate-200 lg:border-t-0">
          <p className="text-xs font-medium text-slate-500">Pending Payment</p>
          <p className="mt-1.5 font-mono text-2xl font-semibold text-amber-700 tabular-nums">
            {formatCurrency(totalPending)}
          </p>
          <p className="mt-1 text-xs text-slate-500 tabular-nums">
            {billing.filter((b) => b.paymentStatus === 'Pending').length} awaiting payment
          </p>
        </div>
        <div className="p-5 sm:border-l sm:border-t sm:border-slate-200 lg:border-l-0 lg:border-t-0">
          <p className="text-xs font-medium text-slate-500">Overdue Balance</p>
          <p className="mt-1.5 font-mono text-2xl font-semibold text-red-700 tabular-nums">
            {formatCurrency(totalOverdue)}
          </p>
          <p className="mt-1 text-xs text-slate-500 tabular-nums">
            {billing.filter((b) => b.paymentStatus === 'Overdue').length} overdue invoices
          </p>
        </div>
      </section>

      {/* Filter Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-1 flex-wrap items-center gap-2.5">
          <div className="relative flex-1 min-w-[220px] max-w-sm">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search invoice ID, reg no., or owner..."
              className="w-full rounded-md border border-slate-300 bg-white py-2 pl-9 pr-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-700/15"
            />
          </div>
          <div className="inline-flex items-center gap-1 rounded-md bg-slate-100 p-1">
            {(['ALL', ...PAYMENT_STATUSES] as const).map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setStatusFilter(st)}
                className={`rounded px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  statusFilter === st
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {st === 'ALL' ? 'All' : st}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Invoices Table */}
      <div className="overflow-hidden rounded-lg border border-slate-200 bg-white">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-medium text-slate-500">
                <th className="py-2.5 pl-5 pr-3">Invoice</th>
                <th className="px-3 py-2.5">Vehicle & Owner</th>
                <th className="px-3 py-2.5">Service</th>
                <th className="px-3 py-2.5">Issued</th>
                <th className="px-3 py-2.5 text-right">Subtotal</th>
                <th className="px-3 py-2.5 text-right">Tax</th>
                <th className="px-3 py-2.5 text-right">Total</th>
                <th className="px-3 py-2.5">Status</th>
                <th className="py-2.5 pl-3 pr-5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {filteredInvoices.length === 0 ? (
                <tr>
                  <td colSpan={9} className="py-12 text-center">
                    <Receipt className="mx-auto h-6 w-6 text-slate-300" />
                    <p className="mt-2 text-sm font-medium text-slate-700">
                      No matching invoices
                    </p>
                  </td>
                </tr>
              ) : (
                filteredInvoices.map((inv) => {
                  const vehicle = vehicleById.get(inv.vehicleId);
                  const service = serviceById.get(inv.serviceId);
                  return (
                    <tr
                      key={inv.invoiceId}
                      className="h-11 hover:bg-slate-50/80 transition-colors"
                    >
                      <td className="py-2.5 pl-5 pr-3 whitespace-nowrap">
                        <div className="font-mono text-xs font-medium text-slate-900">
                          {inv.invoiceId}
                        </div>
                        <div className="font-mono text-[11px] text-slate-500">
                          {inv.serviceId}
                        </div>
                      </td>
                      <td className="px-3 py-2.5 whitespace-nowrap">
                        <div className="font-medium text-slate-900">
                          {vehicle?.ownerName ?? '—'}
                        </div>
                        <div className="font-mono text-[11px] text-slate-500">
                          {vehicle?.registrationNumber ?? inv.vehicleId}
                        </div>
                      </td>
                      <td className="px-3 py-2.5 text-slate-700 whitespace-nowrap">
                        {service?.serviceType ?? 'Service'}
                      </td>
                      <td className="px-3 py-2.5 font-mono text-xs text-slate-600 whitespace-nowrap tabular-nums">
                        {formatDate(inv.issuedDate)}
                      </td>
                      <td className="px-3 py-2.5 text-right font-mono text-xs text-slate-600 tabular-nums whitespace-nowrap">
                        {formatCurrency(inv.subtotal)}
                      </td>
                      <td className="px-3 py-2.5 text-right font-mono text-xs text-slate-500 tabular-nums whitespace-nowrap">
                        {inv.taxRate}%
                      </td>
                      <td className="px-3 py-2.5 text-right font-mono text-xs font-semibold text-slate-900 tabular-nums whitespace-nowrap">
                        {formatCurrency(inv.totalAmount)}
                      </td>
                      <td className="px-3 py-2.5 whitespace-nowrap">
                        <div>
                          <PaymentStatusText status={inv.paymentStatus} />
                          <div className="text-[11px] text-slate-500">
                            {inv.paymentMethod}
                          </div>
                        </div>
                      </td>
                      <td className="py-2.5 pl-3 pr-5 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => openPaymentModal(inv)}
                            className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:border-blue-300 hover:text-blue-700 transition-colors"
                          >
                            <Check className="h-3 w-3" />
                            {inv.paymentStatus === 'Paid' ? 'Update' : 'Record Pay'}
                          </button>
                          <button
                            type="button"
                            onClick={() => setViewingInvoice(inv)}
                            title="View printable invoice"
                            aria-label={`View invoice ${inv.invoiceId}`}
                            className="rounded p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900"
                          >
                            <Printer className="h-3.5 w-3.5" />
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

      {/* Update Payment Modal */}
      <Modal
        open={Boolean(editingInvoice)}
        onClose={() => setEditingInvoice(null)}
        title={`Update Invoice ${editingInvoice?.invoiceId ?? ''}`}
        subtitle="Changes are persisted to billing.json immediately."
        widthClass="max-w-md"
      >
        {editingInvoice && (
          <form onSubmit={handleSavePayment} className="space-y-4">
            <div className="rounded-md bg-slate-50 p-3 text-xs text-slate-600 flex justify-between">
              <span>Service Subtotal</span>
              <span className="font-mono font-semibold text-slate-900 tabular-nums">
                {formatCurrency(editingInvoice.subtotal)}
              </span>
            </div>

            <div>
              <label htmlFor="inv-status" className={labelClass}>
                Payment Status
              </label>
              <select
                id="inv-status"
                value={paymentStatus}
                onChange={(e) => setPaymentStatus(e.target.value as PaymentStatus)}
                className={inputClass}
              >
                {PAYMENT_STATUSES.map((st) => (
                  <option key={st} value={st}>
                    {st}
                  </option>
                ))}
              </select>
            </div>

            {paymentStatus === 'Paid' && (
              <div>
                <label htmlFor="inv-method" className={labelClass}>
                  Payment Method
                </label>
                <select
                  id="inv-method"
                  value={paymentMethod}
                  onChange={(e) => setPaymentMethod(e.target.value as PaymentMethod)}
                  className={inputClass}
                >
                  {PAYMENT_METHODS.filter((m) => m !== 'Unpaid').map((m) => (
                    <option key={m} value={m}>
                      {m}
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div>
              <label htmlFor="inv-tax" className={labelClass}>
                Tax Rate (%)
              </label>
              <input
                id="inv-tax"
                type="number"
                min="0"
                max="50"
                step="0.5"
                value={taxRate}
                onChange={(e) => setTaxRate(e.target.value)}
                className={`${inputClass} tabular-nums`}
              />
            </div>

            <div className="rounded-md border border-slate-200 px-3 py-2.5 flex justify-between text-sm">
              <span className="font-medium text-slate-700">Calculated Total</span>
              <span className="font-mono font-semibold text-slate-900 tabular-nums">
                {formatCurrency(
                  editingInvoice.subtotal +
                    Math.round(
                      (editingInvoice.subtotal * (Number.parseFloat(taxRate) || 0)) / 100
                    )
                )}
              </span>
            </div>

            <div className="flex justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setEditingInvoice(null)}
                className="rounded-md border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="rounded-md bg-blue-700 px-4 py-2 text-sm font-medium text-white hover:bg-blue-800 disabled:opacity-60"
              >
                {saving ? 'Saving...' : 'Save Payment'}
              </button>
            </div>
          </form>
        )}
      </Modal>

      {/* Invoice Preview & Print Modal */}
      <Modal
        open={Boolean(viewingInvoice)}
        onClose={() => setViewingInvoice(null)}
        title={`Invoice ${viewingInvoice?.invoiceId ?? ''}`}
        subtitle="Printable service center receipt"
        widthClass="max-w-xl"
      >
        {viewingInvoice && (() => {
          const vehicle = vehicleById.get(viewingInvoice.vehicleId);
          const service = serviceById.get(viewingInvoice.serviceId);
          return (
            <div className="space-y-5">
              <div className="flex items-start justify-between border-b border-slate-200 pb-4">
                <div>
                  <h3 className="text-lg font-bold text-slate-900">AutoCare</h3>
                  <p className="text-xs text-slate-500">
                    Vehicle Service & Maintenance Center
                  </p>
                </div>
                <div className="text-right text-xs text-slate-600 tabular-nums">
                  <div className="font-mono font-semibold text-slate-900">
                    {viewingInvoice.invoiceId}
                  </div>
                  <div>Issued: {formatDate(viewingInvoice.issuedDate)}</div>
                  <div>Status: {viewingInvoice.paymentStatus}</div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4 text-xs">
                <div>
                  <p className="text-slate-500">Billed To</p>
                  <p className="mt-0.5 text-sm font-semibold text-slate-900">
                    {vehicle?.ownerName ?? '—'}
                  </p>
                  {vehicle?.ownerPhone && (
                    <p className="text-slate-600">{vehicle.ownerPhone}</p>
                  )}
                  {vehicle?.ownerEmail && (
                    <p className="text-slate-600">{vehicle.ownerEmail}</p>
                  )}
                </div>
                <div className="text-right">
                  <p className="text-slate-500">Vehicle</p>
                  <p className="mt-0.5 text-sm font-semibold text-slate-900">
                    {vehicle ? `${vehicle.brand} ${vehicle.model}` : viewingInvoice.vehicleId}
                  </p>
                  <p className="font-mono text-slate-600">
                    {vehicle?.registrationNumber ?? '—'}
                  </p>
                </div>
              </div>

              <div className="overflow-hidden rounded-md border border-slate-200">
                <table className="w-full text-left border-collapse text-sm">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50 text-xs text-slate-500">
                      <th className="px-4 py-2 font-medium">Description</th>
                      <th className="px-4 py-2 font-medium text-right">Amount</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr>
                      <td className="px-4 py-3">
                        <div className="font-medium text-slate-900">
                          {service?.serviceType ?? 'Vehicle Maintenance Service'}
                        </div>
                        <div className="text-xs text-slate-500">
                          Service ID: {viewingInvoice.serviceId}
                          {service?.notes ? ` · ${service.notes}` : ''}
                        </div>
                      </td>
                      <td className="px-4 py-3 text-right font-mono tabular-nums">
                        {formatCurrency(viewingInvoice.subtotal)}
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>

              <div className="ml-auto max-w-xs space-y-1.5 text-sm tabular-nums">
                <div className="flex justify-between text-slate-600">
                  <span>Subtotal</span>
                  <span className="font-mono">{formatCurrency(viewingInvoice.subtotal)}</span>
                </div>
                <div className="flex justify-between text-slate-600">
                  <span>Tax ({viewingInvoice.taxRate}%)</span>
                  <span className="font-mono">{formatCurrency(viewingInvoice.taxAmount)}</span>
                </div>
                <div className="flex justify-between border-t border-slate-200 pt-2 text-base font-semibold text-slate-900">
                  <span>Total Amount</span>
                  <span className="font-mono">{formatCurrency(viewingInvoice.totalAmount)}</span>
                </div>
              </div>

              <div className="flex justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="inline-flex items-center gap-1.5 rounded-md bg-blue-700 px-4 py-2 text-sm font-medium text-white hover:bg-blue-800"
                >
                  <Printer className="h-4 w-4" />
                  Print Receipt
                </button>
              </div>
            </div>
          );
        })()}
      </Modal>
    </div>
  );
}
