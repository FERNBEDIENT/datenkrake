// Curated smart-home brand / product / protocol lexicon for the co-mention map.
// Keys are the canonical label; values are lowercased aliases matched as whole
// tokens. Kept focused (quality over coverage) — a hand-picked list is far cleaner
// than auto-extracted capitalised words for a domain map.
export const BRAND_LEXICON: Record<string, string[]> = {
  // hubs / platforms
  "Home Assistant": ["home assistant", "homeassistant", "hassio", "hass.io", "hass", "home-assistant"],
  ioBroker: ["iobroker"],
  FHEM: ["fhem"],
  openHAB: ["openhab", "open hab"],
  Homematic: ["homematic", "homematic ip", "hmip", "hm-ip"],
  Loxone: ["loxone"],
  KNX: ["knx"],
  "Node-RED": ["node-red", "node red", "nodered"],
  Homey: ["homey"],
  SmartThings: ["smartthings", "smart things"],
  "Bosch Smart Home": ["bosch smart home", "bosch smarthome"],
  // voice / big tech
  Alexa: ["alexa", "amazon echo", "echo dot", "echo show"],
  "Google Home": ["google home", "google nest", "google assistant"],
  HomeKit: ["homekit", "apple home", "apple homekit"],
  Siri: ["siri"],
  Matter: ["matter"],
  Thread: ["thread"],
  // radios / firmware
  Zigbee: ["zigbee"],
  "Z-Wave": ["z-wave", "zwave", "z wave"],
  MQTT: ["mqtt"],
  Zigbee2MQTT: ["zigbee2mqtt", "z2m"],
  Tasmota: ["tasmota"],
  ESPHome: ["esphome"],
  deCONZ: ["deconz", "conbee", "phoscon"],
  SkyConnect: ["skyconnect"],
  // devices / brands
  "Philips Hue": ["philips hue", "hue"],
  "IKEA Tradfri": ["tradfri", "trådfri", "ikea"],
  Aqara: ["aqara"],
  Xiaomi: ["xiaomi", "mi home", "mihome"],
  Shelly: ["shelly"],
  Sonoff: ["sonoff"],
  Tuya: ["tuya", "smart life", "smartlife"],
  Eve: ["eve"],
  Netatmo: ["netatmo"],
  tado: ["tado"],
  Govee: ["govee"],
  Nuki: ["nuki"],
  "FRITZ!Box": ["fritzbox", "fritz!box", "fritz box", "avm"],
  UniFi: ["unifi", "ubiquiti"],
  Reolink: ["reolink"],
  Ring: ["ring doorbell", "ring video"],
  Eufy: ["eufy"],
  Gardena: ["gardena"],
  Synology: ["synology"],
  "Raspberry Pi": ["raspberry pi", "raspberrypi", "raspi", "rpi"],
  ESP32: ["esp32"],
  ESP8266: ["esp8266", "wemos", "nodemcu"],
  Arduino: ["arduino"],
  Frigate: ["frigate"],
  Proxmox: ["proxmox"],
  // --- extended: more hubs / sticks / firmware ---
  openHABian: ["openhabian"],
  Domoticz: ["domoticz"],
  "ZHA": ["zha"],
  SLZB: ["slzb"],
  WLED: ["wled"],
  "GL.iNet": ["gl.inet", "gl-inet", "glinet"],
  // --- lighting / sensors ---
  Nanoleaf: ["nanoleaf"],
  LIFX: ["lifx"],
  Innr: ["innr"],
  Ledvance: ["ledvance"],
  Paulmann: ["paulmann"],
  Moes: ["moes"],
  Nous: ["nous"],
  SwitchBot: ["switchbot", "switch bot"],
  Meross: ["meross"],
  Lupusec: ["lupusec", "lupus"],
  Somfy: ["somfy"],
  Hörmann: ["hörmann", "hormann"],
  Bosch: ["bosch"],
  Siemens: ["siemens"],
  // --- cameras / security ---
  Annke: ["annke"],
  Hikvision: ["hikvision"],
  Dahua: ["dahua"],
  Frient: ["frient"],
  Wyze: ["wyze"],
  // --- vacuums / mowers ---
  Roborock: ["roborock"],
  Dreame: ["dreame"],
  Ecovacs: ["ecovacs", "deebot"],
  Roomba: ["roomba", "irobot"],
  Worx: ["worx", "landroid"],
  Husqvarna: ["husqvarna", "automower"],
  Segway: ["segway", "navimow"],
  // --- NAS / mini-PC / silicon ---
  QNAP: ["qnap"],
  Unraid: ["unraid"],
  TrueNAS: ["truenas", "freenas"],
  Beelink: ["beelink"],
  Minisforum: ["minisforum"],
  Intel: ["intel"],
  AMD: ["amd", "ryzen"],
  NVIDIA: ["nvidia"],
  // --- energy / heating ---
  tadoX: ["tado x"],
  Viessmann: ["viessmann"],
  "AVM FRITZ!DECT": ["fritz!dect", "fritzdect", "fritz dect"],
};

function escapeRe(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/** Single-token (no-whitespace) brand aliases, lowercased. The keyword map skips these
 * during plain tokenization so each brand is represented by ONE consolidated brand node
 * (all aliases merged) instead of a duplicate generic-word node. */
export function brandAliasTokens(): Set<string> {
  const s = new Set<string>();
  for (const al of Object.values(BRAND_LEXICON)) for (const a of al) if (!/\s/.test(a)) s.add(a);
  return s;
}

export type BrandMatcher = (text: string) => Set<string>;

/** Build a single combined regex over all aliases; returns the set of canonical
 * brand labels present in a piece of text. Aliases are matched as whole tokens
 * (not substrings), case-insensitively. */
export function buildBrandMatcher(): BrandMatcher {
  const aliasToCanon = new Map<string, string>();
  const aliases: string[] = [];
  for (const [canon, al] of Object.entries(BRAND_LEXICON)) {
    for (const a of al) {
      aliasToCanon.set(a, canon);
      aliases.push(a);
    }
  }
  // longest first so multi-word aliases win over their prefixes
  aliases.sort((a, b) => b.length - a.length);
  const re = new RegExp(`(?<![\\p{L}\\p{N}])(${aliases.map(escapeRe).join("|")})(?![\\p{L}\\p{N}])`, "giu");

  return (text: string) => {
    const found = new Set<string>();
    if (!text) return found;
    const m = text.toLowerCase().matchAll(re);
    for (const hit of m) {
      const canon = aliasToCanon.get(hit[1]!);
      if (canon) found.add(canon);
    }
    return found;
  };
}
