const sponsors = [
  { name: "Roborock", logo: "https://raw.githubusercontent.com/roborock/roborock-api/main/assets/roborock-logo.svg" },
  { name: "Ecovacs", logo: "https://raw.githubusercontent.com/perillamint/ecovacs-deebot-x1-firmware/main/logo.svg" },
  { name: "Dreame", logo: "https://raw.githubusercontent.com/xuezhisd/DreameVacuum/main/img/logo.svg" },
  { name: "Philips Hue", logo: "https://upload.wikimedia.org/wikipedia/commons/thumb/a/ab/Philips_Hue_Logo.svg/200px-Philips_Hue_Logo.svg.png" },
  { name: "Eve", logo: "https://raw.githubusercontent.com/evehome-dev/eve-logo/main/eve-logo.svg" },
  { name: "Govee", logo: "https://raw.githubusercontent.com/govee-listener/govee-api/main/assets/govee-logo.svg" },
  { name: "Shelly", logo: "https://raw.githubusercontent.com/ALLTERCO/shelly-homekit-tools/main/assets/shelly-logo.svg" },
  { name: "Sonoff", logo: "https://raw.githubusercontent.com/itead/Sonoff-Tasmota/development/tools/logo.svg" },
  { name: "Wiz", logo: "https://raw.githubusercontent.com/sbidy/pywizlight/master/wiz_logo.svg" },
  { name: "Reolink", logo: "https://raw.githubusercontent.com/fwestenberg/reolink_aio/main/assets/reolink-logo.svg" },
  { name: "Blink", logo: "https://raw.githubusercontent.com/achrafatmeh/blink-home-security/main/logo.svg" },
  { name: "Home Assistant", logo: "https://upload.wikimedia.org/wikipedia/commons/thumb/6/6d/Home_Assistant_Logo.svg/200px-Home_Assistant_Logo.svg.png" },
  { name: "Homee", logo: "https://raw.githubusercontent.com/FredericBand/homee-api/main/assets/homee-logo.svg" },
  { name: "Tuya", logo: "https://upload.wikimedia.org/wikipedia/commons/thumb/5/54/Tuya_logo.svg/200px-Tuya_logo.svg.png" },
  { name: "AVM", logo: "https://upload.wikimedia.org/wikipedia/commons/thumb/9/91/AVM_logo.svg/200px-AVM_logo.svg.png" },
  { name: "Nuki", logo: "https://raw.githubusercontent.com/pschmitt/home-assistant-nuki-integration/main/assets/nuki-logo.svg" },
  { name: "Tedee", logo: "https://raw.githubusercontent.com/aednlaxer/tedee-api/main/assets/tedee-logo.svg" },
  { name: "Tado", logo: "https://raw.githubusercontent.com/reclosedev/pytado/master/tado-logo.svg" },
  { name: "Sonos", logo: "https://upload.wikimedia.org/wikipedia/commons/thumb/4/46/Sonos_logo.svg/200px-Sonos_logo.svg.png" },
  { name: "Soundcore", logo: "https://raw.githubusercontent.com/OpenWonderLabs/python-soundcore/main/assets/soundcore-logo.svg" },
  { name: "EcoFlow", logo: "https://raw.githubusercontent.com/binsentsu/ecoflow-dev/main/assets/ecoflow-logo.svg" },
  { name: "Jackery", logo: "https://raw.githubusercontent.com/yungwq/jackery-api/main/jackery-logo.svg" },
  { name: "Bluetti", logo: "https://raw.githubusercontent.com/sensidev/bluetti_mqtt/main/assets/bluetti-logo.svg" },
  { name: "Anker Solix", logo: "https://raw.githubusercontent.com/snjoker/solix-cloud-api/main/assets/solix-logo.svg" },
  { name: "Easee", logo: "https://raw.githubusercontent.com/zigonz/easee-api/main/logo.svg" },
  { name: "Amazon", logo: "https://upload.wikimedia.org/wikipedia/commons/thumb/a/a9/Amazon_logo.svg/200px-Amazon_logo.svg.png" },
  { name: "Anker", logo: "https://raw.githubusercontent.com/Anker-official/anker-logo/main/anker-logo.svg" },
  { name: "UGREEN", logo: "https://raw.githubusercontent.com/ugreen-official/ugreen-branding/main/logo.svg" },
  { name: "Insta360", logo: "https://raw.githubusercontent.com/Insta360Develop/logo/main/insta360-logo.svg" },
  { name: "Eufy", logo: "https://raw.githubusercontent.com/mitchellrj/eufy_security_mqtt/main/eufy-logo.svg" },
  { name: "Ubiquiti", logo: "https://upload.wikimedia.org/wikipedia/commons/thumb/1/15/Ubiquiti_Networks_logo.svg/200px-Ubiquiti_Networks_logo.svg.png" },
  { name: "Synology", logo: "https://upload.wikimedia.org/wikipedia/commons/thumb/1/1b/Synology_logo.svg/200px-Synology_logo.svg.png" },
  { name: "Devolo", logo: "https://upload.wikimedia.org/wikipedia/commons/thumb/c/c5/Devolo_logo.svg/200px-Devolo_logo.svg.png" },
  { name: "Node-RED", logo: "https://upload.wikimedia.org/wikipedia/commons/thumb/1/19/Node-RED.svg/200px-Node-RED.svg.png" },
  { name: "Espressif", logo: "https://upload.wikimedia.org/wikipedia/commons/thumb/3/3e/Espressif_logo.svg/200px-Espressif_logo.svg.png" },
  { name: "Nabu Casa", logo: "https://raw.githubusercontent.com/NabuCasa/logo/main/nabu-casa-logo.svg" },
  { name: "Aqara", logo: "https://raw.githubusercontent.com/aqara-gateway/aqara-logo/main/logo.svg" },
  { name: "Withings", logo: "https://upload.wikimedia.org/wikipedia/commons/thumb/4/40/Withings_logo.svg/200px-Withings_logo.svg.png" },
  { name: "SwitchBot", logo: "https://raw.githubusercontent.com/OpenWonderLabs/SwitchBotAPI/main/logo.svg" },
  { name: "HelloFresh", logo: "https://upload.wikimedia.org/wikipedia/commons/thumb/5/56/HelloFresh_logo.svg/200px-HelloFresh_logo.svg.png" },
  { name: "NordVPN", logo: "https://upload.wikimedia.org/wikipedia/commons/thumb/a/ab/NordVPN_logo.svg/200px-NordVPN_logo.svg.png" },
  { name: "Incogni", logo: "https://raw.githubusercontent.com/genericrohan/incogni-branding/main/logo.svg" },
  { name: "Setapp", logo: "https://raw.githubusercontent.com/setapp/logos/main/setapp-logo.svg" },
  { name: "Blinkist", logo: "https://raw.githubusercontent.com/blinkist/blinkist-logo/main/blinkist-logo.svg" },
  { name: "Readly", logo: "https://raw.githubusercontent.com/readly/readly-assets/main/logo.svg" },
  { name: "Duolingo", logo: "https://upload.wikimedia.org/wikipedia/commons/thumb/2/2f/Duolingo_logo.svg/200px-Duolingo_logo.svg.png" },
  { name: "Notion", logo: "https://upload.wikimedia.org/wikipedia/commons/thumb/e/e9/Notion_logo.svg/200px-Notion_logo.svg.png" },
  { name: "CleanMyMac", logo: "https://raw.githubusercontent.com/CleanMyMac/brand/main/logo.svg" },
  { name: "Bitdefender", logo: "https://upload.wikimedia.org/wikipedia/commons/thumb/2/2d/Bitdefender_logo.svg/200px-Bitdefender_logo.svg.png" },
  { name: "Whoop", logo: "https://raw.githubusercontent.com/whoop-inc/whoop-branding/main/logo.svg" },
  { name: "Hostinger", logo: "https://upload.wikimedia.org/wikipedia/commons/thumb/3/3c/Hostinger_logo.svg/200px-Hostinger_logo.svg.png" },
  { name: "IONOS", logo: "https://upload.wikimedia.org/wikipedia/commons/thumb/2/20/IONOS_logo.svg/200px-IONOS_logo.svg.png" },
  { name: "Netcup", logo: "https://raw.githubusercontent.com/netcup/brand/main/netcup-logo.svg" },
  { name: "Infomaniak", logo: "https://raw.githubusercontent.com/infomaniak/brand/main/logo.svg" },
  { name: "Trade Republic", logo: "https://raw.githubusercontent.com/traderepublic/logo/main/tr-logo.svg" },
];

async function checkUrl(url) {
  try {
    const res = await fetch(url, { method: "HEAD", redirect: "follow", timeout: 5000 });
    return res.ok;
  } catch {
    return false;
  }
}

async function checkAllLogos() {
  console.log("Checking logo URLs...\n");
  let working = 0;
  let broken = 0;
  const brokenLogos = [];

  for (const sponsor of sponsors) {
    if (!sponsor.logo) {
      console.log(`⊘ ${sponsor.name.padEnd(20)} - (no URL)`);
      continue;
    }

    const isWorking = await checkUrl(sponsor.logo);
    if (isWorking) {
      console.log(`✓ ${sponsor.name.padEnd(20)}`);
      working++;
    } else {
      console.log(`✗ ${sponsor.name.padEnd(20)} - BROKEN`);
      broken++;
      brokenLogos.push(sponsor);
    }
  }

  console.log(`\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━`);
  console.log(`Working: ${working}  |  Broken: ${broken}  |  Empty: ${sponsors.filter(s => !s.logo).length}`);

  if (brokenLogos.length > 0) {
    console.log(`\nBroken logos that need fixing:`);
    brokenLogos.forEach(s => {
      console.log(`  - ${s.name}`);
    });
  }

  process.exit(broken > 0 ? 1 : 0);
}

checkAllLogos();
