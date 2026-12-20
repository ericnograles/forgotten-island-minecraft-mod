# Wild Companions for Bedrock Edition

This preview brings the 13 companions to Bedrock. It targets Bedrock 1.21.100 or newer and uses the stable Script API 2.1.0. It needs a playtest on a Bedrock device before a general release.

## Install and try it

1. Download the **bedrock-preview** artifact from a successful [build](https://github.com/ericnograles/forgotten-island-minecraft-mod/actions/workflows/build.yml). Extract the ZIP and open the `.mcaddon` with Minecraft on a device that supports importing add-ons.
2. Wait for both packs to import. In a new Creative test world, activate **Forgotten Island: Wild Companions** under Behavior Packs. Confirm that the companion Resource Pack is active too. The preview uses stable features.
3. Search the Creative inventory for a companion’s spawn egg, or use `/summon forgotten_island:raww` with commands enabled. In Survival, combine an egg, an amethyst shard and the corresponding gift in a crafting table to make a single-use charm. Use the charm on the ground.
4. Offer the companion three gifts to bond. Later gifts heal it. Combine a copper ingot and string to make a **Friendship Whistle**.

| Companion | Gift | Whistle effect |
| --- | --- | --- |
| Bakunawa | Prismarine crystals | Resistance and knockback |
| Raww | Cooked beef | Speed and a brief dog transformation |
| Manang | Sweet berries | Slow falling and weakness for monsters |
| Sarimanok | Wheat seeds | Slow falling and knockback |
| Datu | Oak sapling | Resistance II |
| Duwende | Red mushroom | Regeneration |
| Bungi | Melon slice | Jump boost and knockback |
| Batiba | Glow berries | Night vision |
| Prince Mermahn | Tropical fish | Water breathing |
| Zippy the Potion Fairy | Sugar | Haste and a cure for poison and hunger |
| Tikbalang | Apple | Speed and slowness for monsters |
| Sarangay | Amethyst shard | Absorption II |
| Flaming Aswang Chef | Glowstone dust | Extinguishes fire and grants fire resistance |

Use the whistle on a bonded companion to activate its ability. It affects you, your companion and your other bonded companions within eight blocks. The cooldown is 12 seconds. Sneak and use an empty hand to switch between staying and following. Sneak and use the whistle to switch between passive and defensive behavior. Use an empty hand to mount Bakunawa, Sarimanok or Datu.

## Preview scope

The packs reuse the original roster, articulated models, textures and sound effects. They implement Bedrock-specific movement, controls and ability effects. Java worlds, player journals and ownership data cannot be imported. The island dimensions, boss battles and cinematics, Moon Pursuit, progression gear, incubation and growth are outside this preview. Keep it in a separate test world.

Before wider distribution, check importing and rejoining on Windows and mobile, touch controls, mounts and safe dismounts, ownership with two players, and persistence after restarting. Record the exact Bedrock build and any content-log messages in [issues](https://github.com/ericnograles/forgotten-island-minecraft-mod/issues).

## Build and verify

From this directory, use Node 22 and Python 3.11 or newer.

```sh
npm ci --ignore-scripts
npm run build
npm test
npm run validate
```

The build writes `build/forgotten-island-bedrock-0.7.0-preview.mcaddon` and `build/SHA256SUMS.txt`. Each embedded pack has a stable ID. The tests check the generated files, verify types against the Bedrock API and exercise the interaction logic with simulated entities. Microsoft Creator Tools checks both the main and add-on suites. The main suite recommends newer format versions for some files. The current baseline keeps compatibility with older Bedrock profiles.

Bedrock artifacts have their own Actions job and stay out of the Java mod upload matrix.
