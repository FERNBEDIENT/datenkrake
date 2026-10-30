// The LLM video analysis tags products with English category keys. The kiosk shows them in
// German; "other" says nothing, so it is left out (null).
const CATEGORY_DE: Record<string, string> = {
  software: "Software",
  vacuum: "Saugroboter",
  sensor: "Sensoren",
  energy: "Energie",
  hub: "Zentralen und Bridges",
  network: "Netzwerk",
  light: "Licht",
  camera: "Kameras",
  robot: "Roboter",
  "display-tv": "Displays und TV",
  audio: "Audio",
  lock: "Schlösser",
  wearable: "Wearables",
  "voice-assistant": "Sprachassistenten",
  charger: "Ladegeräte",
};

export function categoryDe(key: string | null | undefined): string | null {
  if (!key || key === "other") return null;
  return CATEGORY_DE[key] ?? key;
}
