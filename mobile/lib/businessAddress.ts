export type FoundRegistrationAddress = {
  building: string;
  street: string;
  landmark: string;
  postalPin: string;
  label: string;
};

function uniqueAddressParts(parts: Array<string | null | undefined>): string[] {
  const seen = new Set<string>();
  const next: string[] = [];
  for (const part of parts) {
    const trimmed = (part ?? '').trim();
    const key = trimmed.toLowerCase();
    if (!trimmed || seen.has(key)) continue;
    seen.add(key);
    next.push(trimmed);
  }
  return next;
}

export function foundAddressFromDevicePlace(place: {
  name?: string | null;
  street?: string | null;
  streetNumber?: string | null;
  district?: string | null;
  city?: string | null;
  postalCode?: string | null;
}): FoundRegistrationAddress | null {
  const streetNumber = place.streetNumber?.trim() || '';
  const name = place.name?.trim() || '';
  const streetName = place.street?.trim() || '';
  const district = place.district?.trim() || '';
  const city = place.city?.trim() || '';
  const postal = (place.postalCode || '').replace(/\D/g, '').slice(0, 6);
  const building = uniqueAddressParts([
    streetNumber,
    name && name !== streetName && name !== city ? name : '',
  ]).join(', ');
  const street = uniqueAddressParts([streetName, district && district !== city ? district : '']).join(', ');
  const landmark = district && district !== streetName && district !== city ? district : '';
  const label = uniqueAddressParts([building, street, landmark, postal, city]).join(', ');
  if (!building && !street && !landmark && !postal) return null;
  return {
    building,
    street,
    landmark,
    postalPin: /^[1-9]\d{5}$/.test(postal) ? postal : '',
    label,
  };
}

export function registrationAddressIsBlank(input: {
  building?: string;
  street?: string;
  landmark?: string;
  pin?: string;
}): boolean {
  return ![input.building, input.street, input.landmark, input.pin]
    .map((part) => (part ?? '').trim())
    .some(Boolean);
}
