// Curated "Verbindungen" (Connections) group pool — hand-managed, not generated.
//
// EVERY group carries exactly FIVE words. The board is square and its size is set by the
// difficulty band; the assembler samples that many words PER GROUP from the five:
//   band 1 (leicht) → 3 groups, 3 of 5 words each → 3×3 = 9 tiles
//   band 2 (mittel) → 4 groups, 4 of 5 words each → 4×4 = 16 tiles
//   band 3 (schwer) → 5 groups, all 5 words each  → 5×5 = 25 tiles
// So a group only ever needs five sensible members; the easier levels just show a random
// subset of them. The `rank` is the group's intrinsic difficulty and bands are CUMULATIVE
// (leicht = rank 1, mittel = ranks 1-2, schwer = all), giving an easy→hard gradient.
//
// WORD REUSE: a word MAY appear in more than one group (e.g. a brand that anchors two
// categories). The assembler guarantees two groups that share a word are NEVER served in
// the same puzzle (so a tile is never duplicated / never has two right answers). The only
// hard rule per group: exactly five words, all distinct within the group.
//
// Display casing matters — tiles are shown verbatim. Acronyms uppercase (SSL, KNX, VLAN),
// brands as written (Roborock, Philips Hue). To add a category, append
// { label, rank, words: [a, b, c, d, e] } with exactly five words.

export type CuratedGroup = { label: string; rank: 1 | 2 | 3; words: string[] };

export const CONNECTION_GROUPS: CuratedGroup[] = [
  // ════════════════ RANK 1 — leicht (alltäglich, sofort erkennbar) ════════════════
  { label: "Bodenarten", rank: 1, words: ["Hartboden", "Teppich", "Fliesen", "Parkett", "Laminat"] },
  { label: "Garten", rank: 1, words: ["Rasen", "Gras", "Mäher", "Hecke", "Beet"] },
  { label: "Heimnetz-Hardware", rank: 1, words: ["Router", "Modem", "Repeater", "Access Point", "FRITZ!Box"] },
  { label: "Internet-Anschluss", rank: 1, words: ["Glasfaser", "DSL", "Gigabit", "Kabel", "Mbit"] },
  { label: "Betriebssysteme", rank: 1, words: ["Linux", "Ubuntu", "Windows", "macOS", "Android"] },
  { label: "Datenträger", rank: 1, words: ["SSD", "HDD", "RAM", "USB-Stick", "SD-Karte"] },
  { label: "Prozessoren", rank: 1, words: ["Intel", "AMD", "ARM", "CPU", "Snapdragon"] },
  { label: "Smarte Lautsprecher", rank: 1, words: ["Sonos", "Echo", "Alexa", "HomePod", "Nest"] },
  { label: "Heizung", rank: 1, words: ["Thermostat", "Heizkörper", "Fußbodenheizung", "Raumtemperatur", "Heizen"] },
  { label: "Konsolen & Gaming", rank: 1, words: ["PS5", "Xbox", "Steam", "Nintendo", "Handheld"] },
  { label: "Auto", rank: 1, words: ["Autobahn", "Lenkrad", "Reifen", "Kofferraum", "Motor"] },
  { label: "Haushaltsgeräte", rank: 1, words: ["Geschirrspüler", "Backofen", "Waschmaschine", "Kühlschrank", "Mikrowelle"] },
  { label: "Wochentage", rank: 1, words: ["Montag", "Dienstag", "Mittwoch", "Donnerstag", "Freitag"] },
  { label: "Monate", rank: 1, words: ["Januar", "Februar", "März", "April", "Mai"] },
  { label: "Möbel", rank: 1, words: ["Couch", "Bett", "Schrank", "Stuhl", "Tisch"] },
  { label: "Räume", rank: 1, words: ["Wohnzimmer", "Küche", "Schlafzimmer", "Badezimmer", "Flur"] },
  { label: "Tech-Konzerne", rank: 1, words: ["Apple", "Google", "Samsung", "Microsoft", "Amazon"] },
  { label: "Plattformen", rank: 1, words: ["YouTube", "Twitch", "TikTok", "Instagram", "Reddit"] },
  { label: "Werkzeug", rank: 1, words: ["Schraube", "Bohrer", "Zange", "Hammer", "Säge"] },
  { label: "Kleidung", rank: 1, words: ["Hose", "Schuhe", "Jacke", "Hemd", "Mütze"] },
  { label: "Obst", rank: 1, words: ["Apfel", "Banane", "Birne", "Kirsche", "Traube"] },
  { label: "Farben", rank: 1, words: ["Rot", "Grün", "Blau", "Gelb", "Schwarz"] },
  { label: "Wetter", rank: 1, words: ["Regen", "Sonne", "Wind", "Schnee", "Nebel"] },
  { label: "Himmelsrichtungen", rank: 1, words: ["Norden", "Süden", "Osten", "Westen", "Nordwest"] },
  { label: "Getränke", rank: 1, words: ["Wasser", "Kaffee", "Tee", "Saft", "Limo"] },
  { label: "Gemüse", rank: 1, words: ["Tomate", "Gurke", "Karotte", "Paprika", "Zwiebel"] },
  { label: "Körperteile", rank: 1, words: ["Hand", "Fuß", "Kopf", "Arm", "Bein"] },
  { label: "Tiere", rank: 1, words: ["Hund", "Katze", "Pferd", "Kuh", "Schaf"] },
  { label: "Sportarten", rank: 1, words: ["Fußball", "Tennis", "Schwimmen", "Radfahren", "Laufen"] },
  { label: "Musikinstrumente", rank: 1, words: ["Gitarre", "Klavier", "Schlagzeug", "Geige", "Flöte"] },
  { label: "Verkehrsmittel", rank: 1, words: ["Auto", "Bus", "Bahn", "Fahrrad", "Flugzeug"] },
  { label: "Küchengeräte", rank: 1, words: ["Toaster", "Wasserkocher", "Mixer", "Kaffeemaschine", "Herd"] },
  { label: "Bürobedarf", rank: 1, words: ["Stift", "Papier", "Schere", "Locher", "Ordner"] },
  { label: "Smartphone-Marken", rank: 1, words: ["iPhone", "Pixel", "Xiaomi", "Nothing", "OnePlus"] },
  { label: "Wohnen", rank: 1, words: ["Fenster", "Tür", "Wand", "Decke", "Treppe"] },
  { label: "Beleuchtung", rank: 1, words: ["Lampe", "Kerze", "Taschenlampe", "Laterne", "Glühbirne"] },
  { label: "Audio-Bedienung", rank: 1, words: ["Play", "Pause", "Stop", "Lauter", "Leiser"] },
  { label: "Umgangssprachliches Internet", rank: 1, words: ["WLAN", "WiFi", "Netz", "Online", "Web"] },
  { label: "Sicherheit im Alltag", rank: 1, words: ["Passwort", "PIN", "Fingerabdruck", "Code", "Sperre"] },
  { label: "Bildschirm-Eigenschaften", rank: 1, words: ["Auflösung", "Helligkeit", "Kontrast", "Frequenz", "Diagonale"] },
  { label: "Lichtfarben", rank: 1, words: ["Warmweiß", "Kaltweiß", "Tageslicht", "Bunt", "Neutralweiß"] },
  { label: "Klassische Passwörter", rank: 1, words: ["123456", "Passwort", "Admin:admin", "test123", "0000"] },
  { label: "Namen von Sprachassistenten", rank: 1, words: ["Alexa", "Siri", "Jarvis", "Bixby", "Cortana"] },
  { label: "Analoges Fernsehen", rank: 1, words: ["Testbild", "Teletext", "Sendeschluss", "Dauerwerbesendung", "Programmvorschau"] },

  // ════════════════ RANK 2 — mittel (Smart-Home-Wissen) ════════════════
  { label: "Saugroboter-Marken", rank: 2, words: ["Roborock", "Ecovacs", "Dreame", "Tineco", "Eufy"] },
  { label: "Reinigungsleistung", rank: 2, words: ["Saugkraft", "Saugleistung", "Kantenreinigung", "Selbstreinigung", "Wischfunktion"] },
  { label: "Wassertanks & Wischen", rank: 2, words: ["Frischwassertank", "Schmutzwassertank", "Wischer", "Lappen", "Seitenbürste"] },
  { label: "Funkstandards", rank: 2, words: ["Zigbee", "Thread", "Matter", "KNX", "Z-Wave"] },
  { label: "Sensor-Marken", rank: 2, words: ["Aqara", "Shelly", "Sonoff", "Homematic", "Tuya"] },
  { label: "Smart-Home-Plattformen", rank: 2, words: ["Home Assistant", "HomeKit", "Node-RED", "Nabu Casa", "ioBroker"] },
  { label: "Dashboard", rank: 2, words: ["Kacheln", "Cards", "Seitenleiste", "Kiosk", "Ansichten"] },
  { label: "Zeit-Auslöser", rank: 2, words: ["Sonnenaufgang", "Sonnenuntergang", "Zeitpläne", "Intervall", "Countdown"] },
  { label: "Photovoltaik", rank: 2, words: ["Wechselrichter", "Solarpanel", "Einspeisung", "Überschuss", "Modul"] },
  { label: "Stromzählung", rank: 2, words: ["Kilowattstunden", "Eigenverbrauch", "Netzbezug", "Grundlast", "Lastspitze"] },
  { label: "Netzwerk-Technik", rank: 2, words: ["VLAN", "DHCP", "SSID", "WLAN", "Subnetz"] },
  { label: "Virtualisierung", rank: 2, words: ["Proxmox", "Docker", "Container", "Images", "LXC"] },
  { label: "NAS & Homelab", rank: 2, words: ["Synology", "Unraid", "NAS", "TrueNAS", "RAID"] },
  { label: "Grafik & PC", rank: 2, words: ["NVIDIA", "RTX", "Gigabyte", "Mainboard", "Netzteil"] },
  { label: "Heimkino", rank: 2, words: ["Dolby", "Atmos", "Beamer", "Ambilight", "Soundbar"] },
  { label: "Licht-Systeme", rank: 2, words: ["Philips Hue", "IKEA Tradfri", "Lightstrip", "RGBW", "Nanoleaf"] },
  { label: "Überwachung", rank: 2, words: ["Überwachungskamera", "Bewegungserkennung", "Kamerabild", "Nachtmodus", "Aufzeichnung"] },
  { label: "Türschloss", rank: 2, words: ["Nuki", "Schloss", "Wohnungstür", "Opener", "Fingerabdruck"] },
  { label: "Klima & Luft", rank: 2, words: ["Luftfeuchte", "Lüftungsanlage", "CO2", "Luftreiniger", "Klimaanlage"] },
  { label: "E-Book-Reader", rank: 2, words: ["Tolino", "Kindle", "Kontrast", "Display", "Beleuchtung"] },
  { label: "Anschlüsse & Kabel", rank: 2, words: ["USB-C", "HDMI", "USB", "Ethernet", "DisplayPort"] },
  { label: "Akku & Strom", rank: 2, words: ["Akkustand", "Batterielaufzeit", "Anker", "Powerstation", "Ladegerät"] },
  { label: "Streaming-Geräte", rank: 2, words: ["Chromecast", "Fire TV", "Apple TV", "Shield", "Roku"] },
  { label: "Browser", rank: 2, words: ["Chrome", "Firefox", "Edge", "Safari", "Brave"] },
  { label: "Energiemanagement", rank: 2, words: ["Lastmanagement", "Wallbox", "Notstrom", "Pufferspeicher", "Smart Meter"] },
  { label: "Heizungssteuerung", rank: 2, words: ["Heizprofil", "Absenkung", "Vorlauf", "Heizkurve", "Zeitplan"] },
  { label: "Saugroboter-Funktionen", rank: 2, words: ["Absaugstation", "Mopp-Lift", "Teppicherkennung", "Hinderniserkennung", "Auto-Entleerung"] },
  { label: "Sprachassistenten", rank: 2, words: ["Alexa", "Google Assistant", "Siri", "Bixby", "Assist"] },
  { label: "Datenbanken", rank: 2, words: ["InfluxDB", "MariaDB", "PostgreSQL", "SQLite", "Redis"] },
  { label: "Monitoring", rank: 2, words: ["Grafana", "Prometheus", "Uptime Kuma", "Glances", "Netdata"] },
  { label: "Automations-Auslöser", rank: 2, words: ["Bewegung", "Tür", "Zeit", "Helligkeit", "Anwesenheit"] },
  { label: "Mediaserver", rank: 2, words: ["Plex", "Jellyfin", "Emby", "Kodi", "Sonarr"] },
  { label: "Wetterdaten", rank: 2, words: ["Temperatur", "Luftdruck", "Niederschlag", "UV-Index", "Windgeschwindigkeit"] },
  { label: "Steckdosen", rank: 2, words: ["Zwischenstecker", "Funksteckdose", "Mehrfachsteckdose", "Messsteckdose", "Außensteckdose"] },
  { label: "Kameratypen", rank: 2, words: ["Türklingel", "Indoor", "Outdoor", "PTZ", "Wildkamera"] },
  { label: "HA-Add-ons", rank: 2, words: ["Mosquitto", "ESPHome", "File Editor", "Terminal", "Samba"] },
  { label: "Mikrocontroller", rank: 2, words: ["ESP32", "ESP8266", "Arduino", "Raspberry Pi", "Pico"] },
  { label: "Backup-Ziele", rank: 2, words: ["Google Drive", "Nextcloud", "OneDrive", "Dropbox", "S3"] },
  // General medium-tech literacy — not smart-home specific, but a notch above leicht.
  { label: "Schrauben-Antriebe (Bits)", rank: 2, words: ["Torx", "Innensechskant", "Schlitz", "Kreuzschlitz", "Pozidriv"] },
  { label: "Batterie-Zellformate", rank: 2, words: ["18650", "AA", "AAA", "9-Volt-Block", "Autobatterie"] },
  { label: "Bilddatei-Endungen", rank: 2, words: ["PNG", "JPEG", "WEBP", "GIF", "SVG"] },
  { label: "Audio-Dateiformate", rank: 2, words: ["MP3", "FLAC", "WAV", "AAC", "OGG"] },
  { label: "Klassische Windows-Versionen", rank: 2, words: ["XP", "Vista", "95", "98", "2000"] },
  { label: "Elektronik-Zertifikate", rank: 2, words: ["CE", "GS", "RoHS", "TÜV", "FCC"] },
  { label: "HA-Zeit-Trigger", rank: 2, words: ["Sonnenaufgang", "Sonnenuntergang", "Täglich", "Wöchentlich", "Stündlich"] },
  { label: "Drahtlose Übertragungen", rank: 2, words: ["WLAN", "Bluetooth", "NFC", "Infrarot", "Funk"] },
  { label: "E-Mobilität", rank: 2, words: ["Wallbox", "CCS2", "Ladestation", "Reichweitenangst", "Hybrid"] },
  { label: "Komponenten im Netzwerkschrank", rank: 2, words: ["Patchpanel", "Switch", "Steckdosenleiste", "Fachboden", "Kabelführung"] },
  { label: "Festnetztelefon", rank: 2, words: ["Wählscheibe", "Hörer", "Spiralkabel", "Telefonbuch", "TAE-Dose"] },

  // ════════════════ RANK 3 — schwer (Jargon, Modellcodes, Fallen) ════════════════
  { label: "Saugroboter-Modelle", rank: 3, words: ["L10s", "Qrevo", "Saros", "Z60", "X40"] },
  { label: "Saugroboter-Marken II", rank: 3, words: ["Narwal", "Eufy", "Mova", "Switchbot", "Yeedi"] },
  { label: "Mähroboter-Marken", rank: 3, words: ["Luba", "Yuka", "Navimow", "Mammotion", "Sunseeker"] },
  { label: "Mähroboter-Navigation", rank: 3, words: ["RTK", "Satelliten", "Antennen", "Bahnen", "GPS"] },
  { label: "Zigbee-Integrationen", rank: 3, words: ["Zigbee2MQTT", "ZHA", "Tasmota", "MQTT", "deCONZ"] },
  { label: "HA-Konzepte", rank: 3, words: ["Szenen", "Automationen", "Skripte", "Helfer", "Blueprints"] },
  { label: "HA-Entitäten", rank: 3, words: ["sensor", "light", "climate", "cover", "binary_sensor"] },
  { label: "HA-Automation-YAML", rank: 3, words: ["alias", "trigger", "condition", "action", "service"] },
  { label: "Linux-Befehle", rank: 3, words: ["sudo", "grep", "nano", "chmod", "ssh"] },
  { label: "Docker-Begriffe", rank: 3, words: ["Volume", "Compose", "Registry", "Daemon", "Image"] },
  { label: "Reverse Proxy", rank: 3, words: ["Nginx", "Traefik", "Caddy", "Cloudflare", "DuckDNS"] },
  { label: "Energiespeicher", rank: 3, words: ["Batteriespeicher", "Solarbank", "Solix", "Balkonkraftwerk", "Nulleinspeisung"] },
  { label: "Strom-Technik", rank: 3, words: ["Spannung", "Ampere", "Watt", "Phasen", "Ohm"] },
  { label: "Wärmepumpe-Technik", rank: 3, words: ["COP", "Vorlauftemperatur", "Kältemittel", "Verdichter", "Jahresarbeitszahl"] },
  { label: "UniFi-Welt", rank: 3, words: ["UniFi", "Protect", "Dream Machine", "VLANs", "Cloud Key"] },
  { label: "Netzwerk-Protokolle", rank: 3, words: ["TCP", "UDP", "DNS", "IP", "ICMP"] },
  { label: "IT-Sicherheit", rank: 3, words: ["VPN", "Firewall", "Tunnel", "Proxy", "NAT"] },
  { label: "Anmeldung & Sicherheit", rank: 3, words: ["SSL", "Zertifikat", "Passkeys", "OAuth", "Token"] },
  { label: "Speicher-Schnittstellen", rank: 3, words: ["SATA", "PCIe", "M.2", "Thunderbolt", "NVMe"] },
  { label: "Datei-Formate", rank: 3, words: ["JSON", "XML", "CSV", "TOML", "YAML"] },
  { label: "ESPHome-Begriffe", rank: 3, words: ["lambda", "substitutions", "gpio", "ota", "logger"] },
  { label: "MQTT-Begriffe", rank: 3, words: ["publish", "subscribe", "broker", "payload", "retain"] },
  { label: "Z-Wave-Begriffe", rank: 3, words: ["Inclusion", "Association", "Z-Wave JS", "Controller", "Node"] },
  { label: "Netzwerk-Geräte", rank: 3, words: ["Switch", "Gateway", "Bridge", "PoE", "Uplink"] },
  { label: "HTTP-Statuscodes", rank: 3, words: ["200", "301", "404", "500", "403"] },
  { label: "Git-Begriffe", rank: 3, words: ["commit", "branch", "merge", "push", "pull"] },
  { label: "Verschlüsselung", rank: 3, words: ["AES", "RSA", "TLS", "SHA", "PGP"] },
  { label: "Mess-Einheiten", rank: 3, words: ["Lux", "Hektopascal", "Mikrogramm", "ppm", "Dezibel"] },
  { label: "Wechselrichter-Marken", rank: 3, words: ["Fronius", "SMA", "Huawei", "Victron", "Growatt"] },
  { label: "Funk-Technik", rank: 3, words: ["LoRaWAN", "Bluetooth", "NFC", "Infrarot", "Sub-GHz"] },
  { label: "Raspberry-Pi-Welt", rank: 3, words: ["Raspbian", "GPIO", "microSD", "DietPi", "HAT"] },
  { label: "Container-Orchestrierung", rank: 3, words: ["Kubernetes", "Portainer", "Swarm", "Helm", "Pod"] },
  { label: "Log-Level", rank: 3, words: ["debug", "info", "warning", "error", "critical"] },
  { label: "SQL-Befehle", rank: 3, words: ["SELECT", "INSERT", "UPDATE", "DELETE", "JOIN"] },
  { label: "HA-Statistiken", rank: 3, words: ["mean", "min", "max", "sum", "state_class"] },
  // Number/code soup — units, prefixes and slashes are stripped on purpose, so a port, a
  // status code, a chmod octal, a RAID level and a colour temperature all read as bare
  // numbers. Nothing in the token tells you which group it belongs to.
  { label: "Standard-Ports", rank: 3, words: ["22", "443", "1883", "8123", "32400"] },
  { label: "chmod-Rechte", rank: 3, words: ["755", "644", "777", "600", "700"] },
  { label: "Private IP-Bereiche", rank: 3, words: ["192", "10", "172", "127", "169"] },
  { label: "DNS-Record-Typen", rank: 3, words: ["A", "AAAA", "CNAME", "MX", "TXT"] },
  { label: "HTTP-Methoden", rank: 3, words: ["GET", "POST", "PUT", "DELETE", "PATCH"] },
  { label: "WLAN-Generationen", rank: 3, words: ["4", "5", "6", "6E", "7"] },
  { label: "Netzwerk-Kabel", rank: 3, words: ["5e", "6", "6a", "7", "8"] },
  { label: "RAID-Level", rank: 3, words: ["0", "1", "5", "6", "10"] },
  { label: "Farbtemperatur", rank: 3, words: ["2700", "3000", "4000", "5000", "6500"] },
  { label: "Funkfrequenzen", rank: 3, words: ["433", "868", "915", "2400", "5000"] },
  { label: "Knopfzellen (CR-Typen)", rank: 3, words: ["2032", "2025", "2450", "2016", "1632"] },
  { label: "Linux-Verzeichnisse", rank: 3, words: ["etc", "var", "opt", "home", "usr"] },

  // Sibling traps — these mirror the theme of groups that already exist (vacuum brands,
  // smart-home platforms, distros, databases …). The words differ, but a board can hold
  // TWO robot-brand groups or TWO platform groups at once, so a tile that "obviously" is
  // a vacuum brand could belong to either.
  { label: "Saugroboter-Marken III", rank: 3, words: ["iRobot", "Roomba", "Neato", "Proscenic", "Bissell"] },
  { label: "Smart-Home-Plattformen II", rank: 3, words: ["OpenHAB", "Domoticz", "FHEM", "Homey", "SmartThings"] },
  { label: "Linux-Distributionen", rank: 3, words: ["Debian", "Arch", "Fedora", "Manjaro", "openSUSE"] },
  { label: "Datenbanken II", rank: 3, words: ["MongoDB", "CouchDB", "TimescaleDB", "ClickHouse", "Cassandra"] },
  { label: "Einplatinencomputer", rank: 3, words: ["Odroid", "Banana Pi", "Orange Pi", "Rock Pi", "Tinker Board"] },
  { label: "Tunnel-Dienste", rank: 3, words: ["Tailscale", "WireGuard", "ngrok", "ZeroTier", "Headscale"] },
  { label: "PV-Speicher-Marken", rank: 3, words: ["Zendure", "EcoFlow", "Bluetti", "Jackery", "Delta"] },
  { label: "Container-Tools", rank: 3, words: ["Podman", "containerd", "runc", "CRI-O", "Buildah"] },

  // More schwer groups — networking CLI, electrical/Sicherungskasten, observability,
  // auth and German smart-home brands. Several overlap a word with an existing group
  // (deliberate sibling traps; the assembler keeps the two apart on a board).
  { label: "Netzwerk-Werkzeuge (CLI)", rank: 3, words: ["ping", "traceroute", "nslookup", "dig", "nmap"] },
  { label: "ASCII-Steuerzeichen", rank: 3, words: ["CR", "LF", "NUL", "EOF", "ESC"] },
  { label: "TCP-Flags", rank: 3, words: ["SYN", "ACK", "FIN", "RST", "PSH"] },
  { label: "Linux-Dateisysteme", rank: 3, words: ["ext4", "Btrfs", "XFS", "ZFS", "F2FS"] },
  { label: "VPN-Protokolle", rank: 3, words: ["OpenVPN", "IPsec", "WireGuard", "L2TP", "PPTP"] },
  { label: "EAP-Authentifizierung", rank: 3, words: ["EAP-TLS", "PEAP", "TTLS", "EAP-MSCHAPv2", "LEAP"] },
  { label: "WLAN-Antennen", rank: 3, words: ["Omnidirektional", "Richtantenne", "Gain", "dBi", "MIMO"] },
  { label: "2FA-Methoden", rank: 3, words: ["TOTP", "Google Authenticator", "Backup-Code", "QR-Code", "YubiKey"] },
  { label: "InfluxDB-Begriffe", rank: 3, words: ["measurement", "field", "tag", "series", "retention"] },
  { label: "Prometheus-Metriktypen", rank: 3, words: ["counter", "gauge", "histogram", "summary", "bucket"] },
  { label: "HA-Dashboard-Layouts", rank: 3, words: ["masonry", "sidebar", "panel", "sections", "grid"] },
  { label: "Shelly-Modelle", rank: 3, words: ["1PM", "2PM", "EM", "UNI", "i4"] },
  { label: "Smarte Leuchtmittel-Marken", rank: 3, words: ["Philips Hue", "WiZ", "Innr", "Tint", "Ledvance"] },
  { label: "Smarte Audio-Ökosysteme", rank: 3, words: ["Sonos", "Spotify", "Snapcast", "Music Assistant", "Squeezebox"] },
  { label: "Unterputz-Schalterhersteller", rank: 3, words: ["Gira", "Jung", "Busch-Jaeger", "Merten", "Berker"] },
  { label: "Balkonkraftwerk-Komponenten", rank: 3, words: ["Schuko", "Wieland", "DTU", "MC4", "Modulwechselrichter"] },
  { label: "Schutzeinrichtungen (Sicherungskasten)", rank: 3, words: ["RCD", "MCB", "AFDD", "ÜSA", "RCBO"] },
  { label: "Aderfarben (Drehstrom)", rank: 3, words: ["Braun", "Schwarz", "Grau", "Blau", "Grün-Gelb"] },
  { label: "Installationskabel-Typen", rank: 3, words: ["NYM-J", "NYY-J", "H07RN-F", "NYIF-J", "J-Y(St)Y"] },
  { label: "Aktor-Formfaktoren", rank: 3, words: ["Hutschiene", "Unterputz", "Aufputz", "Zwischenstecker", "Reiheneinbau"] },
  { label: "USB-Steckertypen", rank: 3, words: ["A", "B", "C", "Mini", "Micro"] },
  { label: "Video-Codecs", rank: 3, words: ["H.264", "H.265", "AV1", "VP9", "ProRes"] },
  { label: "Apple Produkt-Varianten", rank: 3, words: ["Pro", "Max", "Air", "Mini", "Plus"] }, // bei iPhone/Mac/iPad/AirPods
  { label: "Batterie-Kennwerte (BMS)", rank: 3, words: ["SoC", "SoH", "SoF", "DoD", "BMS"] }, // State of Charge/Health/Function, Depth of Discharge
  { label: "Verkabelungs-Topologien", rank: 3, words: ["Stern", "Bus", "Ring", "Baum", "Vermascht"] },
  { label: "SFP-Transceiver-Formfaktoren", rank: 3, words: ["SFP", "SFP+", "QSFP", "QSFP+", "OSFP"] }, // 1G bis 800G
  { label: "IP-Telefonie (VoIP)", rank: 3, words: ["SIP", "RTP", "STUN", "TURN", "VoIP"] },
  { label: "Glasfaser-Ausbaustufen", rank: 3, words: ["FTTH", "FTTB", "FTTC", "FTTN", "FTTO"] }, // Home, Building, Curb, Node, Office
  { label: "Mikrocontroller-Pins", rank: 3, words: ["VCC", "GND", "TX", "RX", "SDA"] },

  // Storage-media trap — all 15 are data storage, split only by physical principle
  // (flash / magnetic / optical). Shared tokens (SSD, HDD, USB-Stick, microSD) match
  // existing groups exactly, so those never co-serve; the three below share nothing with
  // each other and can all land on one board.
  { label: "Halbleiter-Speicher", rank: 3, words: ["NVMe", "SSD", "USB-Stick", "microSD", "Flash-Speicher"] },
  { label: "Magnetspeicher", rank: 3, words: ["Magnete", "HDD", "Festplatte", "Magnetband", "Kassette"] },
  { label: "Optische Datenträger", rank: 3, words: ["CD", "DVD", "Blu-ray", "Disc", "Laserkopf"] },

  // Electrical / serial deep cuts.
  { label: "Gängige Baudraten", rank: 3, words: ["9600", "115200", "19200", "38400", "57600"] },
  { label: "Strom-Verteilerkästen", rank: 3, words: ["Hauptverteilung", "Unterverteilung", "Zählerschrank", "Kleinverteiler", "Aufputzverteiler"] },
  // The "5 Sicherheitsregeln" — shortened to keywords so they fit a tile.
  { label: "5 Sicherheitsregeln (Elektro)", rank: 3, words: ["Freischalten", "Sichern", "Spannungsfreiheit", "Erden", "Abdecken"] },

  // More number/code soup — bare values with the unit stripped, so a refresh rate, a
  // resolution, a voltage, a breaker rating and a channel all read as naked integers.
  // The small ints (1, 5, 6, 10, 11 …) are SHARED across several of these on purpose —
  // that is the whole trap; the assembler keeps any two word-sharing groups off one board.
  { label: "Bildwiederholraten (Hz)", rank: 3, words: ["60", "90", "120", "144", "240"] },
  { label: "Display-Auflösungen (Pixelhöhe)", rank: 3, words: ["720", "1080", "1440", "2160", "4320"] },
  { label: "Netzspannungen (Volt)", rank: 3, words: ["5", "12", "110", "230", "400"] },
  { label: "LS-Schalter-Nennströme (Ampere)", rank: 3, words: ["6", "10", "13", "16", "25"] },
  { label: "IP-Schutzarten", rank: 3, words: ["44", "54", "65", "67", "68"] },
  { label: "WLAN-Kanäle (2,4 GHz)", rank: 3, words: ["1", "6", "11", "13", "14"] },
  { label: "Zigbee-Kanäle", rank: 3, words: ["11", "15", "20", "25", "26"] },
  { label: "Bluetooth-Versionen", rank: 3, words: ["4.0", "4.2", "5.0", "5.2", "5.3"] },
  { label: "microSD-Kapazitäten (GB)", rank: 3, words: ["32", "64", "128", "256", "512"] },
  { label: "USB-Geschwindigkeiten (Gbit/s)", rank: 3, words: ["5", "10", "20", "40", "80"] },
  { label: "DDR-RAM-Generationen", rank: 3, words: ["DDR2", "DDR3", "DDR4", "DDR5", "LPDDR5"] },
  { label: "HDMI-Versionen", rank: 3, words: ["1.0", "1.3", "1.4", "2.0", "2.1"] },
  // Sibling trap to "Standard-Ports" — different well-known ports, shares no token, so
  // both port groups can land on one board and a bare number could belong to either.
  { label: "Klassische TCP-Ports", rank: 3, words: ["21", "25", "53", "80", "110"] },
];
