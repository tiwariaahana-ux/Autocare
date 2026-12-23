import type { BillingRecord, ServiceRecord, Vehicle } from '../types.ts';

export const SEED_VEHICLES: Vehicle[] = [
  {
    vehicleId: 'VEH-101',
    registrationNumber: 'MH-12-DE-4821',
    brand: 'Honda',
    model: 'City',
    ownerName: 'Rohan Deshmukh',
    ownerPhone: '+91 98230 14512',
    ownerEmail: 'rohan.deshmukh@example.com',
    year: 2022,
    createdAt: '2026-01-12',
  },
  {
    vehicleId: 'VEH-102',
    registrationNumber: 'MH-14-KL-9104',
    brand: 'Hyundai',
    model: 'Creta',
    ownerName: 'Priya Nair',
    ownerPhone: '+91 97654 22189',
    ownerEmail: 'priya.nair@example.com',
    year: 2023,
    createdAt: '2026-01-24',
  },
  {
    vehicleId: 'VEH-103',
    registrationNumber: 'DL-04-CA-2745',
    brand: 'Toyota',
    model: 'Innova Crysta',
    ownerName: 'Vikram Malhotra',
    ownerPhone: '+91 98111 77420',
    ownerEmail: 'vikram.m@example.com',
    year: 2021,
    createdAt: '2026-02-03',
  },
  {
    vehicleId: 'VEH-104',
    registrationNumber: 'KA-03-MN-6632',
    brand: 'Honda',
    model: 'City',
    ownerName: 'Ananya Iyer',
    ownerPhone: '+91 99001 48921',
    ownerEmail: 'ananya.iyer@example.com',
    year: 2023,
    createdAt: '2026-02-18',
  },
  {
    vehicleId: 'VEH-105',
    registrationNumber: 'GJ-01-RX-5518',
    brand: 'Hyundai',
    model: 'Creta',
    ownerName: 'Arjun Patel',
    ownerPhone: '+91 98250 93214',
    ownerEmail: 'arjun.patel@example.com',
    year: 2022,
    createdAt: '2026-03-04',
  },
  {
    vehicleId: 'VEH-106',
    registrationNumber: 'MH-01-BT-3019',
    brand: 'Maruti Suzuki',
    model: 'Swift',
    ownerName: 'Rohan Deshmukh',
    ownerPhone: '+91 98230 14512',
    ownerEmail: 'rohan.deshmukh@example.com',
    year: 2020,
    createdAt: '2026-03-19',
  },
  {
    vehicleId: 'VEH-107',
    registrationNumber: 'TN-09-GH-8472',
    brand: 'Tata',
    model: 'Nexon',
    ownerName: 'Meera Kulkarni',
    ownerPhone: '+91 98400 66105',
    ownerEmail: 'meera.k@example.com',
    year: 2024,
    createdAt: '2026-04-08',
  },
  {
    vehicleId: 'VEH-108',
    registrationNumber: 'DL-08-ZP-1190',
    brand: 'Toyota',
    model: 'Fortuner',
    ownerName: 'Vikram Malhotra',
    ownerPhone: '+91 98111 77420',
    ownerEmail: 'vikram.m@example.com',
    year: 2022,
    createdAt: '2026-05-14',
  },
  {
    vehicleId: 'VEH-109',
    registrationNumber: 'KA-05-JT-7284',
    brand: 'Volkswagen',
    model: 'Virtus',
    ownerName: 'Kabir Sharma',
    ownerPhone: '+91 98860 31542',
    ownerEmail: 'kabir.sharma@example.com',
    year: 2023,
    createdAt: '2026-06-21',
  },
  {
    vehicleId: 'VEH-110',
    registrationNumber: 'MH-12-QP-9025',
    brand: 'Hyundai',
    model: 'i20',
    ownerName: 'Sneha Verma',
    ownerPhone: '+91 97640 50819',
    ownerEmail: 'sneha.verma@example.com',
    year: 2024,
    createdAt: '2026-12-09',
  },
];

export const SEED_SERVICES: ServiceRecord[] = [
  {
    serviceId: 'SRV-2001',
    vehicleId: 'VEH-101',
    serviceType: 'Periodic Maintenance',
    date: '2026-05-18',
    cost: 6800,
    status: 'Completed',
    nextServiceDue: '2026-11-18', // Overdue
    odometerKm: 28400,
    notes: 'Replaced engine oil, air filter, cabin filter, and checked suspension.',
  },
  {
    serviceId: 'SRV-2002',
    vehicleId: 'VEH-102',
    serviceType: 'Oil & Filter Change',
    date: '2026-06-04',
    cost: 4200,
    status: 'Completed',
    nextServiceDue: '2026-12-04', // Overdue
    odometerKm: 19200,
    notes: 'Full synthetic 5W-30 oil replacement.',
  },
  {
    serviceId: 'SRV-2003',
    vehicleId: 'VEH-103',
    serviceType: 'Brake Service',
    date: '2026-07-11',
    cost: 9500,
    status: 'Completed',
    nextServiceDue: '2027-01-11', // Due soon
    odometerKm: 54100,
    notes: 'Front brake pads and rotors resurfaced, brake fluid bled.',
  },
  {
    serviceId: 'SRV-2004',
    vehicleId: 'VEH-104',
    serviceType: 'Periodic Maintenance',
    date: '2026-07-22',
    cost: 6400,
    status: 'Completed',
    nextServiceDue: '2027-01-22', // Due soon
    odometerKm: 22300,
    notes: 'Standard 20,000 km inspection and fluid top-up.',
  },
  {
    serviceId: 'SRV-2005',
    vehicleId: 'VEH-105',
    serviceType: 'AC Service',
    date: '2026-08-05',
    cost: 5100,
    status: 'Completed',
    nextServiceDue: '2027-02-05',
    odometerKm: 31800,
    notes: 'Evaporator coil cleaning and refrigerant recharge.',
  },
  {
    serviceId: 'SRV-2006',
    vehicleId: 'VEH-106',
    serviceType: 'Wheel Alignment',
    date: '2026-08-19',
    cost: 2400,
    status: 'Completed',
    nextServiceDue: '2027-02-19',
    odometerKm: 41600,
    notes: 'Four-wheel alignment, balancing, and tire rotation.',
  },
  {
    serviceId: 'SRV-2007',
    vehicleId: 'VEH-101',
    serviceType: 'Brake Service',
    date: '2026-08-28',
    cost: 7900,
    status: 'Completed',
    nextServiceDue: '2026-11-30', // Overdue
    odometerKm: 32900,
    notes: 'Rear brake shoe kit replaced and handbrake adjusted.',
  },
  {
    serviceId: 'SRV-2008',
    vehicleId: 'VEH-108',
    serviceType: 'Periodic Maintenance',
    date: '2026-09-10',
    cost: 12400,
    status: 'Completed',
    nextServiceDue: '2027-03-10',
    odometerKm: 48200,
    notes: '45k major service including differential oil change.',
  },
  {
    serviceId: 'SRV-2009',
    vehicleId: 'VEH-102',
    serviceType: 'Wheel Alignment',
    date: '2026-09-21',
    cost: 2600,
    status: 'Completed',
    nextServiceDue: '2027-03-21',
    odometerKm: 23500,
    notes: 'Alignment corrected after highway vibration complaint.',
  },
  {
    serviceId: 'SRV-2010',
    vehicleId: 'VEH-107',
    serviceType: 'Periodic Maintenance',
    date: '2026-10-03',
    cost: 5900,
    status: 'Completed',
    nextServiceDue: '2027-04-03',
    odometerKm: 15200,
    notes: 'Routine 15k service, wiper blades replaced.',
  },
  {
    serviceId: 'SRV-2011',
    vehicleId: 'VEH-104',
    serviceType: 'Oil & Filter Change',
    date: '2026-10-16',
    cost: 4100,
    status: 'Completed',
    nextServiceDue: '2027-04-16',
    odometerKm: 26800,
    notes: 'Pre-festive highway check and oil top-off.',
  },
  {
    serviceId: 'SRV-2012',
    vehicleId: 'VEH-103',
    serviceType: 'Battery Replacement',
    date: '2026-10-29',
    cost: 8600,
    status: 'Completed',
    nextServiceDue: '2027-04-29',
    odometerKm: 58400,
    notes: 'Installed 72Ah AGM battery with 36-month warranty.',
  },
  {
    serviceId: 'SRV-2013',
    vehicleId: 'VEH-109',
    serviceType: 'Engine Diagnostics',
    date: '2026-11-12',
    cost: 4800,
    status: 'Completed',
    nextServiceDue: '2027-05-12',
    odometerKm: 18700,
    notes: 'OBD scan, throttle body clean, spark plug check.',
  },
  {
    serviceId: 'SRV-2014',
    vehicleId: 'VEH-105',
    serviceType: 'Periodic Maintenance',
    date: '2026-11-24',
    cost: 7200,
    status: 'Completed',
    nextServiceDue: '2027-05-24',
    odometerKm: 36400,
    notes: 'Full service with coolant flush and belt inspection.',
  },
  {
    serviceId: 'SRV-2015',
    vehicleId: 'VEH-108',
    serviceType: 'Body & Paint',
    date: '2026-12-08',
    cost: 14500,
    status: 'Completed',
    nextServiceDue: '2027-06-08',
    odometerKm: 51100,
    notes: 'Rear bumper dent repair and factory pearl-white repaint.',
  },
  {
    serviceId: 'SRV-2016',
    vehicleId: 'VEH-104',
    serviceType: 'AC Service',
    date: '2026-12-18',
    cost: 4600,
    status: 'Completed',
    nextServiceDue: '2027-06-18',
    odometerKm: 29100,
    notes: 'Cabin air filter replaced, blower motor cleaned.',
  },
  {
    serviceId: 'SRV-2017',
    vehicleId: 'VEH-101',
    serviceType: 'Periodic Maintenance',
    date: '2026-12-23',
    cost: 7100,
    status: 'In Progress',
    nextServiceDue: '2027-06-23',
    odometerKm: 36900,
    timeSlot: '10:30 AM',
    notes: 'Vehicle on bay lift 2 — awaiting oil filter delivery.',
  },
  {
    serviceId: 'SRV-2018',
    vehicleId: 'VEH-102',
    serviceType: 'Oil & Filter Change',
    date: '2026-12-28',
    cost: 4500,
    status: 'Scheduled',
    nextServiceDue: '2027-06-28',
    odometerKm: 26200,
    timeSlot: '11:00 AM',
    notes: 'Customer requested synthetic oil and wiper check.',
  },
  {
    serviceId: 'SRV-2019',
    vehicleId: 'VEH-103',
    serviceType: 'Wheel Alignment',
    date: '2027-01-05',
    cost: 2800,
    status: 'Scheduled',
    nextServiceDue: '2027-07-05',
    timeSlot: '02:00 PM',
    notes: 'Pre-trip alignment appointment.',
  },
];

export function buildSeedBilling(services: ServiceRecord[]): BillingRecord[] {
  const taxRate = 18;
  const methods: Array<BillingRecord['paymentMethod']> = ['UPI', 'Card', 'Bank Transfer', 'Cash'];

  return services
    .filter((s) => s.status !== 'Cancelled')
    .map((s, idx) => {
      const subtotal = s.cost;
      const taxAmount = Math.round((subtotal * taxRate) / 100);
      const totalAmount = subtotal + taxAmount;
      const isCompleted = s.status === 'Completed';
      const isPendingRecent = s.serviceId === 'SRV-2016' || s.serviceId === 'SRV-2017';
      const isOverdue = s.serviceId === 'SRV-2014';

      let paymentStatus: BillingRecord['paymentStatus'] = 'Pending';
      let paymentMethod: BillingRecord['paymentMethod'] = 'Unpaid';
      let paidDate: string | undefined;

      if (isCompleted && !isPendingRecent && !isOverdue) {
        paymentStatus = 'Paid';
        paymentMethod = methods[idx % methods.length];
        paidDate = s.date;
      } else if (isOverdue) {
        paymentStatus = 'Overdue';
        paymentMethod = 'Unpaid';
      }

      return {
        invoiceId: `INV-${String(3001 + idx).padStart(4, '0')}`,
        serviceId: s.serviceId,
        vehicleId: s.vehicleId,
        subtotal,
        taxRate,
        taxAmount,
        totalAmount,
        paymentStatus,
        paymentMethod,
        issuedDate: s.date,
        paidDate,
      };
    });
}

export const SEED_BILLING: BillingRecord[] = buildSeedBilling(SEED_SERVICES);
