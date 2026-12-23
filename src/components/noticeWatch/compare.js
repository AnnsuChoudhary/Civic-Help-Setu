export function checkLink(input, official) {
  if (!input.trim()) return '';
  try {
    const url = new URL(input);
    if (!['http:', 'https:'].includes(url.protocol) || url.username || url.password) throw Error();
    url.hash = '';
    if (url.href === official) return 'Listed official address. Confirm the content and dates with the issuer.';
    if (url.origin === new URL(official).origin) return 'Different page on the same site. Check the original link below.';
    return 'Possible unofficial mirror. This address differs from the listed site. That alone does not establish fraud.';
  } catch {
    return 'Enter a complete web address without login details.';
  }
}

export function compareHash(hash, history) {
  if (!history.length) return 'No reviewed copy to compare yet.';
  const position = history.findIndex(record => record.hash === hash);
  if (position === 0) return 'Matches the latest reviewed snapshot. Confirm dates with the issuer.';
  if (position > 0) return 'Matches an older reviewed version. Check the latest official notice.';
  return 'No exact match. Even formatting changes can affect a fingerprint. Verify with the issuer.';
}
