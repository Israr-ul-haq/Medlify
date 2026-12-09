export function brandedLoginPath(hospitalId: string) {
  return `/h/${encodeURIComponent(hospitalId)}/login`;
}

export function isHospitalHostname(value: string) {
  return value.length <= 253 && /^(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/i.test(value);
}
