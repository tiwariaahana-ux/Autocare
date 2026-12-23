import { useEffect, useState } from 'react';
import { addMonthsToDate, nextSuggestedId } from '../lib/analytics.ts';
import {
  SERVICE_STATUSES,
  SERVICE_TYPES,
  type ServiceRecord,
  type ServiceStatus,
  type Vehicle,
} from '../types.ts';
import { inputClass, labelClass, Modal } from './ui.tsx';

interface ServiceModalProps {
  open: boolean;
  onClose: () => void;
  vehicles: Vehicle[];
  existingServiceIds: string[];
  initialVehicleId?: string;
  initialScheduleMode?: boolean;
  editingService?: ServiceRecord | null;
  onSave: (payload: ServiceRecord & { taxRate?: number }, isEdit: boolean) => Promise<void>;
}

export function ServiceModal({
  open,
  onClose,
  vehicles,
  existingServiceIds,
  initialVehicleId,
  initialScheduleMode = false,
  editingService,
  onSave,
}: ServiceModalProps) {
  const [serviceId, setServiceId] = useState('');
  const [vehicleId, setVehicleId] = useState('');
  const [serviceType, setServiceType] = useState<string>(SERVICE_TYPES[0]);
  const [customType, setCustomType] = useState('');
  const [date, setDate] = useState('');
  const [nextServiceDue, setNextServiceDue] = useState('');
  const [cost, setCost] = useState('');
  const [status, setStatus] = useState<ServiceStatus>('Completed');
  const [odometerKm, setOdometerKm] = useState('');
  const [timeSlot, setTimeSlot] = useState('');
  const [notes, setNotes] = useState('');
  const [taxRate, setTaxRate] = useState('18');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open) return;
    setError('');
    if (editingService) {
      setServiceId(editingService.serviceId);
      setVehicleId(editingService.vehicleId);
      if ((SERVICE_TYPES as string[]).includes(editingService.serviceType)) {
        setServiceType(editingService.serviceType);
        setCustomType('');
      } else {
        setServiceType('__CUSTOM__');
        setCustomType(editingService.serviceType);
      }
      setDate(editingService.date);
      setNextServiceDue(editingService.nextServiceDue);
      setCost(String(editingService.cost));
      setStatus(editingService.status);
      setOdometerKm(editingService.odometerKm ? String(editingService.odometerKm) : '');
      setTimeSlot(editingService.timeSlot ?? '');
      setNotes(editingService.notes ?? '');
      setTaxRate('18');
    } else {
      const today = new Date().toISOString().slice(0, 10);
      const defaultDate = initialScheduleMode
        ? addMonthsToDate(today, 0)
        : today;
      setServiceId(nextSuggestedId('SRV', existingServiceIds, 2001));
      setVehicleId(initialVehicleId || vehicles[0]?.vehicleId || '');
      setServiceType(SERVICE_TYPES[0]);
      setCustomType('');
      setDate(defaultDate);
      setNextServiceDue(addMonthsToDate(defaultDate, 6));
      setCost(initialScheduleMode ? '4500' : '');
      setStatus(initialScheduleMode ? 'Scheduled' : 'Completed');
      setOdometerKm('');
      setTimeSlot(initialScheduleMode ? '10:30 AM' : '');
      setNotes('');
      setTaxRate('18');
    }
  }, [open, editingService, initialVehicleId, initialScheduleMode, existingServiceIds, vehicles]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    const resolvedType = serviceType === '__CUSTOM__' ? customType.trim() : serviceType;
    const costNum = Number(cost);

    if (!serviceId.trim() || !vehicleId || !resolvedType || !date) {
      setError('Service ID, Vehicle, Service Type, and Date are required.');
      return;
    }
    if (!Number.isFinite(costNum) || costNum < 0 || cost === '') {
      setError('Please enter a valid non-negative service cost.');
      return;
    }

    setSubmitting(true);
    try {
      await onSave(
        {
          serviceId: serviceId.trim().toUpperCase(),
          vehicleId,
          serviceType: resolvedType,
          date,
          cost: Math.round(costNum),
          status,
          nextServiceDue: nextServiceDue || addMonthsToDate(date, 6),
          odometerKm: odometerKm.trim() ? Number.parseInt(odometerKm.trim(), 10) : undefined,
          timeSlot: timeSlot.trim() || undefined,
          notes: notes.trim() || undefined,
          taxRate: Number.parseFloat(taxRate) || 18,
        },
        Boolean(editingService)
      );
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save service record.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={
        editingService
          ? `Edit Service ${editingService.serviceId}`
          : initialScheduleMode
          ? 'Schedule Service Appointment'
          : 'Add Service Record'
      }
      subtitle="Records are saved to services.json and linked with billing.json automatically."
      widthClass="max-w-xl"
    >
      {vehicles.length === 0 ? (
        <p className="py-6 text-sm text-slate-600">
          Please register at least one vehicle before logging a service record.
        </p>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4">
          {error && (
            <div className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
              {error}
            </div>
          )}

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="srv-id" className={labelClass}>
                Service ID *
              </label>
              <input
                id="srv-id"
                type="text"
                disabled={Boolean(editingService)}
                value={serviceId}
                onChange={(e) => setServiceId(e.target.value)}
                className={`${inputClass} font-mono uppercase disabled:bg-slate-50 disabled:text-slate-500`}
              />
            </div>

            <div>
              <label htmlFor="srv-vehicle" className={labelClass}>
                Vehicle *
              </label>
              <select
                id="srv-vehicle"
                value={vehicleId}
                onChange={(e) => setVehicleId(e.target.value)}
                className={inputClass}
              >
                {vehicles.map((v) => (
                  <option key={v.vehicleId} value={v.vehicleId}>
                    {v.registrationNumber} — {v.brand} {v.model} ({v.ownerName})
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="srv-type" className={labelClass}>
                Service Type *
              </label>
              <select
                id="srv-type"
                value={serviceType}
                onChange={(e) => setServiceType(e.target.value)}
                className={inputClass}
              >
                {SERVICE_TYPES.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
                <option value="__CUSTOM__">Custom service type...</option>
              </select>
            </div>

            <div>
              <label htmlFor="srv-status" className={labelClass}>
                Status *
              </label>
              <select
                id="srv-status"
                value={status}
                onChange={(e) => setStatus(e.target.value as ServiceStatus)}
                className={inputClass}
              >
                {SERVICE_STATUSES.map((st) => (
                  <option key={st} value={st}>
                    {st}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {serviceType === '__CUSTOM__' && (
            <div>
              <label htmlFor="srv-custom-type" className={labelClass}>
                Custom Service Description *
              </label>
              <input
                id="srv-custom-type"
                type="text"
                value={customType}
                onChange={(e) => setCustomType(e.target.value)}
                placeholder="e.g., Clutch Plate Overhaul"
                className={inputClass}
              />
            </div>
          )}

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <label htmlFor="srv-date" className={labelClass}>
                Service Date *
              </label>
              <input
                id="srv-date"
                type="date"
                value={date}
                onChange={(e) => {
                  setDate(e.target.value);
                  if (e.target.value) {
                    setNextServiceDue(addMonthsToDate(e.target.value, 6));
                  }
                }}
                className={`${inputClass} tabular-nums`}
              />
            </div>

            <div>
              <label htmlFor="srv-next-due" className={labelClass}>
                Next Due Date
              </label>
              <input
                id="srv-next-due"
                type="date"
                value={nextServiceDue}
                onChange={(e) => setNextServiceDue(e.target.value)}
                className={`${inputClass} tabular-nums`}
              />
            </div>

            <div>
              <label htmlFor="srv-cost" className={labelClass}>
                Cost (INR) *
              </label>
              <input
                id="srv-cost"
                type="number"
                min="0"
                step="50"
                value={cost}
                onChange={(e) => setCost(e.target.value)}
                placeholder="5500"
                className={`${inputClass} font-mono tabular-nums`}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <label htmlFor="srv-odo" className={labelClass}>
                Odometer (km)
              </label>
              <input
                id="srv-odo"
                type="number"
                min="0"
                value={odometerKm}
                onChange={(e) => setOdometerKm(e.target.value)}
                placeholder="32000"
                className={`${inputClass} font-mono tabular-nums`}
              />
            </div>

            <div>
              <label htmlFor="srv-slot" className={labelClass}>
                Appointment Slot
              </label>
              <input
                id="srv-slot"
                type="text"
                value={timeSlot}
                onChange={(e) => setTimeSlot(e.target.value)}
                placeholder="10:30 AM"
                className={inputClass}
              />
            </div>

            {!editingService && (
              <div>
                <label htmlFor="srv-tax" className={labelClass}>
                  Invoice Tax (%)
                </label>
                <input
                  id="srv-tax"
                  type="number"
                  min="0"
                  max="50"
                  step="0.5"
                  value={taxRate}
                  onChange={(e) => setTaxRate(e.target.value)}
                  className={`${inputClass} font-mono tabular-nums`}
                />
              </div>
            )}
          </div>

          <div>
            <label htmlFor="srv-notes" className={labelClass}>
              Technician Notes
            </label>
            <textarea
              id="srv-notes"
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Replaced filters, checked brake pads, fluid top-up..."
              className={inputClass}
            />
          </div>

          <div className="flex items-center justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={onClose}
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
                : editingService
                ? 'Update Service'
                : initialScheduleMode
                ? 'Book Appointment'
                : 'Save Service Record'}
            </button>
          </div>
        </form>
      )}
    </Modal>
  );
}
