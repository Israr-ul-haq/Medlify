export type Coordinates = { latitude: number; longitude: number };

export type HospitalAddressMatch = {
  label: string;
  street: string;
  city: string;
  postcode: string;
  country: string;
  coordinates?: Coordinates;
};

export function hasValidCoordinates(value: Coordinates) {
  return Number.isFinite(value.latitude) && Math.abs(value.latitude) <= 90
    && Number.isFinite(value.longitude) && Math.abs(value.longitude) <= 180;
}
