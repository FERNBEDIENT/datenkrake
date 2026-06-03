import { discoverVariants } from "../packages/yt/src/variants.js";

const bundles = await discoverVariants("MdU2VD4wrbo", "UniFi Device Bridge Switch JanPoertner", 8, 200);
console.log(`got ${bundles.length} bundles:`);
for (const b of bundles) {
  console.log(`  slot=${b.customSlot ?? "default"}  ${b.title}`);
  console.log(`    ${b.thumbnailUrl.slice(0, 140)}...`);
}
