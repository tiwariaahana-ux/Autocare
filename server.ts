import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { SEED_BILLING, SEED_SERVICES, SEED_VEHICLES } from './src/data/seedData.ts';
import { parseVehiclesCsv, vehiclesToCsv } from './src/lib/csvJson.ts';
import type {
  AppDataPayload,
  BillingRecord,
  FileInfo,
  ServiceRecord,
  Vehicle,
} from './src/types.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const DATA_DIR = path.resolve(__dirname, 'data');
const VEHICLES_CSV_PATH = path.join(DATA_DIR, 'vehicles.csv');
const SERVICES_JSON_PATH = path.join(DATA_DIR, 'services.json');
const BILLING_JSON_PATH = path.join(DATA_DIR, 'billing.json');

function ensureDataFiles(): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(VEHICLES_CSV_PATH)) {
    fs.writeFileSync(VEHICLES_CSV_PATH, vehiclesToCsv(SEED_VEHICLES), 'utf-8');
  }
  if (!fs.existsSync(SERVICES_JSON_PATH)) {
    fs.writeFileSync(SERVICES_JSON_PATH, JSON.stringify(SEED_SERVICES, null, 2), 'utf-8');
  }
  if (!fs.existsSync(BILLING_JSON_PATH)) {
    fs.writeFileSync(BILLING_JSON_PATH, JSON.stringify(SEED_BILLING, null, 2), 'utf-8');
  }
}

function readVehicles(): Vehicle[] {
  ensureDataFiles();
  const content = fs.readFileSync(VEHICLES_CSV_PATH, 'utf-8');
  try {
    return parseVehiclesCsv(content);
  } catch {
    return [];
  }
}

function writeVehicles(vehicles: Vehicle[]): void {
  ensureDataFiles();
  fs.writeFileSync(VEHICLES_CSV_PATH, vehiclesToCsv(vehicles), 'utf-8');
}

function readServices(): ServiceRecord[] {
  ensureDataFiles();
  try {
    const content = fs.readFileSync(SERVICES_JSON_PATH, 'utf-8');
    const parsed = JSON.parse(content);
    return Array.isArray(parsed) ? (parsed as ServiceRecord[]) : [];
  } catch {
    return [];
  }
}

function writeServices(services: ServiceRecord[]): void {
  ensureDataFiles();
  fs.writeFileSync(SERVICES_JSON_PATH, JSON.stringify(services, null, 2), 'utf-8');
}

function readBilling(): BillingRecord[] {
  ensureDataFiles();
  try {
    const content = fs.readFileSync(BILLING_JSON_PATH, 'utf-8');
    const parsed = JSON.parse(content);
    return Array.isArray(parsed) ? (parsed as BillingRecord[]) : [];
  } catch {
    return [];
  }
}

function writeBilling(billing: BillingRecord[]): void {
  ensureDataFiles();
  fs.writeFileSync(BILLING_JSON_PATH, JSON.stringify(billing, null, 2), 'utf-8');
}

function buildFileInfo(filePath: string, name: string, recordCount: number): FileInfo {
  const stats = fs.statSync(filePath);
  return {
    name,
    bytes: stats.size,
    updatedAt: stats.mtime.toISOString(),
    recordCount,
  };
}

function buildPayload(): AppDataPayload {
  const vehicles = readVehicles();
  const services = readServices();
  const billing = readBilling();
  return {
    vehicles,
    services,
    billing,
    filesInfo: {
      vehiclesCsv: buildFileInfo(VEHICLES_CSV_PATH, 'vehicles.csv', vehicles.length),
      servicesJson: buildFileInfo(SERVICES_JSON_PATH, 'services.json', services.length),
      billingJson: buildFileInfo(BILLING_JSON_PATH, 'billing.json', billing.length),
    },
  };
}

function createInvoiceForService(
  service: ServiceRecord,
  existingBilling: BillingRecord[],
  taxRate = 18
): BillingRecord {
  const maxNum = existingBilling.reduce((max, b) => {
    const m = b.invoiceId.match(/(\d+)$/);
    return m ? Math.max(max, Number.parseInt(m[1], 10)) : max;
  }, 3000);
  const subtotal = Math.max(0, Number(service.cost) || 0);
  const taxAmount = Math.round((subtotal * taxRate) / 100);
  return {
    invoiceId: `INV-${String(maxNum + 1).padStart(4, '0')}`,
    serviceId: service.serviceId,
    vehicleId: service.vehicleId,
    subtotal,
    taxRate,
    taxAmount,
    totalAmount: subtotal + taxAmount,
    paymentStatus: 'Pending',
    paymentMethod: 'Unpaid',
    issuedDate: service.date,
  };
}

async function startServer(): Promise<void> {
  ensureDataFiles();

  const app = express();
  app.use(express.json({ limit: '5mb' }));

  // Combined snapshot
  app.get('/api/data', (_req, res) => {
    res.json(buildPayload());
  });

  // Reset to clean sample data
  app.post('/api/data/reset-sample', (_req, res) => {
    writeVehicles(SEED_VEHICLES);
    writeServices(SEED_SERVICES);
    writeBilling(SEED_BILLING);
    res.json(buildPayload());
  });

  // Raw file preview
  app.get('/api/files/raw/:name', (req, res) => {
    const allowed: Record<string, { path: string; mime: string }> = {
      'vehicles.csv': { path: VEHICLES_CSV_PATH, mime: 'text/plain; charset=utf-8' },
      'services.json': { path: SERVICES_JSON_PATH, mime: 'text/plain; charset=utf-8' },
      'billing.json': { path: BILLING_JSON_PATH, mime: 'text/plain; charset=utf-8' },
    };
    const entry = allowed[req.params.name];
    if (!entry) {
      res.status(404).json({ error: 'Unknown data file' });
      return;
    }
    ensureDataFiles();
    res.setHeader('Content-Type', entry.mime);
    res.send(fs.readFileSync(entry.path, 'utf-8'));
  });

  // Vehicles CSV export
  app.get('/api/vehicles/export/csv', (_req, res) => {
    ensureDataFiles();
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="vehicles.csv"');
    res.send(fs.readFileSync(VEHICLES_CSV_PATH, 'utf-8'));
  });

  // Vehicles CRUD
  app.get('/api/vehicles', (_req, res) => {
    res.json(readVehicles());
  });

  app.post('/api/vehicles', (req, res) => {
    const body = req.body as Partial<Vehicle>;
    const vehicleId = String(body.vehicleId ?? '').trim().toUpperCase();
    const registrationNumber = String(body.registrationNumber ?? '').trim().toUpperCase();
    const brand = String(body.brand ?? '').trim();
    const model = String(body.model ?? '').trim();
    const ownerName = String(body.ownerName ?? '').trim();

    if (!vehicleId || !registrationNumber || !brand || !model || !ownerName) {
      res.status(400).json({
        error: 'Vehicle ID, Registration Number, Brand, Model, and Owner Name are required.',
      });
      return;
    }

    const vehicles = readVehicles();
    if (vehicles.some((v) => v.vehicleId.toUpperCase() === vehicleId)) {
      res.status(409).json({ error: `Vehicle ID "${vehicleId}" already exists.` });
      return;
    }
    if (vehicles.some((v) => v.registrationNumber.toUpperCase() === registrationNumber)) {
      res.status(409).json({
        error: `Registration number "${registrationNumber}" is already registered.`,
      });
      return;
    }

    const newVehicle: Vehicle = {
      vehicleId,
      registrationNumber,
      brand,
      model,
      ownerName,
      ownerPhone: body.ownerPhone ? String(body.ownerPhone).trim() : undefined,
      ownerEmail: body.ownerEmail ? String(body.ownerEmail).trim() : undefined,
      year:
        body.year && Number.isFinite(Number(body.year))
          ? Number(body.year)
          : undefined,
      createdAt: body.createdAt || new Date().toISOString().slice(0, 10),
    };

    vehicles.unshift(newVehicle);
    writeVehicles(vehicles);
    res.status(201).json(buildPayload());
  });

  app.put('/api/vehicles/:id', (req, res) => {
    const targetId = req.params.id;
    const body = req.body as Partial<Vehicle>;
    const vehicles = readVehicles();
    const idx = vehicles.findIndex((v) => v.vehicleId === targetId);
    if (idx === -1) {
      res.status(404).json({ error: 'Vehicle not found.' });
      return;
    }

    const registrationNumber = String(
      body.registrationNumber ?? vehicles[idx].registrationNumber
    )
      .trim()
      .toUpperCase();
    const brand = String(body.brand ?? vehicles[idx].brand).trim();
    const model = String(body.model ?? vehicles[idx].model).trim();
    const ownerName = String(body.ownerName ?? vehicles[idx].ownerName).trim();

    if (!registrationNumber || !brand || !model || !ownerName) {
      res.status(400).json({ error: 'All core vehicle fields are required.' });
      return;
    }

    if (
      vehicles.some(
        (v, i) =>
          i !== idx && v.registrationNumber.toUpperCase() === registrationNumber
      )
    ) {
      res.status(409).json({
        error: `Registration number "${registrationNumber}" belongs to another vehicle.`,
      });
      return;
    }

    vehicles[idx] = {
      ...vehicles[idx],
      registrationNumber,
      brand,
      model,
      ownerName,
      ownerPhone:
        body.ownerPhone !== undefined
          ? String(body.ownerPhone).trim() || undefined
          : vehicles[idx].ownerPhone,
      ownerEmail:
        body.ownerEmail !== undefined
          ? String(body.ownerEmail).trim() || undefined
          : vehicles[idx].ownerEmail,
      year:
        body.year !== undefined && body.year !== null && String(body.year) !== ''
          ? Number(body.year)
          : undefined,
    };

    writeVehicles(vehicles);
    res.json(buildPayload());
  });

  app.delete('/api/vehicles/:id', (req, res) => {
    const targetId = req.params.id;
    const cascade = req.query.cascade !== 'false';
    const vehicles = readVehicles();
    const exists = vehicles.some((v) => v.vehicleId === targetId);
    if (!exists) {
      res.status(404).json({ error: 'Vehicle not found.' });
      return;
    }

    writeVehicles(vehicles.filter((v) => v.vehicleId !== targetId));
    if (cascade) {
      const services = readServices().filter((s) => s.vehicleId !== targetId);
      const billing = readBilling().filter((b) => b.vehicleId !== targetId);
      writeServices(services);
      writeBilling(billing);
    }
    res.json(buildPayload());
  });

  app.post('/api/vehicles/import', (req, res) => {
    const { csvText, mode } = req.body as { csvText?: string; mode?: 'merge' | 'replace' };
    if (!csvText || typeof csvText !== 'string') {
      res.status(400).json({ error: 'Please provide valid CSV text.' });
      return;
    }
    let imported: Vehicle[];
    try {
      imported = parseVehiclesCsv(csvText);
    } catch (err) {
      res.status(400).json({
        error: err instanceof Error ? err.message : 'Failed to parse vehicles CSV.',
      });
      return;
    }
    if (imported.length === 0) {
      res.status(400).json({ error: 'No valid vehicle rows found in CSV.' });
      return;
    }

    if (mode === 'replace') {
      writeVehicles(imported);
    } else {
      const existing = readVehicles();
      const map = new Map(existing.map((v) => [v.vehicleId, v]));
      for (const v of imported) {
        map.set(v.vehicleId, v);
      }
      writeVehicles(Array.from(map.values()));
    }
    res.json({ importedCount: imported.length, data: buildPayload() });
  });

  // Services JSON export
  app.get('/api/services/export/json', (_req, res) => {
    ensureDataFiles();
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="services.json"');
    res.send(fs.readFileSync(SERVICES_JSON_PATH, 'utf-8'));
  });

  // Services CRUD
  app.get('/api/services', (_req, res) => {
    res.json(readServices());
  });

  app.post('/api/services', (req, res) => {
    const body = req.body as Partial<ServiceRecord> & { taxRate?: number };
    const serviceId = String(body.serviceId ?? '').trim().toUpperCase();
    const vehicleId = String(body.vehicleId ?? '').trim().toUpperCase();
    const serviceType = String(body.serviceType ?? '').trim();
    const date = String(body.date ?? '').trim();
    const cost = Number(body.cost);

    if (!serviceId || !vehicleId || !serviceType || !date || !Number.isFinite(cost) || cost < 0) {
      res.status(400).json({
        error: 'Service ID, Vehicle ID, Service Type, Date, and valid Cost are required.',
      });
      return;
    }

    const vehicles = readVehicles();
    if (!vehicles.some((v) => v.vehicleId === vehicleId)) {
      res.status(400).json({ error: `Vehicle "${vehicleId}" does not exist.` });
      return;
    }

    const services = readServices();
    if (services.some((s) => s.serviceId.toUpperCase() === serviceId)) {
      res.status(409).json({ error: `Service ID "${serviceId}" already exists.` });
      return;
    }

    const status = body.status || 'Scheduled';
    const nextServiceDue =
      body.nextServiceDue ||
      (() => {
        const d = new Date(`${date}T00:00:00`);
        d.setMonth(d.getMonth() + 6);
        return d.toISOString().slice(0, 10);
      })();

    const newService: ServiceRecord = {
      serviceId,
      vehicleId,
      serviceType,
      date,
      cost: Math.round(cost),
      status,
      nextServiceDue,
      odometerKm:
        body.odometerKm !== undefined && Number.isFinite(Number(body.odometerKm))
          ? Number(body.odometerKm)
          : undefined,
      timeSlot: body.timeSlot ? String(body.timeSlot).trim() : undefined,
      notes: body.notes ? String(body.notes).trim() : undefined,
    };

    services.unshift(newService);
    writeServices(services);

    // Maintain billing record automatically for non-cancelled services
    if (newService.status !== 'Cancelled') {
      const billing = readBilling();
      const invoice = createInvoiceForService(
        newService,
        billing,
        typeof body.taxRate === 'number' ? body.taxRate : 18
      );
      billing.unshift(invoice);
      writeBilling(billing);
    }

    res.status(201).json(buildPayload());
  });

  app.put('/api/services/:id', (req, res) => {
    const targetId = req.params.id;
    const body = req.body as Partial<ServiceRecord>;
    const services = readServices();
    const idx = services.findIndex((s) => s.serviceId === targetId);
    if (idx === -1) {
      res.status(404).json({ error: 'Service record not found.' });
      return;
    }

    const updated: ServiceRecord = {
      ...services[idx],
      vehicleId: body.vehicleId ? String(body.vehicleId).trim().toUpperCase() : services[idx].vehicleId,
      serviceType: body.serviceType ? String(body.serviceType).trim() : services[idx].serviceType,
      date: body.date ? String(body.date).trim() : services[idx].date,
      cost:
        body.cost !== undefined && Number.isFinite(Number(body.cost))
          ? Math.max(0, Math.round(Number(body.cost)))
          : services[idx].cost,
      status: body.status ?? services[idx].status,
      nextServiceDue: body.nextServiceDue ?? services[idx].nextServiceDue,
      odometerKm:
        body.odometerKm !== undefined
          ? body.odometerKm
            ? Number(body.odometerKm)
            : undefined
          : services[idx].odometerKm,
      timeSlot:
        body.timeSlot !== undefined
          ? String(body.timeSlot).trim() || undefined
          : services[idx].timeSlot,
      notes:
        body.notes !== undefined
          ? String(body.notes).trim() || undefined
          : services[idx].notes,
    };

    services[idx] = updated;
    writeServices(services);

    // Sync corresponding invoice amount if subtotal changed
    const billing = readBilling();
    const bIdx = billing.findIndex((b) => b.serviceId === targetId);
    if (updated.status === 'Cancelled' && bIdx !== -1 && billing[bIdx].paymentStatus !== 'Paid') {
      billing.splice(bIdx, 1);
      writeBilling(billing);
    } else if (updated.status !== 'Cancelled' && bIdx !== -1) {
      const taxRate = billing[bIdx].taxRate;
      const subtotal = updated.cost;
      const taxAmount = Math.round((subtotal * taxRate) / 100);
      billing[bIdx] = {
        ...billing[bIdx],
        vehicleId: updated.vehicleId,
        subtotal,
        taxAmount,
        totalAmount: subtotal + taxAmount,
      };
      writeBilling(billing);
    } else if (updated.status !== 'Cancelled' && bIdx === -1) {
      billing.unshift(createInvoiceForService(updated, billing));
      writeBilling(billing);
    }

    res.json(buildPayload());
  });

  app.delete('/api/services/:id', (req, res) => {
    const targetId = req.params.id;
    const services = readServices();
    if (!services.some((s) => s.serviceId === targetId)) {
      res.status(404).json({ error: 'Service record not found.' });
      return;
    }
    writeServices(services.filter((s) => s.serviceId !== targetId));
    writeBilling(readBilling().filter((b) => b.serviceId !== targetId));
    res.json(buildPayload());
  });

  app.post('/api/services/import', (req, res) => {
    const { records, mode } = req.body as {
      records?: unknown;
      mode?: 'merge' | 'replace';
    };
    if (!Array.isArray(records)) {
      res.status(400).json({ error: 'JSON file must contain an array of service records.' });
      return;
    }

    const validRecords: ServiceRecord[] = [];
    for (const item of records) {
      if (!item || typeof item !== 'object') continue;
      const rec = item as Partial<ServiceRecord>;
      const serviceId = String(rec.serviceId ?? '').trim();
      const vehicleId = String(rec.vehicleId ?? '').trim();
      const serviceType = String(rec.serviceType ?? '').trim();
      const date = String(rec.date ?? '').trim();
      const cost = Number(rec.cost);
      if (!serviceId || !vehicleId || !serviceType || !date || !Number.isFinite(cost)) {
        continue;
      }
      const nextDue =
        rec.nextServiceDue ||
        (() => {
          const d = new Date(`${date}T00:00:00`);
          d.setMonth(d.getMonth() + 6);
          return d.toISOString().slice(0, 10);
        })();
      validRecords.push({
        serviceId,
        vehicleId,
        serviceType,
        date,
        cost: Math.max(0, Math.round(cost)),
        status: rec.status || 'Completed',
        nextServiceDue: nextDue,
        odometerKm:
          typeof rec.odometerKm === 'number' ? rec.odometerKm : undefined,
        timeSlot: rec.timeSlot ? String(rec.timeSlot) : undefined,
        notes: rec.notes ? String(rec.notes) : undefined,
      });
    }

    if (validRecords.length === 0) {
      res.status(400).json({ error: 'No valid service records found in JSON.' });
      return;
    }

    let nextServices: ServiceRecord[];
    if (mode === 'replace') {
      nextServices = validRecords;
    } else {
      const existing = readServices();
      const map = new Map(existing.map((s) => [s.serviceId, s]));
      for (const s of validRecords) {
        map.set(s.serviceId, s);
      }
      nextServices = Array.from(map.values()).sort((a, b) => b.date.localeCompare(a.date));
    }
    writeServices(nextServices);

    // Ensure invoices exist for imported non-cancelled records
    const billing = mode === 'replace' ? [] : readBilling();
    const existingServiceIds = new Set(billing.map((b) => b.serviceId));
    for (const s of nextServices) {
      if (s.status !== 'Cancelled' && !existingServiceIds.has(s.serviceId)) {
        billing.push(createInvoiceForService(s, billing));
        existingServiceIds.add(s.serviceId);
      }
    }
    writeBilling(billing);

    res.json({ importedCount: validRecords.length, data: buildPayload() });
  });

  // Billing export & CRUD
  app.get('/api/billing/export/json', (_req, res) => {
    ensureDataFiles();
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="billing.json"');
    res.send(fs.readFileSync(BILLING_JSON_PATH, 'utf-8'));
  });

  app.get('/api/billing', (_req, res) => {
    res.json(readBilling());
  });

  app.put('/api/billing/:invoiceId', (req, res) => {
    const targetId = req.params.invoiceId;
    const body = req.body as Partial<BillingRecord>;
    const billing = readBilling();
    const idx = billing.findIndex((b) => b.invoiceId === targetId);
    if (idx === -1) {
      res.status(404).json({ error: 'Invoice not found.' });
      return;
    }

    const subtotal =
      body.subtotal !== undefined && Number.isFinite(Number(body.subtotal))
        ? Math.max(0, Math.round(Number(body.subtotal)))
        : billing[idx].subtotal;
    const taxRate =
      body.taxRate !== undefined && Number.isFinite(Number(body.taxRate))
        ? Math.max(0, Math.min(50, Number(body.taxRate)))
        : billing[idx].taxRate;
    const taxAmount = Math.round((subtotal * taxRate) / 100);
    const totalAmount = subtotal + taxAmount;
    const paymentStatus = body.paymentStatus ?? billing[idx].paymentStatus;
    const paymentMethod =
      paymentStatus === 'Paid'
        ? body.paymentMethod && body.paymentMethod !== 'Unpaid'
          ? body.paymentMethod
          : billing[idx].paymentMethod !== 'Unpaid'
          ? billing[idx].paymentMethod
          : 'UPI'
        : 'Unpaid';
    const paidDate =
      paymentStatus === 'Paid'
        ? body.paidDate || billing[idx].paidDate || new Date().toISOString().slice(0, 10)
        : undefined;

    billing[idx] = {
      ...billing[idx],
      subtotal,
      taxRate,
      taxAmount,
      totalAmount,
      paymentStatus,
      paymentMethod,
      paidDate,
    };

    writeBilling(billing);
    res.json(buildPayload());
  });

  const isProd = process.env.NODE_ENV === 'production';
  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  const port = Number(process.env.PORT) || 3000;
  app.listen(port, '0.0.0.0', () => {
    console.log(`AutoCare server running at http://localhost:${port}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start AutoCare server:', err);
  process.exit(1);
});
