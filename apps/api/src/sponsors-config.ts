// Whitelisted sponsors with display names
// Curated list of legitimate smart home / tech brands with high confidence
// Sponsors display as text labels.
export type SponsorInfo = {
  key: string; // lowercase key for matching
  name: string; // display name
};

export const SPONSORS: SponsorInfo[] = [
  { key: "roborock", name: "Roborock" },
  { key: "ecovacs", name: "Ecovacs" },
  { key: "dreame", name: "Dreame" },
  { key: "mova", name: "Mova" },
  { key: "mammotion", name: "Mammotion" },
  { key: "philips hue", name: "Philips Hue" },
  { key: "eve", name: "Eve" },
  { key: "govee", name: "Govee" },
  { key: "shelly", name: "Shelly" },
  { key: "sonoff", name: "Sonoff" },
  { key: "wiz", name: "Wiz" },
  { key: "reolink", name: "Reolink" },
  { key: "blink", name: "Blink" },
  { key: "home assistant", name: "Home Assistant" },
  { key: "homee", name: "Homee" },
  { key: "tuya", name: "Tuya" },
  { key: "avm", name: "AVM (Fritz!Box)" },
  { key: "nuki", name: "Nuki" },
  { key: "tedee", name: "Tedee" },
  { key: "tado", name: "Tado" },
  { key: "sonos", name: "Sonos" },
  { key: "soundcore", name: "Soundcore" },
  { key: "ecoflow", name: "EcoFlow" },
  { key: "jackery", name: "Jackery" },
  { key: "bluetti", name: "Bluetti" },
  { key: "anker solix", name: "Anker Solix" },
  { key: "easee", name: "Easee" },
  { key: "amazon", name: "Amazon" },
  { key: "anker", name: "Anker" },
  { key: "ugreen", name: "UGREEN" },
  { key: "insta360", name: "Insta360" },
  { key: "eufy", name: "Eufy" },
  { key: "ubiquiti", name: "Ubiquiti" },
  { key: "synology", name: "Synology" },
  { key: "devolo", name: "Devolo" },
  { key: "node-red", name: "Node-RED" },
  { key: "espressif", name: "Espressif" },
  { key: "nabu casa", name: "Nabu Casa" },
  { key: "aqara", name: "Aqara" },
  { key: "withings", name: "Withings" },
  { key: "switchbot", name: "SwitchBot" },
  { key: "hellofresh", name: "HelloFresh" },
  { key: "hello fresh", name: "HelloFresh" },
  { key: "nordvpn", name: "NordVPN" },
  { key: "incogni", name: "Incogni" },
  { key: "setapp", name: "Setapp" },
  { key: "blinkist", name: "Blinkist" },
  { key: "readly", name: "Readly" },
  { key: "duolingo", name: "Duolingo" },
  { key: "notion", name: "Notion" },
  { key: "cleanmymac", name: "CleanMyMac" },
  { key: "bitdefender", name: "Bitdefender" },
  { key: "whoop", name: "Whoop" },
  { key: "hostinger", name: "Hostinger" },
  { key: "ionos", name: "Ionos" },
  { key: "netcup", name: "Netcup" },
  { key: "infomaniak", name: "Infomaniak" },
  { key: "trade republic", name: "Trade Republic" },
];

// Create a map for fast lookup
export const SPONSORS_MAP = new Map<string, SponsorInfo>(
  SPONSORS.map(s => [s.key.toLowerCase(), s])
);

/**
 * Normalize and validate a sponsor name against the whitelist.
 * Returns the canonical SponsorInfo if found, null otherwise.
 */
export function validateSponsor(name: string | null): SponsorInfo | null {
  if (!name) return null;

  const normalized = name.trim().toLowerCase();

  // Direct match
  if (SPONSORS_MAP.has(normalized)) {
    return SPONSORS_MAP.get(normalized)!;
  }

  // Partial match (substring check)
  for (const [key, sponsor] of SPONSORS_MAP) {
    if (normalized.includes(key) || key.includes(normalized)) {
      return sponsor;
    }
  }

  return null;
}
