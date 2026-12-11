import { describe, expect, it } from 'vitest';
import { ipKey } from './ip';

describe('ipKey', () => {
  it('keeps IPv4 and strips the IPv4-mapped prefix', () => {
    expect(ipKey('203.0.113.7')).toBe('203.0.113.7');
    expect(ipKey('::ffff:203.0.113.7')).toBe('203.0.113.7');
  });

  it('groups IPv6 by /64', () => {
    expect(ipKey('2001:db8:1:2::1')).toBe(ipKey('2001:DB8:1:2:ffff::9'));
    expect(ipKey('2001:db8:1:2:3:4:5:6')).toBe('2001:db8:1:2::/64');
    expect(ipKey('2001:db8:1:3::1')).not.toBe(ipKey('2001:db8:1:2::1'));
  });
});
