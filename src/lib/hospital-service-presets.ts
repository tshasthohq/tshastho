export const SERVICE_CATEGORY_VALUES = [
  'EMERGENCY',
  'CRITICAL_CARE',
  'DIAGNOSTIC',
  'TREATMENT',
  'MATERNITY',
  'ACCOMMODATION',
  'SUPPORT',
] as const;

export type ServiceCategory = (typeof SERVICE_CATEGORY_VALUES)[number];

export const SERVICE_CATEGORIES: { value: ServiceCategory; label: string; labelBn: string }[] = [
  { value: 'EMERGENCY', label: 'Emergency', labelBn: 'জরুরি সেবা' },
  { value: 'CRITICAL_CARE', label: 'Critical care', labelBn: 'ক্রিটিক্যাল কেয়ার' },
  { value: 'DIAGNOSTIC', label: 'Diagnostics', labelBn: 'ডায়াগনস্টিক' },
  { value: 'TREATMENT', label: 'Treatment', labelBn: 'চিকিৎসা' },
  { value: 'MATERNITY', label: 'Mother & child', labelBn: 'মা ও শিশু' },
  { value: 'ACCOMMODATION', label: 'Rooms', labelBn: 'ভর্তি ও কেবিন' },
  { value: 'SUPPORT', label: 'Support', labelBn: 'সহায়ক সেবা' },
];

export const SERVICE_PRESETS: { category: ServiceCategory; name: string; nameBn: string }[] = [
  { category: 'EMERGENCY', name: 'Emergency (24/7)', nameBn: 'জরুরি বিভাগ ২৪/৭' },
  { category: 'EMERGENCY', name: 'Ambulance', nameBn: 'অ্যাম্বুলেন্স' },
  { category: 'EMERGENCY', name: 'Trauma Care', nameBn: 'ট্রমা কেয়ার' },
  { category: 'CRITICAL_CARE', name: 'ICU', nameBn: 'আইসিইউ' },
  { category: 'CRITICAL_CARE', name: 'NICU', nameBn: 'এনআইসিইউ' },
  { category: 'CRITICAL_CARE', name: 'CCU', nameBn: 'সিসিইউ' },
  { category: 'CRITICAL_CARE', name: 'HDU', nameBn: 'এইচডিইউ' },
  { category: 'DIAGNOSTIC', name: 'Laboratory', nameBn: 'ল্যাবরেটরি' },
  { category: 'DIAGNOSTIC', name: 'X-Ray', nameBn: 'এক্স-রে' },
  { category: 'DIAGNOSTIC', name: 'Ultrasound', nameBn: 'আল্ট্রাসনোগ্রাম' },
  { category: 'DIAGNOSTIC', name: 'CT Scan', nameBn: 'সিটি স্ক্যান' },
  { category: 'DIAGNOSTIC', name: 'MRI', nameBn: 'এমআরআই' },
  { category: 'DIAGNOSTIC', name: 'ECG', nameBn: 'ইসিজি' },
  { category: 'DIAGNOSTIC', name: 'Echocardiogram', nameBn: 'ইকো' },
  { category: 'DIAGNOSTIC', name: 'Endoscopy', nameBn: 'এন্ডোস্কোপি' },
  { category: 'TREATMENT', name: 'Operation Theatre', nameBn: 'অপারেশন থিয়েটার' },
  { category: 'TREATMENT', name: 'Dialysis', nameBn: 'ডায়ালাইসিস' },
  { category: 'TREATMENT', name: 'Chemotherapy', nameBn: 'কেমোথেরাপি' },
  { category: 'TREATMENT', name: 'Physiotherapy', nameBn: 'ফিজিওথেরাপি' },
  { category: 'TREATMENT', name: 'Day Care Surgery', nameBn: 'ডে কেয়ার সার্জারি' },
  { category: 'MATERNITY', name: 'Delivery & Maternity', nameBn: 'প্রসূতি সেবা' },
  { category: 'MATERNITY', name: 'Antenatal Care', nameBn: 'গর্ভকালীন সেবা' },
  { category: 'MATERNITY', name: 'Vaccination', nameBn: 'টিকাদান' },
  { category: 'ACCOMMODATION', name: 'General Ward', nameBn: 'জেনারেল ওয়ার্ড' },
  { category: 'ACCOMMODATION', name: 'Cabin', nameBn: 'কেবিন' },
  { category: 'ACCOMMODATION', name: 'VIP Cabin', nameBn: 'ভিআইপি কেবিন' },
  { category: 'SUPPORT', name: 'Pharmacy', nameBn: 'ফার্মেসি' },
  { category: 'SUPPORT', name: 'Blood Bank', nameBn: 'ব্লাড ব্যাংক' },
  { category: 'SUPPORT', name: 'Health Checkup', nameBn: 'হেলথ চেকআপ' },
  { category: 'SUPPORT', name: 'Parking', nameBn: 'পার্কিং' },
  { category: 'SUPPORT', name: 'Prayer Room', nameBn: 'নামাজের জায়গা' },
];

// Popular services patients can filter hospitals by (names match the presets above)
export const FILTER_SERVICES: string[] = [
  'ICU',
  'NICU',
  'Ambulance',
  'Laboratory',
  'Blood Bank',
  'Pharmacy',
  'Operation Theatre',
  'Dialysis',
];
