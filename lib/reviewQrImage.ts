/** FinderB navy modules, white field, highest error correction so a center mark still scans. */
export function finderBReviewQrUrl(data: string, size: number) {
  const params = new URLSearchParams({
    size: `${size}x${size}`,
    data,
    ecc: 'H',
    color: '153551',
    bgcolor: 'ffffff',
    qzone: '2',
    format: 'png',
  });
  return `https://api.qrserver.com/v1/create-qr-code/?${params.toString()}`;
}
