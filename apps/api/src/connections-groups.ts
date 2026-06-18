// Curated "Verbindungen" (Connections) group pool — hand-managed, not generated.
//
// Each entry is one category: a German label, exactly four words that belong together,
// and a difficulty `rank` (1 = leicht, 2 = mittel, 3 = schwer). At runtime the game
// picks four groups OF THE SAME RANK per puzzle and shuffles their 16 words, so each
// difficulty level draws from its own band and the pool yields many distinct puzzles.
//
// WORD REUSE: a word MAY appear in more than one group (e.g. a brand that anchors two
// categories). The assembler guarantees two groups that share a word are NEVER served
// in the same puzzle (so a tile is never duplicated / never has two right answers).
// The only hard rule per group: exactly four words, all distinct within the group.
//
// Display casing matters — tiles are shown verbatim. Acronyms uppercase (SSL, KNX,
// VLAN), brands as written (Roborock, Philips Hue). To add a category, append
// { label, rank, words: [a, b, c, d] }.

export type CuratedGroup = { label: string; rank: 1 | 2 | 3; words: [string, string, string, string] };

export const CONNECTION_GROUPS: CuratedGroup[] = [
  // ════════════════ RANK 1 — leicht (alltäglich, sofort erkennbar) ════════════════
  { label: "Bodenarten", rank: 1, words: ["Hartboden", "Teppich", "Fliesen", "Fußboden"] },
  { label: "Schmutz & Flecken", rank: 1, words: ["Ketchup", "Flecken", "Verschmutzung", "Staubbeutel"] },
  { label: "Garten", rank: 1, words: ["Rasen", "Gras", "Mäher", "Gartenbewässerung"] },
  { label: "Heimnetz-Hardware", rank: 1, words: ["Router", "Modem", "Switch", "FRITZ!Box"] },
  { label: "Internet-Anschluss", rank: 1, words: ["Glasfaser", "DSL", "Mbit", "Gigabit"] },
  { label: "Betriebssysteme", rank: 1, words: ["Linux", "Ubuntu", "Mint", "Windows"] },
  { label: "Datenträger", rank: 1, words: ["SSD", "NVMe", "HDD", "RAM"] },
  { label: "Prozessoren", rank: 1, words: ["Intel", "AMD", "ARM", "CPU"] },
  { label: "Smarte Lautsprecher", rank: 1, words: ["Sonos", "HomePod", "Echo", "Alexa"] },
  { label: "Apple", rank: 1, words: ["MacBooks", "Safari", "Thunderbolt", "Face-ID"] },
  { label: "Heizung", rank: 1, words: ["Thermostat", "Wärmepumpe", "Heizen", "Raumtemperatur"] },
  { label: "Dokumente", rank: 1, words: ["PDF", "Paperless", "Dokument", "Notizen"] },
  { label: "Gaming", rank: 1, words: ["Gegner", "Mission", "Gameplay", "Freischalten"] },
  { label: "Konsolen & Spiele", rank: 1, words: ["PS5", "Xbox", "Steam", "FPS"] },
  { label: "Auto", rank: 1, words: ["Autobahn", "Kofferraum", "Lenkrad", "Reifen"] },
  { label: "Haushaltsgeräte", rank: 1, words: ["Geschirrspüler", "Backofen", "Sauger", "Wischsauger"] },
  { label: "Haustiere", rank: 1, words: ["Haustiere", "Katzen", "Hunde", "Haare"] },
  { label: "Wochentage", rank: 1, words: ["Montag", "Dienstag", "Mittwoch", "Freitag"] },
  { label: "Himmelsrichtungen", rank: 1, words: ["Norden", "Süden", "Osten", "Westen"] },
  { label: "Möbel", rank: 1, words: ["Couch", "Bett", "Stuhl", "Schrank"] },
  { label: "Räume", rank: 1, words: ["Wohnzimmer", "Esszimmer", "Obergeschoss", "Gartenhaus"] },
  { label: "Tech-Konzerne", rank: 1, words: ["Apple", "Google", "Amazon", "Samsung"] },
  { label: "Plattformen", rank: 1, words: ["YouTube", "Twitch", "Instagram", "TikTok"] },
  { label: "Werkzeug", rank: 1, words: ["Schraube", "Hebel", "Bohrer", "Zange"] },
  { label: "Kleidung", rank: 1, words: ["Hose", "Schuhe", "Rucksack", "Jacke"] },

  // ════════════════ RANK 2 — mittel (Smart-Home-Wissen) ════════════════
  { label: "Saugroboter-Marken", rank: 2, words: ["Roborock", "Ecovacs", "Dreame", "Tineco"] },
  { label: "Wassertanks", rank: 2, words: ["Frischwassertank", "Schmutzwassertank", "Frischwasser", "Reinigungsmittel"] },
  { label: "Reinigungsleistung", rank: 2, words: ["Saugkraft", "Saugleistung", "Kantenreinigung", "Selbstreinigung"] },
  { label: "Wisch-Zubehör", rank: 2, words: ["Wischfunktion", "Wischer", "Lappen", "Seitenbürste"] },
  { label: "Was Roboter blockiert", rank: 2, words: ["Hindernisse", "Klettern", "Gegenstände", "Schuhe"] },
  { label: "Funkstandards", rank: 2, words: ["Zigbee", "Thread", "Matter", "KNX"] },
  { label: "Sensor-Marken", rank: 2, words: ["Aqara", "Shelly", "Sonoff", "Homematic"] },
  { label: "Smart-Home-Plattformen", rank: 2, words: ["Home Assistant", "HomeKit", "Node-RED", "Nabu Casa"] },
  { label: "Dashboard", rank: 2, words: ["Kacheln", "Cards", "Seitenleiste", "Kiosk"] },
  { label: "Zeit-Auslöser", rank: 2, words: ["Sonnenaufgang", "Sonnenuntergang", "Zeitpläne", "Intervall"] },
  { label: "Benutzeroberfläche", rank: 2, words: ["Tabs", "Symbole", "Menüs", "Animationen"] },
  { label: "Photovoltaik", rank: 2, words: ["Wechselrichter", "Solarpanel", "Einspeisung", "Überschuss"] },
  { label: "Stromzählung", rank: 2, words: ["Kilowattstunden", "Eigenverbrauch", "Netzbezug", "Grundlast"] },
  { label: "Netzwerk-Technik", rank: 2, words: ["VLAN", "DHCP", "SSID", "WLAN"] },
  { label: "Virtualisierung", rank: 2, words: ["Proxmox", "Docker", "Container", "Images"] },
  { label: "NAS & Homelab", rank: 2, words: ["Synology", "Unraid", "NAS", "HDDs"] },
  { label: "Grafik & PC", rank: 2, words: ["NVIDIA", "RTX", "Gigabyte", "Mainboard"] },
  { label: "Heimkino", rank: 2, words: ["Dolby", "Atmos", "Heimkino", "Ambilight"] },
  { label: "Licht-Systeme", rank: 2, words: ["Philips Hue", "IKEA Tradfri", "Lightstrip", "RGBW"] },
  { label: "Überwachung", rank: 2, words: ["Überwachungskamera", "Bewegungserkennung", "Kamerabild", "Nachtmodus"] },
  { label: "Kamera-Zubehör", rank: 2, words: ["Sirene", "Snapshot", "Wandhalterung", "Mikrofone"] },
  { label: "Türschloss", rank: 2, words: ["Nuki", "Schloss", "Wohnungstür", "Opener"] },
  { label: "Klima & Luft", rank: 2, words: ["Feuchte", "Lüftungsanlage", "Warmwasser", "Wärme"] },
  { label: "E-Book-Reader", rank: 2, words: ["Tolino", "Kindle", "Kontrast", "Display"] },
  { label: "Tastatur-Eingabe", rank: 2, words: ["Pfeil", "Enter", "Fragezeichen", "Buchstaben"] },
  { label: "Anschlüsse & Kabel", rank: 2, words: ["USB-C", "HDMI", "USB", "Magnetisch"] },
  { label: "Akku & Strom", rank: 2, words: ["Akkustand", "Batterielaufzeit", "Anker", "Spannungsversorgung"] },
  { label: "Maße & Einheiten", rank: 2, words: ["Quadratmeter", "Zentimeter", "Kilometer", "Pascal"] },
  { label: "Software-Updates", rank: 2, words: ["Releases", "Veröffentlichung", "Neuerung", "Update"] },
  { label: "Dateien & Backups", rank: 2, words: ["Export", "Kopie", "Snapshot", "Backup"] },
  { label: "Material & Bau", rank: 2, words: ["Aluminium", "Materialien", "Stein", "Kunststoff"] },
  { label: "Befestigung", rank: 2, words: ["Magneten", "Wandhalterung", "Stange", "Saugnapf"] },
  { label: "Streaming-Geräte", rank: 2, words: ["Chromecast", "Fire TV", "Apple TV", "Shield"] },
  { label: "Browser", rank: 2, words: ["Chrome", "Firefox", "Edge", "Safari"] },

  // ════════════════ RANK 3 — schwer (Jargon, Modellcodes, Fallen) ════════════════
  { label: "Saugroboter-Modelle", rank: 3, words: ["L10s", "Qrevo", "Saros", "Z60"] },
  { label: "Saugroboter-Marken II", rank: 3, words: ["Narwal", "Eufy", "Mova", "Switchbot"] },
  { label: "Mähroboter-Navigation", rank: 3, words: ["RTK", "Satelliten", "Antennen", "Bahnen"] },
  { label: "Mähroboter-Marken", rank: 3, words: ["Luba", "Yuka", "Navimow", "Mammotion"] },
  { label: "Zigbee-Integrationen", rank: 3, words: ["Zigbee2MQTT", "ZHA", "Tasmota", "MQTT"] },
  { label: "HA-Entitäten", rank: 3, words: ["Binary", "State", "Template", "Trigger"] },
  { label: "YAML-Syntax", rank: 3, words: ["Leerzeichen", "Klammern", "Anführungszeichen", "Doppelpunkt"] },
  { label: "Automatisierungs-Bausteine", rank: 3, words: ["Blueprints", "Baustein", "Alias", "Attribut"] },
  { label: "Entwickler-Begriffe", rank: 3, words: ["Class", "Platform", "Action", "Type"] },
  { label: "HA-Konzepte", rank: 3, words: ["Szenen", "Automationen", "Skripte", "Helfer"] },
  { label: "Debugging", rank: 3, words: ["Scripts", "Logs", "Fehlermeldung", "Restart"] },
  { label: "Linux-Befehle", rank: 3, words: ["sudo", "grep", "nano", "chmod"] },
  { label: "Docker-Begriffe", rank: 3, words: ["Volume", "Compose", "Registry", "Daemon"] },
  { label: "Energiespeicher", rank: 3, words: ["Batteriespeicher", "Solarbank", "Solix", "Balkonkraftwerk"] },
  { label: "Stromnetz", rank: 3, words: ["Stromtarif", "Stromnetz", "Hausnetz", "Nulleinspeisung"] },
  { label: "Strom-Technik", rank: 3, words: ["Spannung", "Ampere", "Watt", "Phasen"] },
  { label: "UniFi-Welt", rank: 3, words: ["UniFi", "Protect", "Heimnetzwerk", "VLANs"] },
  { label: "Netzwerk-Protokolle", rank: 3, words: ["TCP", "UDP", "DNS", "IP"] },
  { label: "IT-Sicherheit", rank: 3, words: ["VPN", "Firewall", "Tunnel", "Proxy"] },
  { label: "Anmeldung & Sicherheit", rank: 3, words: ["SSL", "Zertifikat", "Passkeys", "Authentifizierung"] },
  { label: "Speicher-Schnittstellen", rank: 3, words: ["SATA", "PCIe", "M.2", "Thunderbolt"] },
  { label: "Datei-Formate", rank: 3, words: ["JSON", "XML", "CSV", "TOML"] },
];
