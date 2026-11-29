export const HOSPITAL_TYPES = [
  'GENERAL', 'SPECIALIZED', 'TEACHING', 'CLINIC', 'MATERNITY',
  'EYE', 'DENTAL', 'CANCER', 'HEART', 'CHILD', 'OTHER',
] as const;

export const HOSPITAL_TYPE_LABELS: Record<string, string> = {
  GENERAL: 'General Hospital',
  SPECIALIZED: 'Specialized Hospital',
  TEACHING: 'Medical College / Teaching',
  CLINIC: 'Clinic',
  MATERNITY: 'Maternity',
  EYE: 'Eye',
  DENTAL: 'Dental',
  CANCER: 'Cancer',
  HEART: 'Heart / Cardiac',
  CHILD: 'Child',
  OTHER: 'Other',
};
