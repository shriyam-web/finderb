export const MIN_ADDRESS_LINE1_LENGTH = 5;

export function combineBusinessAddress(line1: string, line2?: string | null): string {
  return [line1.trim(), line2?.trim() ?? ''].filter(Boolean).join(', ');
}

export function validateAddressLine1(value: string): string | null {
  const trimmed = value.trim();
  if (!trimmed) return 'Please enter address line 1.';
  if (trimmed.length < MIN_ADDRESS_LINE1_LENGTH) {
    return `Address line 1 must be at least ${MIN_ADDRESS_LINE1_LENGTH} characters.`;
  }
  return null;
}

export function validateRegistrationAddressLines(line1: string, _line2?: string): string | null {
  return validateAddressLine1(line1);
}

export type StructuredRegistrationAddress = {
  building: string;
  street: string;
  landmark: string;
  postalPin: string;
};

export type FoundRegistrationAddress = StructuredRegistrationAddress & {
  label: string;
};

type GoogleAddressComponent = { long_name?: string; types?: string[] };
type GoogleGeocodeResult = {
  formatted_address?: string;
  types?: string[];
  address_components?: GoogleAddressComponent[];
};

function googleComponent(results: GoogleGeocodeResult[], type: string): string {
  for (const result of results) {
    const match = result.address_components?.find((part) => part.types?.includes(type));
    const value = match?.long_name?.trim();
    if (value) return value;
  }
  return '';
}

function uniqueAddressParts(parts: string[]): string[] {
  const seen = new Set<string>();
  const next: string[] = [];
  for (const part of parts) {
    const trimmed = part.trim();
    const key = trimmed.toLowerCase();
    if (!trimmed || seen.has(key)) continue;
    seen.add(key);
    next.push(trimmed);
  }
  return next;
}

export function foundAddressFromGoogleResults(results: GoogleGeocodeResult[]): FoundRegistrationAddress | null {
  if (!results.length) return null;
  const streetNumber = googleComponent(results, 'street_number');
  const premise = googleComponent(results, 'premise');
  const establishment = googleComponent(results, 'establishment') || googleComponent(results, 'point_of_interest');
  const route = googleComponent(results, 'route');
  const sublocality =
    googleComponent(results, 'sublocality_level_1') ||
    googleComponent(results, 'sublocality') ||
    googleComponent(results, 'neighborhood');
  const neighborhood = googleComponent(results, 'neighborhood');
  const postal = googleComponent(results, 'postal_code').replace(/\D/g, '').slice(0, 6);
  const building = uniqueAddressParts([streetNumber, premise || establishment]).join(', ');
  const street = uniqueAddressParts([route, sublocality]).join(', ');
  const landmark = uniqueAddressParts([
    neighborhood && neighborhood !== sublocality ? neighborhood : '',
    establishment && establishment !== premise ? establishment : '',
  ])[0] || '';
  const label = results[0]?.formatted_address?.trim() || uniqueAddressParts([building, street, landmark, postal]).join(', ');
  if (!building && !street && !landmark && !postal) return null;
  return {
    building,
    street,
    landmark,
    postalPin: /^[1-9]\d{5}$/.test(postal) ? postal : '',
    label,
  };
}

export function foundAddressFromDevicePlace(place: {
  name?: string | null;
  street?: string | null;
  streetNumber?: string | null;
  district?: string | null;
  city?: string | null;
  postalCode?: string | null;
  subregion?: string | null;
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

export function registrationAddressIsBlank(input: Partial<StructuredRegistrationAddress> & { pin?: string }): boolean {
  return ![input.building, input.street, input.landmark, input.postalPin, input.pin]
    .map((part) => (part ?? '').trim())
    .some(Boolean);
}

export function combineStructuredRegistrationAddress(
  input: StructuredRegistrationAddress,
): { addressLine1: string; addressLine2: string } {
  return {
    addressLine1: `${input.building.trim()}, ${input.street.trim()}`,
    addressLine2: `${input.landmark.trim()}, ${input.postalPin.trim()}`,
  };
}

export function validateStructuredRegistrationAddress(
  input: Partial<StructuredRegistrationAddress>,
): Partial<Record<keyof StructuredRegistrationAddress, string>> {
  const errors: Partial<Record<keyof StructuredRegistrationAddress, string>> = {};
  if ((input.building ?? '').trim().length < 2) {
    errors.building = 'Please enter the building number.';
  }
  if ((input.street ?? '').trim().length < 3) {
    errors.street = 'Please enter the street and area.';
  }
  if ((input.landmark ?? '').trim().length < 2) {
    errors.landmark = 'Please enter a nearby landmark.';
  }
  if (!/^[1-9]\d{5}$/.test((input.postalPin ?? '').trim())) {
    errors.postalPin = 'Please enter a 6-digit PIN code.';
  }
  return errors;
}

function normalizePlaceToken(value: string): string {
  return value.trim().toLowerCase().replace(/\s+/g, ' ');
}

function looksLikePincode(value: string): boolean {
  return /^\d{5,6}$/.test(value.trim());
}

/**
 * Card/list label: locality + city (not city + state).
 * Prefer a neighborhood/area from the street address when available.
 */
export function formatLocalityCityLabel(business: {
  city?: string | null;
  state?: string | null;
  location?: string | null;
  businessAddress?: string | null;
}): string {
  const city = business.city?.trim() || '';
  const state = business.state?.trim() || '';
  const storedLocation = business.location?.trim() || '';
  const address = business.businessAddress?.trim() || '';

  const skip = new Set(
    [city, state, 'india']
      .filter(Boolean)
      .map((part) => normalizePlaceToken(part))
  );

  let locality = '';
  if (address) {
    const parts = address
      .split(',')
      .map((part) => part.trim())
      .filter(Boolean)
      .filter((part) => !looksLikePincode(part))
      .filter((part) => !skip.has(normalizePlaceToken(part)));

    // Prefer the last remaining segment (usually area / locality).
    locality = parts[parts.length - 1] || '';
  }

  // If location is already "Locality, City" (not bare "City, State"), reuse locality.
  if (!locality && storedLocation) {
    const parts = storedLocation
      .split(',')
      .map((part) => part.trim())
      .filter(Boolean);

    const isCityStateOnly =
      parts.length === 2 &&
      Boolean(city) &&
      Boolean(state) &&
      normalizePlaceToken(parts[0]) === normalizePlaceToken(city) &&
      normalizePlaceToken(parts[1]) === normalizePlaceToken(state);

    if (!isCityStateOnly && parts.length >= 2) {
      const maybeLocality = parts[0];
      const maybeCity = parts[parts.length - 1];
      if (
        city &&
        normalizePlaceToken(maybeCity) === normalizePlaceToken(city) &&
        !skip.has(normalizePlaceToken(maybeLocality))
      ) {
        locality = maybeLocality;
      } else if (!city && parts.length >= 2) {
        return `${maybeLocality}, ${maybeCity}`;
      }
    }
  }

  if (locality && city) {
    if (normalizePlaceToken(locality) === normalizePlaceToken(city)) return city;
    return `${locality}, ${city}`;
  }
  if (locality) return locality;
  if (city) return city;
  if (storedLocation) {
    // Last resort: strip trailing state when location is "City, State".
    const parts = storedLocation
      .split(',')
      .map((part) => part.trim())
      .filter(Boolean);
    if (
      parts.length === 2 &&
      state &&
      normalizePlaceToken(parts[1]) === normalizePlaceToken(state)
    ) {
      return parts[0];
    }
    return storedLocation;
  }
  return '';
}
