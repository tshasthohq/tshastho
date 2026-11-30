// Single source of truth for donor eligibility rules.
// Confirm these numbers with your medical advisor before launch.
// Cross-checked 2026-11-30 against WHO and Bangladesh sources (age 18-60, 50 kg is stricter than BD 45/48 kg,
// crossmatch 72 h ok). Donation gap 90/120 days is NOT verified. Not clinician-approved.
export const DONATION_GAP_DAYS = { male: 90, female: 120 } as const;
export const DONOR_LIMITS = { minAge: 18, maxAge: 60, minKg: 50 } as const;
// A compatible crossmatch is valid, and holds the bag for that patient, for this long.
export const CROSSMATCH_VALID_HOURS = 72;
