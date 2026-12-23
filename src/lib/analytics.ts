import type {
  BillingRecord,
  ServiceRecord,
  Vehicle,
  VehicleDueItem,
} from '../types.ts';

export function formatCurrency(amount: number): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(Math.round(amount));
}

export function formatNumber(value: number): string {
  return new Intl.NumberFormat('en-IN').format(value);
}

export function formatDate(dateStr?: string): string {
  if (!dateStr) return '—';
  const parsed = new Date(`${dateStr}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) return dateStr;
  return parsed.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

export function formatMonthLabel(ym: string): string {
  const [y, m] = ym.split('-');
  const parsed = new Date(Number(y), Number(m) - 1, 1);
  if (Number.isNaN(parsed.getTime())) return ym;
  return parsed.toLocaleDateString('en-IN', { month: 'short', year: 'numeric' });
}

export function addMonthsToDate(dateStr: string, months: number): string {
  const d = new Date(`${dateStr}T00:00:00`);
  if (Number.isNaN(d.getTime())) return dateStr;
  d.setMonth(d.getMonth() + months);
  return d.toISOString().slice(0, 10);
}

export function daysBetweenFromToday(targetDateStr: string): number {
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const target = new Date(`${targetDateStr}T00:00:00`);
  const diffMs = target.getTime() - today.getTime();
  return Math.round(diffMs / (1000 * 60 * 60 * 24));
}

export function nextSuggestedId(prefix: string, existingIds: string[], start = 101): string {
  let maxNum = start - 1;
  for (const id of existingIds) {
    const match = id.match(/(\d+)$/);
    if (match) {
      const n = Number.parseInt(match[1], 10);
      if (n > maxNum) maxNum = n;
    }
  }
  return `${prefix}-${maxNum + 1}`;
}

export interface VehicleCostSummary {
  totalCost: number;
  serviceCount: number;
  completedCount: number;
  lastService?: ServiceRecord;
  upcomingService?: ServiceRecord;
}

export function computeVehicleCostMap(
  services: ServiceRecord[]
): Map<string, VehicleCostSummary> {
  const map = new Map<string, VehicleCostSummary>();
  for (const srv of services) {
    const entry = map.get(srv.vehicleId) ?? {
      totalCost: 0,
      serviceCount: 0,
      completedCount: 0,
    };
    if (srv.status !== 'Cancelled') {
      entry.totalCost += srv.cost;
      entry.serviceCount += 1;
    }
    if (srv.status === 'Completed') {
      entry.completedCount += 1;
      if (!entry.lastService || srv.date > entry.lastService.date) {
        entry.lastService = srv;
      }
    }
    if (srv.status === 'Scheduled' || srv.status === 'In Progress') {
      if (!entry.upcomingService || srv.date < entry.upcomingService.date) {
        entry.upcomingService = srv;
      }
    }
    map.set(srv.vehicleId, entry);
  }
  return map;
}

export function computeDueForServiceList(
  vehicles: Vehicle[],
  services: ServiceRecord[]
): VehicleDueItem[] {
  const costMap = computeVehicleCostMap(services);
  const items: VehicleDueItem[] = vehicles.map((vehicle) => {
    const summary = costMap.get(vehicle.vehicleId);
    const lastService = summary?.lastService;
    if (!lastService) {
      return {
        vehicle,
        lastService: undefined,
        nextDueDate: undefined,
        daysUntilDue: null,
        dueCategory: 'Never Serviced',
        totalCost: summary?.totalCost ?? 0,
        serviceCount: summary?.serviceCount ?? 0,
      };
    }
    const nextDueDate =
      lastService.nextServiceDue || addMonthsToDate(lastService.date, 6);
    const daysUntilDue = daysBetweenFromToday(nextDueDate);
    let dueCategory: VehicleDueItem['dueCategory'] = 'Up to Date';
    if (daysUntilDue < 0) {
      dueCategory = 'Overdue';
    } else if (daysUntilDue <= 30) {
      dueCategory = 'Due Soon';
    }
    return {
      vehicle,
      lastService,
      nextDueDate,
      daysUntilDue,
      dueCategory,
      totalCost: summary?.totalCost ?? 0,
      serviceCount: summary?.serviceCount ?? 0,
    };
  });

  const priority = {
    Overdue: 0,
    'Due Soon': 1,
    'Never Serviced': 2,
    'Up to Date': 3,
  };

  return items.sort((a, b) => {
    if (priority[a.dueCategory] !== priority[b.dueCategory]) {
      return priority[a.dueCategory] - priority[b.dueCategory];
    }
    const da = a.daysUntilDue ?? -9999;
    const db = b.daysUntilDue ?? -9999;
    return da - db;
  });
}

export interface OwnerGroup {
  ownerName: string;
  ownerPhone?: string;
  ownerEmail?: string;
  vehicles: Vehicle[];
  totalServices: number;
  totalSpend: number;
  lastVisit?: string;
}

export function computeOwnerGroups(
  vehicles: Vehicle[],
  services: ServiceRecord[]
): OwnerGroup[] {
  const costMap = computeVehicleCostMap(services);
  const groups = new Map<string, OwnerGroup>();

  for (const v of vehicles) {
    const key = v.ownerName.trim().toLowerCase();
    const existing = groups.get(key) ?? {
      ownerName: v.ownerName.trim(),
      ownerPhone: v.ownerPhone,
      ownerEmail: v.ownerEmail,
      vehicles: [],
      totalServices: 0,
      totalSpend: 0,
    };
    existing.vehicles.push(v);
    if (!existing.ownerPhone && v.ownerPhone) existing.ownerPhone = v.ownerPhone;
    if (!existing.ownerEmail && v.ownerEmail) existing.ownerEmail = v.ownerEmail;

    const summary = costMap.get(v.vehicleId);
    if (summary) {
      existing.totalServices += summary.serviceCount;
      existing.totalSpend += summary.totalCost;
      if (
        summary.lastService &&
        (!existing.lastVisit || summary.lastService.date > existing.lastVisit)
      ) {
        existing.lastVisit = summary.lastService.date;
      }
    }
    groups.set(key, existing);
  }

  return Array.from(groups.values()).sort(
    (a, b) => b.totalServices - a.totalServices || b.totalSpend - a.totalSpend
  );
}

export interface ServiceAnalyticsResult {
  totalRevenue: number;
  collectedRevenue: number;
  pendingRevenue: number;
  scheduledPipeline: number;
  totalServices: number;
  completedServices: number;
  scheduledServices: number;
  inProgressServices: number;
  averageServiceCost: number;
  medianServiceCost: number;
  minServiceCost: number;
  maxServiceCost: number;
  top3Models: Array<{
    modelKey: string;
    brand: string;
    model: string;
    serviceCount: number;
    vehicleCount: number;
    revenue: number;
  }>;
  popularServiceTypes: Array<{
    serviceType: string;
    count: number;
    revenue: number;
    sharePercent: number;
  }>;
  mostPopularServiceType: {
    serviceType: string;
    count: number;
    sharePercent: number;
  } | null;
  brandStats: Array<{
    brand: string;
    vehicleCount: number;
    serviceCount: number;
    revenue: number;
    avgCost: number;
    revenueShare: number;
  }>;
  topCustomers: OwnerGroup[];
  monthlySeries: Array<{
    month: string;
    label: string;
    services: number;
    completed: number;
    revenue: number;
  }>;
}

export function computeAnalytics(
  vehicles: Vehicle[],
  services: ServiceRecord[],
  billing: BillingRecord[]
): ServiceAnalyticsResult {
  const vehicleById = new Map<string, Vehicle>();
  for (const v of vehicles) vehicleById.set(v.vehicleId, v);

  const activeServices = services.filter((s) => s.status !== 'Cancelled');
  const completedServices = activeServices.filter((s) => s.status === 'Completed');
  const scheduledServices = activeServices.filter((s) => s.status === 'Scheduled');
  const inProgressServices = activeServices.filter((s) => s.status === 'In Progress');

  const totalRevenue = completedServices.reduce((sum, s) => sum + s.cost, 0);
  const scheduledPipeline =
    scheduledServices.reduce((sum, s) => sum + s.cost, 0) +
    inProgressServices.reduce((sum, s) => sum + s.cost, 0);

  const collectedRevenue = billing
    .filter((b) => b.paymentStatus === 'Paid')
    .reduce((sum, b) => sum + b.totalAmount, 0);
  const pendingRevenue = billing
    .filter((b) => b.paymentStatus !== 'Paid')
    .reduce((sum, b) => sum + b.totalAmount, 0);

  const costs = activeServices.map((s) => s.cost).sort((a, b) => a - b);
  const averageServiceCost =
    activeServices.length > 0
      ? activeServices.reduce((sum, s) => sum + s.cost, 0) / activeServices.length
      : 0;
  const medianServiceCost =
    costs.length === 0
      ? 0
      : costs.length % 2 === 1
      ? costs[Math.floor(costs.length / 2)]
      : (costs[costs.length / 2 - 1] + costs[costs.length / 2]) / 2;

  // C.1 Top 3 frequently serviced vehicle models
  const modelMap = new Map<
    string,
    { brand: string; model: string; serviceCount: number; vehicleIds: Set<string>; revenue: number }
  >();
  for (const v of vehicles) {
    const key = `${v.brand} ${v.model}`;
    const entry = modelMap.get(key) ?? {
      brand: v.brand,
      model: v.model,
      serviceCount: 0,
      vehicleIds: new Set<string>(),
      revenue: 0,
    };
    entry.vehicleIds.add(v.vehicleId);
    modelMap.set(key, entry);
  }
  for (const s of activeServices) {
    const v = vehicleById.get(s.vehicleId);
    if (!v) continue;
    const key = `${v.brand} ${v.model}`;
    const entry = modelMap.get(key) ?? {
      brand: v.brand,
      model: v.model,
      serviceCount: 0,
      vehicleIds: new Set<string>(),
      revenue: 0,
    };
    entry.serviceCount += 1;
    entry.revenue += s.cost;
    modelMap.set(key, entry);
  }
  const top3Models = Array.from(modelMap.entries())
    .map(([modelKey, val]) => ({
      modelKey,
      brand: val.brand,
      model: val.model,
      serviceCount: val.serviceCount,
      vehicleCount: val.vehicleIds.size,
      revenue: val.revenue,
    }))
    .filter((m) => m.serviceCount > 0)
    .sort((a, b) => b.serviceCount - a.serviceCount || b.revenue - a.revenue)
    .slice(0, 3);

  // C.3 Most popular service type
  const typeMap = new Map<string, { count: number; revenue: number }>();
  for (const s of activeServices) {
    const entry = typeMap.get(s.serviceType) ?? { count: 0, revenue: 0 };
    entry.count += 1;
    entry.revenue += s.cost;
    typeMap.set(s.serviceType, entry);
  }
  const popularServiceTypes = Array.from(typeMap.entries())
    .map(([serviceType, val]) => ({
      serviceType,
      count: val.count,
      revenue: val.revenue,
      sharePercent:
        activeServices.length > 0
          ? Math.round((val.count / activeServices.length) * 100)
          : 0,
    }))
    .sort((a, b) => b.count - a.count || b.revenue - a.revenue);

  const mostPopularServiceType =
    popularServiceTypes.length > 0
      ? {
          serviceType: popularServiceTypes[0].serviceType,
          count: popularServiceTypes[0].count,
          sharePercent: popularServiceTypes[0].sharePercent,
        }
      : null;

  // C.5 Brand-wise service statistics
  const brandMap = new Map<
    string,
    { vehicleIds: Set<string>; serviceCount: number; revenue: number }
  >();
  for (const v of vehicles) {
    const entry = brandMap.get(v.brand) ?? {
      vehicleIds: new Set<string>(),
      serviceCount: 0,
      revenue: 0,
    };
    entry.vehicleIds.add(v.vehicleId);
    brandMap.set(v.brand, entry);
  }
  for (const s of activeServices) {
    const v = vehicleById.get(s.vehicleId);
    if (!v) continue;
    const entry = brandMap.get(v.brand) ?? {
      vehicleIds: new Set<string>(),
      serviceCount: 0,
      revenue: 0,
    };
    entry.serviceCount += 1;
    entry.revenue += s.cost;
    brandMap.set(v.brand, entry);
  }
  const totalBrandRevenue = Array.from(brandMap.values()).reduce(
    (sum, b) => sum + b.revenue,
    0
  );
  const brandStats = Array.from(brandMap.entries())
    .map(([brand, val]) => ({
      brand,
      vehicleCount: val.vehicleIds.size,
      serviceCount: val.serviceCount,
      revenue: val.revenue,
      avgCost: val.serviceCount > 0 ? Math.round(val.revenue / val.serviceCount) : 0,
      revenueShare:
        totalBrandRevenue > 0 ? Math.round((val.revenue / totalBrandRevenue) * 100) : 0,
    }))
    .sort((a, b) => b.revenue - a.revenue || b.serviceCount - a.serviceCount);

  // C.6 Customers with highest service frequency
  const topCustomers = computeOwnerGroups(vehicles, services).slice(0, 6);

  // Monthly trend series
  const monthMap = new Map<string, { services: number; completed: number; revenue: number }>();
  for (const s of activeServices) {
    const month = s.date.slice(0, 7);
    const entry = monthMap.get(month) ?? { services: 0, completed: 0, revenue: 0 };
    entry.services += 1;
    if (s.status === 'Completed') {
      entry.completed += 1;
      entry.revenue += s.cost;
    }
    monthMap.set(month, entry);
  }
  const monthlySeries = Array.from(monthMap.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([month, val]) => ({
      month,
      label: formatMonthLabel(month),
      services: val.services,
      completed: val.completed,
      revenue: val.revenue,
    }));

  return {
    totalRevenue,
    collectedRevenue,
    pendingRevenue,
    scheduledPipeline,
    totalServices: activeServices.length,
    completedServices: completedServices.length,
    scheduledServices: scheduledServices.length,
    inProgressServices: inProgressServices.length,
    averageServiceCost: Math.round(averageServiceCost),
    medianServiceCost: Math.round(medianServiceCost),
    minServiceCost: costs.length > 0 ? costs[0] : 0,
    maxServiceCost: costs.length > 0 ? costs[costs.length - 1] : 0,
    top3Models,
    popularServiceTypes,
    mostPopularServiceType,
    brandStats,
    topCustomers,
    monthlySeries,
  };
}

export interface MonthlyReportData {
  month: string;
  label: string;
  totalServices: number;
  completedCount: number;
  scheduledCount: number;
  inProgressCount: number;
  cancelledCount: number;
  grossServiceValue: number;
  completedRevenue: number;
  billedTotal: number;
  collectedAmount: number;
  pendingAmount: number;
  avgCost: number;
  topServiceType: string;
  records: Array<ServiceRecord & { vehicle?: Vehicle; invoice?: BillingRecord }>;
  brandBreakdown: Array<{ brand: string; count: number; revenue: number }>;
  typeBreakdown: Array<{ serviceType: string; count: number; revenue: number }>;
}

export function getAvailableMonths(services: ServiceRecord[]): string[] {
  const months = new Set<string>();
  for (const s of services) {
    if (/^\d{4}-\d{2}/.test(s.date)) {
      months.add(s.date.slice(0, 7));
    }
  }
  const list = Array.from(months).sort((a, b) => b.localeCompare(a));
  if (list.length === 0) {
    list.push(new Date().toISOString().slice(0, 7));
  }
  return list;
}

export function computeMonthlyReport(
  month: string,
  vehicles: Vehicle[],
  services: ServiceRecord[],
  billing: BillingRecord[]
): MonthlyReportData {
  const vehicleById = new Map(vehicles.map((v) => [v.vehicleId, v]));
  const billingByService = new Map(billing.map((b) => [b.serviceId, b]));

  const monthServices = services
    .filter((s) => s.date.startsWith(month))
    .sort((a, b) => b.date.localeCompare(a.date));

  const active = monthServices.filter((s) => s.status !== 'Cancelled');
  const completed = monthServices.filter((s) => s.status === 'Completed');
  const scheduled = monthServices.filter((s) => s.status === 'Scheduled');
  const inProgress = monthServices.filter((s) => s.status === 'In Progress');
  const cancelled = monthServices.filter((s) => s.status === 'Cancelled');

  const grossServiceValue = active.reduce((s, r) => s + r.cost, 0);
  const completedRevenue = completed.reduce((s, r) => s + r.cost, 0);

  const monthInvoices = monthServices
    .map((s) => billingByService.get(s.serviceId))
    .filter((b): b is BillingRecord => Boolean(b));
  const billedTotal = monthInvoices.reduce((s, b) => s + b.totalAmount, 0);
  const collectedAmount = monthInvoices
    .filter((b) => b.paymentStatus === 'Paid')
    .reduce((s, b) => s + b.totalAmount, 0);
  const pendingAmount = monthInvoices
    .filter((b) => b.paymentStatus !== 'Paid')
    .reduce((s, b) => s + b.totalAmount, 0);

  const brandMap = new Map<string, { count: number; revenue: number }>();
  const typeMap = new Map<string, { count: number; revenue: number }>();
  for (const s of active) {
    const v = vehicleById.get(s.vehicleId);
    const brand = v?.brand ?? 'Unknown';
    const bEntry = brandMap.get(brand) ?? { count: 0, revenue: 0 };
    bEntry.count += 1;
    bEntry.revenue += s.cost;
    brandMap.set(brand, bEntry);

    const tEntry = typeMap.get(s.serviceType) ?? { count: 0, revenue: 0 };
    tEntry.count += 1;
    tEntry.revenue += s.cost;
    typeMap.set(s.serviceType, tEntry);
  }

  const brandBreakdown = Array.from(brandMap.entries())
    .map(([brand, val]) => ({ brand, ...val }))
    .sort((a, b) => b.revenue - a.revenue);

  const typeBreakdown = Array.from(typeMap.entries())
    .map(([serviceType, val]) => ({ serviceType, ...val }))
    .sort((a, b) => b.count - a.count || b.revenue - a.revenue);

  return {
    month,
    label: formatMonthLabel(month),
    totalServices: monthServices.length,
    completedCount: completed.length,
    scheduledCount: scheduled.length,
    inProgressCount: inProgress.length,
    cancelledCount: cancelled.length,
    grossServiceValue,
    completedRevenue,
    billedTotal,
    collectedAmount,
    pendingAmount,
    avgCost: active.length > 0 ? Math.round(grossServiceValue / active.length) : 0,
    topServiceType: typeBreakdown[0]?.serviceType ?? '—',
    records: monthServices.map((r) => ({
      ...r,
      vehicle: vehicleById.get(r.vehicleId),
      invoice: billingByService.get(r.serviceId),
    })),
    brandBreakdown,
    typeBreakdown,
  };
}
