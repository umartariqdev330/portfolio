export const ridgeTelescope = {
  id: "telescope",
  name: "Ridge Telescope",
  label: "Ridge telescope",
  action: "Observe",
  description: "Look out over the town from the stargazing terrace.",
  x: 80,
  z: -70,
  radius: 2.05,
  district: "mountain",
} as const;

export const townStops = [
  {
    id: "basketball",
    name: "Basketball Court",
    label: "Basketball",
    action: "Shoot",
    description: "Aim and shoot from the painted line.",
    x: 57,
    z: 52,
    radius: 2.2,
    district: "recreation",
  },
  {
    id: "football",
    name: "Football Ground",
    label: "Football",
    action: "Play",
    description: "Take a penalty or reset the ball.",
    x: 79,
    z: 55,
    radius: 2.25,
    district: "recreation",
  },
  {
    id: "park",
    name: "Juniper Park Bench",
    label: "Juniper Park",
    action: "Rest",
    description: "Sit on the garden bench and take in the park.",
    x: 48,
    z: 43,
    radius: 1.8,
    district: "recreation",
  },
  {
    id: "cafe",
    name: "Wild Fig Café Counter",
    label: "Wild Fig Café",
    action: "Order",
    description: "Talk to the barista and choose a virtual drink.",
    x: 76,
    z: 22.4,
    radius: 2.2,
    district: "recreation",
  },
  {
    id: "fishing",
    name: "Fisherman's Landing",
    label: "Fishing landing",
    action: "Fish",
    description: "Cast from the dock and see what bites.",
    x: -56,
    z: 38.5,
    radius: 2,
    district: "waterfront",
  },
  ridgeTelescope,
] as const;

export type ActivityId = (typeof townStops)[number]["id"];
export type TownStopId = ActivityId;

export const parkSeat = { x: 48, z: 42.16, heading: 2.895 } as const;

export const cafeDrinks = [
  { id: "espresso", label: "Espresso", description: "A short, dark coffee in a porcelain cup." },
  { id: "chai", label: "Cardamom chai", description: "Warm black tea with milk and cardamom." },
  { id: "mint", label: "Mint lemonade", description: "Lemon and fresh mint served over ice." },
] as const;

export type ActivityInput = { aim?: number; power?: number; choice?: string };
export type ActivityStart = {
  message: string;
  facing?: number;
  /** Time in seconds for an on-screen result. */
  duration?: number;
  seat?: typeof parkSeat;
};
