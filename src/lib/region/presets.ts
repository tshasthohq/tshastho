export type RegionCode = 'BD' | 'IN' | 'PK' | 'LK' | 'NP' | 'MY' | 'AE' | 'SA' | 'SG' | 'GB' | 'AU' | 'US';

export interface RegionPreset {
  code: RegionCode;
  name: string;
  currency: string;
  currencySymbol: string;
  timezone: string;
  dateFormat: string;
  phoneCode: string;
  language: string;
  bookingMode: 'SERIAL' | 'SLOT';
  feeCollector: 'RECEPTION' | 'DOCTOR';
  reportVisitFreeDays: number;
  licenseLabel: string;
  privacyLabel: string;
}

export const AGENT_COMMISSION_NOTE =
  'Referral commission rules differ by country and may be illegal or against your medical council code. Keep this off unless your local law and council allow it.';

const mk = (
  code: RegionCode, name: string, currency: string, currencySymbol: string, timezone: string,
  dateFormat: string, phoneCode: string, language: string, bookingMode: 'SERIAL' | 'SLOT',
  reportVisitFreeDays: number, licenseLabel: string, privacyLabel: string,
): RegionPreset => ({
  code, name, currency, currencySymbol, timezone, dateFormat, phoneCode, language, bookingMode,
  feeCollector: 'RECEPTION', reportVisitFreeDays, licenseLabel, privacyLabel,
});

export const REGIONS: RegionPreset[] = [
  mk('BD', 'Bangladesh', 'BDT', '৳', 'Asia/Dhaka', 'DD/MM/YYYY', '+880', 'bn', 'SERIAL', 7, 'BMDC Reg. No.', 'Local data-protection rules'),
  mk('IN', 'India', 'INR', '₹', 'Asia/Kolkata', 'DD/MM/YYYY', '+91', 'hi', 'SERIAL', 7, 'Medical Council Reg. No.', 'DPDP Act'),
  mk('PK', 'Pakistan', 'PKR', 'Rs', 'Asia/Karachi', 'DD/MM/YYYY', '+92', 'ur', 'SERIAL', 7, 'PMDC Reg. No.', 'Local data-protection rules'),
  mk('LK', 'Sri Lanka', 'LKR', 'Rs', 'Asia/Colombo', 'DD/MM/YYYY', '+94', 'en', 'SERIAL', 7, 'SLMC Reg. No.', 'Local data-protection rules'),
  mk('NP', 'Nepal', 'NPR', 'Rs', 'Asia/Kathmandu', 'DD/MM/YYYY', '+977', 'en', 'SERIAL', 7, 'NMC Reg. No.', 'Local data-protection rules'),
  mk('MY', 'Malaysia', 'MYR', 'RM', 'Asia/Kuala_Lumpur', 'DD/MM/YYYY', '+60', 'ms', 'SLOT', 0, 'MMC Reg. No.', 'PDPA'),
  mk('AE', 'UAE', 'AED', 'AED', 'Asia/Dubai', 'DD/MM/YYYY', '+971', 'ar', 'SERIAL', 0, 'Licence No.', 'Local data-protection rules'),
  mk('SA', 'Saudi Arabia', 'SAR', 'SAR', 'Asia/Riyadh', 'DD/MM/YYYY', '+966', 'ar', 'SERIAL', 0, 'Licence No.', 'Local data-protection rules'),
  mk('SG', 'Singapore', 'SGD', 'S$', 'Asia/Singapore', 'DD/MM/YYYY', '+65', 'en', 'SLOT', 0, 'SMC Reg. No.', 'PDPA'),
  mk('GB', 'United Kingdom', 'GBP', '£', 'Europe/London', 'DD/MM/YYYY', '+44', 'en', 'SLOT', 0, 'GMC Reg. No.', 'UK GDPR'),
  mk('AU', 'Australia', 'AUD', 'A$', 'Australia/Sydney', 'DD/MM/YYYY', '+61', 'en', 'SLOT', 0, 'AHPRA Reg. No.', 'Privacy Act (APPs)'),
  mk('US', 'United States', 'USD', '$', 'America/New_York', 'MM/DD/YYYY', '+1', 'en', 'SLOT', 0, 'NPI / State licence', 'HIPAA'),
];

export const DEFAULT_REGION: RegionCode = 'BD';

export function getRegion(code?: string | null): RegionPreset {
  return REGIONS.find((r) => r.code === code) || REGIONS.find((r) => r.code === DEFAULT_REGION)!;
}
