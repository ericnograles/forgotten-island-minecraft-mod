# Forgotten Island for Bedrock Edition

Choose one download from a successful [Actions build](https://github.com/ericnograles/forgotten-island-minecraft-mod/actions/workflows/build.yml). Each ZIP contains a `.mcaddon` and its SHA-256 checksum.

| Artifact | Minimum Bedrock | Included |
| --- | --- | --- |
| **bedrock-adventure** | 26.70 | Four dimensions, festival and trails, Manang, Bakunawa, Moon Pursuit, gear, incubation and 13 companions |
| **bedrock-preview** | 1.21.100 | The 13 companions, charms, mounts and whistle abilities |

**Use a new test world.** The packs share identities. Importing Adventure updates the companion packs on that device. Back up existing worlds first, keep both behavior and resource packs active and avoid downgrading a world with custom dimensions. Java saves and ownership data cannot be imported.

Extract the ZIP and open the `.mcaddon` in Minecraft on a device that supports local imports. Activate **Forgotten Island: Wild Companions** under Behavior Packs and confirm that its matching Resource Pack is active. The player downloads use stable APIs. Leave experimental features off.

## Playing Adventure

Craft a field guide from a book and feather. It includes the recipes and a menu for travel, recovery and cinematics. For the Homeward Star Necklace, place string in the upper corners of the crafting grid, copper in the middle and a torch directly below it. Use the necklace on dry Overworld ground with room for a seven-block star. Keep holding it nearby for two seconds. Jump into the light to reach the highlands. A necklace has 64 charges. The guide also has the manual Parol Stone pattern.

| Dimension | What to do |
| --- | --- |
| Festival Highlands | Arrive at (310, 65, 85). Walk east to (400, 65, 35). Follow the lantern trail south to Batiba in Memory Hollow, north to Manang on Twilight Summit or east to Bakunawa at Moonbreak Coast. The market return star is at (310, 64, 99). |
| Original island | Visit the waterfront festival with `/island:harbor`. Jump on the star at (0, 64, 50) to go home or use `/island:market` to return to the mountain trails. |
| Bakunawa interior | Survive Chomp, follow the rising ribbed passage and break all three Memory Crystals by hand. Everyone swallowed in that fight returns together. |
| Moon | After dying to Bakunawa, respawn, hold the Moon Rocket and use it under open sky. Stay aboard until touchdown. Strike the lowered jaw after the bite, then defeat both forms. Use `/island:rocket` to replace a lost rocket before landing. |

Manang separates at half health. Dodge the dive, jump the ring, and get behind Wing Cut. At the coast, watch the ground markers, take cover against Holy Beam and hit the jaw or body during recovery. The second bar starts with lightning. See the [combat guide](../README.md#encounters-and-rewards) for the shared balance and timing.

After the defeat scene, walk onto the south platform to claim your personal items. Manang Wings wait at (535, 105, −195). The Crystal Sword, skull and exit star are at (820, 73, −15). Make inventory space if prompted. The lunar fight and four Creative boss eggs give no island prizes. Tap Sneak with a crystal weapon to activate its ability. Jump again while falling in Manang Wings, use fireworks to boost and crouch to fold them.

Use `/island:home` from the islands or Moon, `/island:skip` to dismiss your scene, `/island:cinematics` to cycle Full, Reduced and Off, and `/island:recover` for an emergency exit. The field guide provides the same actions.

## Companions in both downloads

Search Creative for a companion’s spawn egg. In Survival, combine an egg, an amethyst shard and the corresponding gift to make a single-use charm. Use it on the ground. Offer the companion three gifts to bond. Later gifts heal it. Craft a Friendship Whistle from a copper ingot and string.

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

In Adventure, the horned egg cracks over 60 loaded seconds and waits for open space and its owner in the same dimension. The hatchling bonds automatically. It grows for 20 loaded minutes. Prismarine crystals speed growth.

## Bedrock differences and test scope

Adventure is a world-specific preview. It uses [Bedrock custom dimensions](https://learn.microsoft.com/en-us/minecraft/creator/documents/scripting/custom-dimension-api-tutorial?view=minecraft-bedrock-stable) and generates terrain around players as chunks load. Expect different scenery, sky, cameras, movement and combat feel. Story encounters use the highlands. Bedrock uses the guide and commands for Java keyboard shortcuts, scripted gliding and firework boosts, particle markers for enemy detection and direct inventory delivery at the reward platforms. The add-on cannot enforce third-party land claims. Try portal construction only where you have permission to build.

The dedicated server tests cover the progression path and saved state. A real Windows and mobile playtest is still needed for imports, models, UI, touch and controller input, frame rate, gliding, damage mitigation and simultaneous multiplayer arrivals. Include the exact client version and content log in [issues](https://github.com/ericnograles/forgotten-island-minecraft-mod/issues).

## Build and verify

Run these commands here with Node 22 and Python 3.11 or newer.

```sh
npm ci --ignore-scripts --no-audit --no-fund
npm run build
npm test
npm run validate
npm run validate:campaign
```

The companion archive is in `build/`. Adventure is in `build/campaign/`. Both have independent checksums. The build shares Java source models, textures, audio, roster, routes, Parol frame and crafting data. The companion scripts target Script API 2.1.0. Adventure compiles TypeScript against 2.12.0 and uses the stable forms API. The CI job checks both artifacts and keeps them separate from Java uploads.

Creator Tools runs the main suite for both packages and the cooperative add-on suite for the companion preview. The cooperative profile disallows dimension definitions. Adventure is intended for direct import into a dedicated world. Format-version suggestions are reported separately.

### Optional server integration test

After accepting the applicable terms, obtain the [official Linux Bedrock Dedicated Server ZIP](https://www.minecraft.net/en-us/download/server/bedrock). The test used 1.26.71.1. With Docker running, build the runtime image and supply the ZIP locally.

```sh
docker build --platform linux/amd64 -t fi-bedrock-qa:24.04 - < test/server/Dockerfile
python3 test/server/run.py /path/to/bedrock-server.zip
```

The runner extracts the built packs into a temporary server directory and runs with networking disabled. The first two boots test stable dimension loading, safe arrivals, terrain edits, guest records, boss health and crystal progress across a restart. The final boot enables the GameTest API only in the disposable test copy. A simulated Survival player exercises the necklace, personal return, Chomp, all three crystals, respawn, rocket flight, jaw interruption, body hits, both transformations and rewards. The test advances several scene clocks and lowers boss HP to reach the transitions quickly. Separate unit tests check the original timing and health values. Server logs remain in `build/`. No server binary, test world or GameTest module is shipped to players.
