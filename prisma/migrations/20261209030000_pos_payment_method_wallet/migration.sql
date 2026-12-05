-- Additive: POS wallet payments were accepted by the API but rejected by this enum.
ALTER TYPE "PosPaymentMethod" ADD VALUE IF NOT EXISTS 'WALLET';
