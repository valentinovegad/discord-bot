import { describe, it, expect } from 'vitest';
import {
  missingVotes,
  warningRoleForSeverity,
  canOpenTicket,
  addLicenseYears,
  ymdFromAny,
  dmyFromAny
} from '../logic.js';

describe('missingVotes', () => {
  it('computes faltantes when below minimum', () => {
    expect(missingVotes(5, 8)).toBe(3);
  });
  it('never returns negative values', () => {
    expect(missingVotes(10, 5)).toBe(0);
  });
});

describe('warningRoleForSeverity', () => {
  const map = { low: 'roleA', med: 'roleB', high: 'roleC' };
  it('returns mapped role', () => {
    expect(warningRoleForSeverity(map, 'med')).toBe('roleB');
  });
  it('falls back to null when missing', () => {
    expect(warningRoleForSeverity(map, 'unknown')).toBeNull();
  });
});

describe('ticket constraint', () => {
  it('prevents opening when an open ticket exists', () => {
    const existing = [{ status: 'open' }];
    expect(canOpenTicket(existing)).toBe(false);
  });
  it('allows opening when previous ticket is closed', () => {
    const existing = [{ status: 'closed' }];
    expect(canOpenTicket(existing)).toBe(true);
  });
});

describe('license date generation', () => {
  it('adds exactly four years', () => {
    const base = Date.UTC(2020, 0, 15);
    const { issuedAt, expiresAt } = addLicenseYears(base);
    expect(issuedAt).toBe(base);
    const expires = new Date(expiresAt);
    expect(expires.getUTCFullYear()).toBe(2024);
    expect(expires.getUTCDate()).toBe(15);
  });
});

describe('DNI date normalization', () => {
  it('normalizes YYYY-MM-DD to DD/MM/YYYY', () => {
    expect(dmyFromAny('2023-07-04')).toBe('04/07/2023');
  });
  it('converts DD/MM/YYYY back to YYYY-MM-DD', () => {
    expect(ymdFromAny('31/12/2025')).toBe('2025-12-31');
  });
});
