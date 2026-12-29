import bcrypt from 'bcryptjs';

export const MIN_PASSWORD_LENGTH = 8;
export const MAX_PASSWORD_LENGTH = 128;

export class PasswordPolicyError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'PasswordPolicyError';
  }
}

export function validatePassword(password: unknown): string | null {
  if (typeof password !== 'string') return 'Password is required';
  if (password.length < MIN_PASSWORD_LENGTH) return `Password must be at least ${MIN_PASSWORD_LENGTH} characters`;
  if (password.length > MAX_PASSWORD_LENGTH) return `Password must be at most ${MAX_PASSWORD_LENGTH} characters`;
  return null;
}

export async function hashPassword(password: string): Promise<string> {
  const policyError = validatePassword(password);
  if (policyError) throw new PasswordPolicyError(policyError);
  const salt = await bcrypt.genSalt(12);
  return bcrypt.hash(password, salt);
}

export async function verifyPassword(password: string, hash: string): Promise<boolean> {
  return bcrypt.compare(password, hash);
}

// v16: PIN 4 digit — password policy (min 8) PIN-e cholbe na, tai alada hash.
// Age hashPassword(pin) PasswordPolicyError throw korto, staff create fail hoto.
export async function hashPin(pin: string): Promise<string> {
  if (!/^\d{4}$/.test(pin)) throw new PasswordPolicyError('PIN 4 digit hote hobe');
  const salt = await bcrypt.genSalt(10);
  return bcrypt.hash(pin, salt);
}
