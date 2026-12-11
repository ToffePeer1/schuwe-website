/** Rate-limit key: IPv4 as is, IPv6 by its /64 network (one household or server gets one key). */
export function ipKey(ip: string): string {
  const bare = ip.replace(/^::ffff:/i, '');
  if (!bare.includes(':')) return bare;
  const [head] = bare.split('::');
  const groups = head.split(':').filter(Boolean);
  const full = bare.includes('::') ? groups : bare.split(':');
  return `${full.slice(0, 4).map((g) => g.toLowerCase()).join(':')}::/64`;
}
