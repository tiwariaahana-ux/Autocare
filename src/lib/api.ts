import type {
  AppDataPayload,
  BillingRecord,
  ServiceRecord,
  Vehicle,
} from '../types.ts';

async function request<T>(url: string, options?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    headers: { 'Content-Type': 'application/json' },
    ...options,
  });
  if (!res.ok) {
    let message = `Request failed (${res.status})`;
    try {
      const body = (await res.json()) as { error?: string };
      if (body?.error) message = body.error;
    } catch {
      // ignore non-json error body
    }
    throw new Error(message);
  }
  return (await res.json()) as T;
}

export const api = {
  fetchAll: (): Promise<AppDataPayload> => request('/api/data'),

  resetSample: (): Promise<AppDataPayload> =>
    request('/api/data/reset-sample', { method: 'POST' }),

  fetchRawFile: async (name: 'vehicles.csv' | 'services.json' | 'billing.json'): Promise<string> => {
    const res = await fetch(`/api/files/raw/${encodeURIComponent(name)}`);
    if (!res.ok) throw new Error('Unable to load raw file preview.');
    return res.text();
  },

  createVehicle: (payload: Omit<Vehicle, 'createdAt'> & { createdAt?: string }): Promise<AppDataPayload> =>
    request('/api/vehicles', { method: 'POST', body: JSON.stringify(payload) }),

  updateVehicle: (vehicleId: string, payload: Partial<Vehicle>): Promise<AppDataPayload> =>
    request(`/api/vehicles/${encodeURIComponent(vehicleId)}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),

  deleteVehicle: (vehicleId: string, cascade = true): Promise<AppDataPayload> =>
    request(`/api/vehicles/${encodeURIComponent(vehicleId)}?cascade=${cascade}`, {
      method: 'DELETE',
    }),

  importVehiclesCsv: (
    csvText: string,
    mode: 'merge' | 'replace'
  ): Promise<{ importedCount: number; data: AppDataPayload }> =>
    request('/api/vehicles/import', {
      method: 'POST',
      body: JSON.stringify({ csvText, mode }),
    }),

  createService: (payload: ServiceRecord & { taxRate?: number }): Promise<AppDataPayload> =>
    request('/api/services', { method: 'POST', body: JSON.stringify(payload) }),

  updateService: (serviceId: string, payload: Partial<ServiceRecord>): Promise<AppDataPayload> =>
    request(`/api/services/${encodeURIComponent(serviceId)}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),

  deleteService: (serviceId: string): Promise<AppDataPayload> =>
    request(`/api/services/${encodeURIComponent(serviceId)}`, {
      method: 'DELETE',
    }),

  importServicesJson: (
    records: unknown,
    mode: 'merge' | 'replace'
  ): Promise<{ importedCount: number; data: AppDataPayload }> =>
    request('/api/services/import', {
      method: 'POST',
      body: JSON.stringify({ records, mode }),
    }),

  updateBilling: (invoiceId: string, payload: Partial<BillingRecord>): Promise<AppDataPayload> =>
    request(`/api/billing/${encodeURIComponent(invoiceId)}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),
};
