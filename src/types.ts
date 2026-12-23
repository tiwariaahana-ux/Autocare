export interface Vehicle {
  vehicleId: string;
  registrationNumber: string;
  model: string;
  brand: string;
  ownerName: string;
  ownerPhone?: string;
  ownerEmail?: string;
  year?: number;
  createdAt: string;
}

export type ServiceStatus = 'Scheduled' | 'In Progress' | 'Completed' | 'Cancelled';

export type ServiceType =
  | 'Periodic Maintenance'
  | 'Oil & Filter Change'
  | 'Brake Service'
  | 'Wheel Alignment'
  | 'AC Service'
  | 'Engine Diagnostics'
  | 'Battery Replacement'
  | 'Body & Paint'
  | 'Transmission Service'
  | 'General Inspection';

export const SERVICE_TYPES: ServiceType[] = [
  'Periodic Maintenance',
  'Oil & Filter Change',
  'Brake Service',
  'Wheel Alignment',
  'AC Service',
  'Engine Diagnostics',
  'Battery Replacement',
  'Body & Paint',
  'Transmission Service',
  'General Inspection',
];

export const SERVICE_STATUSES: ServiceStatus[] = [
  'Scheduled',
  'In Progress',
  'Completed',
  'Cancelled',
];

export interface ServiceRecord {
  serviceId: string;
  vehicleId: string;
  serviceType: string;
  date: string; // YYYY-MM-DD
  cost: number;
  status: ServiceStatus;
  nextServiceDue: string; // YYYY-MM-DD
  odometerKm?: number;
  timeSlot?: string;
  notes?: string;
}

export type PaymentStatus = 'Paid' | 'Pending' | 'Overdue';
export type PaymentMethod = 'UPI' | 'Card' | 'Cash' | 'Bank Transfer' | 'Unpaid';

export const PAYMENT_METHODS: PaymentMethod[] = ['UPI', 'Card', 'Cash', 'Bank Transfer', 'Unpaid'];
export const PAYMENT_STATUSES: PaymentStatus[] = ['Paid', 'Pending', 'Overdue'];

export interface BillingRecord {
  invoiceId: string;
  serviceId: string;
  vehicleId: string;
  subtotal: number;
  taxRate: number; // percentage e.g. 18
  taxAmount: number;
  totalAmount: number;
  paymentStatus: PaymentStatus;
  paymentMethod: PaymentMethod;
  issuedDate: string; // YYYY-MM-DD
  paidDate?: string;
}

export interface FileInfo {
  name: string;
  bytes: number;
  updatedAt: string;
  recordCount: number;
}

export interface AppDataPayload {
  vehicles: Vehicle[];
  services: ServiceRecord[];
  billing: BillingRecord[];
  filesInfo: {
    vehiclesCsv: FileInfo;
    servicesJson: FileInfo;
    billingJson: FileInfo;
  };
}

export type NavSection =
  | 'overview'
  | 'vehicles'
  | 'services'
  | 'analytics'
  | 'billing'
  | 'reports';

export interface VehicleDueItem {
  vehicle: Vehicle;
  lastService?: ServiceRecord;
  nextDueDate?: string;
  daysUntilDue: number | null; // negative = overdue
  dueCategory: 'Overdue' | 'Due Soon' | 'Never Serviced' | 'Up to Date';
  totalCost: number;
  serviceCount: number;
}
