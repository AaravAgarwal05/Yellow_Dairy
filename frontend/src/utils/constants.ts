export interface MPCity {
  name: string;
  district: string;
  latitude: number;
  longitude: number;
}

export const MP_CITIES: MPCity[] = [
  { name: "Bhopal", district: "Bhopal", latitude: 23.2599, longitude: 77.4126 },
  { name: "Indore", district: "Indore", latitude: 22.7196, longitude: 75.8577 },
  { name: "Jabalpur", district: "Jabalpur", latitude: 23.1815, longitude: 79.9864 },
  { name: "Gwalior", district: "Gwalior", latitude: 26.2183, longitude: 78.1828 },
  { name: "Ujjain", district: "Ujjain", latitude: 23.1765, longitude: 75.7885 },
  { name: "Sagar", district: "Sagar", latitude: 23.8388, longitude: 78.7378 },
];

export const DEFAULT_MP_CENTER: [number, number] = [23.2599, 77.4126];
