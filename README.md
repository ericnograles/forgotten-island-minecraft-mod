# Forgotten Island: Wild Companions

[Download v0.6.0 for Forge 1.20.1](https://github.com/ericnograles/forgotten-island-minecraft-mod/releases/tag/v0.6.0) · [Watch the official five-minute documentary walkthrough](https://github.com/ericnograles/forgotten-island-minecraft-mod/releases/download/v0.6.0/Forgotten-Island-0.6.0-Walkthrough.mp4?cut=documentary)

The walkthrough pairs British AI narration with gameplay audio and selectable English captions. The coastal encounter begins at **2:21**, the respawn and moonrise at **2:38**, and the rocket at **2:50**. The first lunar strike lands at **3:20** and the storm form appears at **4:17**. The narrated playtest uses supplied gear, low starting health at the coast, and healing during the lunar fight.

The [CurseForge player guide](docs/curseforge/description.html) collects the installation, companions, controls, recipes, and boss instructions used by the listing. See [building, testing and publishing](docs/platforms.md) for maintainer instructions.

**New in 0.6.0 — Moon Pursuit.** Losing to Bakunawa opens a second route through the encounter. After you respawn, watch the serpent rise toward the Moon. Use the Moon Rocket under open sky, ride it to a lunar impact basin and strike the lowered jaw to interrupt the serpent’s bite. That first hit starts a fresh two-form fight.

The mountain market, Twilight Summit and Moonbreak Coast are still accessible through the Homeward Star. For the previous highlands release, see the [0.5 field notes](docs/adventure-tranche5.md).

An unofficial Minecraft Java mod inspired by DreamWorks' *Forgotten Island* and Philippine folklore. **Thirteen playable creatures** with original models, companion abilities and three rideable creatures. See [the verification ledger](docs/verification.md) for automated tests, single-player and multiplayer evidence, and remaining limits.

The current build includes **thirteen creatures**: Bakunawa, Raww, Manang, Sarimanok, Datu, Duwende, Bungi, Batiba, Prince Mermahn, Zippy the Potion Fairy, Tikbalang, Sarangay and the Flaming Aswang Chef. The full identified roster is implemented. The chef is an explicitly authorized **original gameplay interpretation**, not a claim of film-design accuracy. Sarangay is an adaptation of primary production concept art; comparison with its final-film design remains open. See [the research inventory](docs/creature-roster.md). Bakunawa is a required folklore-inspired addition; its reported film silhouette is unverified.

## Install

**Bedrock Edition** has [two preview downloads and its own installation guide](bedrock/README.md). Choose Adventure for the four dimensions, both bosses, Moon Pursuit and all thirteen companions on Bedrock 26.70+. The companion-only preview supports Bedrock 1.21.100+.

The 0.7.0 development build has four installable targets. [GitHub Releases](https://github.com/ericnograles/forgotten-island-minecraft-mod/releases) lists published versions. The 0.6.0 download above is for Forge 1.20.1 only.

| Minecraft Java | Loader tested | Java | Choose this 0.7.0 JAR |
| --- | --- | --- | --- |
| 1.20.1 | [Forge 47.4.10](https://files.minecraftforge.net/net/minecraftforge/forge/index_1.20.1.html) | 17 | `forgotten-island-forge-1.20.1-0.7.0.jar` |
| 1.20.1 | [Fabric Loader 0.20.1](https://fabricmc.net/use/installer/) + [Fabric API 0.92.13+1.20.1](https://modrinth.com/mod/fabric-api/versions?g=1.20.1) | 17 | `forgotten-island-fabric-1.20.1-0.7.0.jar` |
| 1.21.1 | [NeoForge 21.1.268](https://neoforged.net/) | 21 | `forgotten-island-neoforge-1.21.1-0.7.0.jar` |
| 26.4.1 | [NeoForge 26.4.1.3-beta](https://neoforged.net/) | 25 | `forgotten-island-neoforge-26.4.1-0.7.0.jar` |

1. Install the loader for your Minecraft version. The 26.4.1 loader is a beta. Fabric users also need Fabric API on both sides. Forge and NeoForge include everything else the mod needs.
2. Copy **one matching JAR** into the profile’s `mods` folder. Remove older Forgotten Island versions first.
3. For multiplayer, use the same Minecraft version, loader, and JAR on the server and every client. Back up worlds first. Moving existing worlds between loaders or Minecraft versions has not been verified.
4. In Survival, craft the field guide and follow the portal plan below. For the original companion showcase, use the **Forgotten Island** tab on the second Creative-tab page.

## Travel to Forgotten Island

Craft a **Homeward Star Necklace** in a crafting table:

```text
S . S    S = string (2)
. C .    C = copper ingot (1)
. T .    T = torch (1)
```

Use it on the top of dry Overworld ground. Keep it in hand nearby for the two-second formation, then jump down into the luminous horizontal star. Each necklace creates 64 portals. The compact seven-block-wide star fits above small slopes; it needs open air but no frame, orientation or large flat platform. Obstructions, water and protected land produce feedback. Placement is checked again after the animation; an interrupted or obstructed formation changes no blocks and spends no charge.

The normal entry path requires no amethyst or glow ink. Legacy Parol Stone portals still work, and their optional manual recipe/activation remain available. Craft the field guide with a **book and feather** for the new instructions.

The necklace brings you to the festival at **(310, 65, 85)**. The market’s eastern junction at **(400, 65, 35)** branches to three destinations.

| Destination | Coordinates (X, Y, Z) | Route |
| --- | --- | --- |
| Memory Hollow | 475, 67, 190 | Take the southern trail under the mossy hillside to Batiba’s chamber. |
| Twilight Summit | 535, 105, −215 | Climb the northern ridge to the purple lantern court. |
| Moonbreak Coast | 820, 65, −65 | Follow the eastern trail past the sea arch. Approach from the south and face the open inlet. |
| Homeward star | 310, 64, 99 | Jump into the market star to return to your personal Overworld portal. |

Outside the festival basin, follow forested ridges, riverbeds and mossy lantern arches. The terrain generates on demand. When upgrading from 0.5, back up your world, then replace the old JAR on the server and every client. The original island has its own dimension and keeps its builds and residents. From either island, use `/island harbor` for the old district and `/island market` for the highlands. Existing completions and reward claims carry forward.

## Encounters and rewards

Both bosses greet Creative, Survival and Adventure visitors. A Creative-only group can watch the entrance and stay in the arena. Switching to Survival starts the combat pattern. Spectators observe without triggering. At awakening, each additional visitor adds 50% health, up to double the solo value. In an occupied server an unfinished fight resets after ten seconds without visitors. Swallowed fighters count.

**Manang** has 220 solo HP. Leave the Shadow Dive circle, jump the Shriek ring and move behind Wing Cut. Strike her lower body when she folds her wings. At half health the attacks quicken. Her blue-violet face, arched brows, fangs and swinging dark hair are shared with the friendly companion.

**Bakunawa** begins with 400 solo HP. After each attack, meet its exhausted jaw in the center and strike the visible body. A charged iron sword deals 9 damage in recovery. Stronger swords retain an advantage with diminishing returns against boss hide. Empty the first bar to trigger a three-second transformation and a fresh 500 HP bar. The larger storm form opens with Lightning Strike, followed by Lightning Breath. Leave the three yellow circles or sidestep the charged line. Its hide absorbs another 15%. Only the final defeat splits the serpent and opens the reward dais.

**Moon pursuit.** If Bakunawa kills you, respawn to see it rise toward the Moon. Equip the Moon Rocket you receive and use it under open sky. Stay aboard through launch and landing. In the lunar crater, watch the jaws close around the Moon, then hit the lowered jaw yourself to begin the rematch. Defeat both forms to free the Moon. The coastal fight awards the island loot. Other arrivals get their own crater while yours is occupied. You can return with `/island home`. If you lose the rocket before landing, `/island rocket` replaces it. [Watch the 39-second moon pursuit preview](Forgotten-Island-Moon-Pursuit-Walkthrough.mp4).

Chomp, Moon Rocks and Fireballs deal 9 HP before armor, Tentacles 7, Tail Whip and Horn Slash 5. Atomic Breath pulses for 1 HP per second. Golden Ward protects the serpent for five seconds. Lunar Tide and Eclipse Breath retain their ground warnings. Lightning Strike deals up to 9 HP per volley and Lightning Breath deals 8 HP per discharge.

The Creative tab contains **Bakunawa Boss Spawn Egg**, **Phase Two Bakunawa Boss Spawn Egg**, **Manang Boss Spawn Egg** and **Separated Manang Boss Spawn Egg**. Use Bakunawa eggs on open water with an eight-block-deep breach lane to the north. Manang needs a clear, level 19 × 19 roost. Each test fight has its own origin, health and interior objective. Test victories award no island loot. The friendly incubating egg and Manang companion egg keep their familiar functions.

Swallowed players explore a sealed ribbed interior with a rising passage and three luminous Memory Crystals. Breaking all three is the only normal escape and ejects all swallowed fighters together, safely back into the fight. No special pickaxe, wings or Crystal Sword is required. Everyone inside still counts toward the encounter and rewards. Death, reset, defeat, emergency recovery and stale reconnects are explicit escape safeguards. Offline guests keep durable recovery markers; restart does not erase crystal progress.

Holy Beam deals **10 HP per unblocked discharge**, bypassing ordinary armor and protection enchantments. On Normal, two separate hits kill an otherwise unmodified full-health 20-HP player. A discharge has only one damage tick. **Exceptions:** a correctly facing shield, Resistance (including companion/arrival/ejection protection), absorption, extra maximum health, intervening healing, Totem of Undying, Creative/spectator immunity, scene immunity and other mods/datapacks that change damage. Vanilla damage immunity can reject a hit; no single discharge retries to force damage through. Move sideways out of the aim line or take cover behind solid terrain.

**K** skips your current scene. **O** cycles Full, Reduced and Off; these keys can be rebound in Controls. Reduced keeps your own camera and movement. Off disables the camera/title spectacle and eclipse treatment. The world animation and encounter timing stay synchronized. Late arrivals see the remaining scene time. Everyone in the arena is protected during the shared entrance/defeat interval; your skip never skips another player's scene. Esc/menu, death, travel and disconnect restore local camera and controls.

Rewards appear on the south dais only after the defeated scene finishes. Each participant who joined before defeat receives a personal set. Uncollected drops are reserved for their recipient, do not expire and resist damage; they persist through chunk unload/restart. After pickup, normal inventory, chest, death-drop and sharing rules apply. Picked-up rewards are not replaced if subsequently lost.

| Victory reward | Behavior |
| --- | --- |
| Manang Wings | Chest-slot equipment with a custom bat-wing model. Jump again while falling to glide; normal firework boosts work. 648 durability, one wear per flight second; repair with phantom membranes or Mending. At one durability remaining, repair before flying again. |
| Crystal Sword | An ordinary fully charged, unenchanted, noncritical melee hit deals **6,000 pre-mitigation damage**. Vanilla attack-charge/critical and target mitigation rules still apply. Server damage correction handles Minecraft's attack-attribute cap. 4,096 durability; repair with netherite ingots or Mending. |
| Bakunawa Skull | Distinct collectible trophy with original item art. |
| Bakunawa exit | A permanent floor-star on the south dais, immediately usable after victory. Returns each visitor to their own linked Overworld portal or the safe fallback. |

Effects are confined to the arenas and participants. Attacks never set block fire or destroy terrain; the market residents remain peaceful and protected. A full trading economy and quest system are outside this expansion.

## Crystal arsenal and hatching

Craft a Prismatic Crystal from two amethyst shards, a prismarine crystal, a diamond and blaze powder. Combine three Prismatic Crystals with a netherite sword and a spider eye (Crystal), lapis lazuli (Sapphire Soul), or blaze rod (Phoenix). Exact grids are in the field guide and [0.4 crafting reference](docs/adventure-tranche4.md#equipment-and-crafting).

| Sword | Fully charged base melee damage | Press Sneak while held |
| --- | ---: | --- |
| Crystal | 6,000 | Fire/poison burst within six blocks; 10-second cooldown |
| Sapphire Soul | 1,000 | Reveal enemies within 32 blocks for eight seconds; 15-second cooldown |
| Phoenix | 2,600 | Launch a fireball; five-second cooldown |

Release Sneak between activations. Abilities ignore players and friendly companions. Cooldowns persist through saves and death. These deliberately powerful, craftable weapons can defeat bosses very quickly.

Crystal Armor uses four Prismatic Crystals around each matching netherite piece. Armor strengths are **100 / 900 / 250 / 69** (helmet/chest/legs/boots), totaling **1,319**. Full strength is honored beyond Minecraft's attribute cap, while ordinary armor reduction remains capped at 80%. Holy Beam bypasses it. Repair armor with Prismatic Crystals; Mending works. These are crafting recipes and consume the old equipment, including its enchantments.

Craft the horned Bakunawa egg from five prismarine crystals, an amethyst shard and a chicken egg. Place it with open space above: it cracks over **60 loaded seconds**, then hatches already bonded to its placer. A blocked egg waits. The baby grows for **20 loaded minutes**; feeding prismarine crystals speeds growth. Adults can be ridden. Ownership, incubation and age survive saves.

## Original companions

Right-click a companion egg to spawn its creature. Bakunawa uses the hatching process above. Give it three of its favorite gift to befriend it; each creature tells you what it likes when you interact. In Creative, the Showcase Wand befriends instantly and demonstrates its ability on the next use. It cannot take another player's companion.

| Action | Control |
|---|---|
| Open the field guide | Use the Wild Companion Field Guide |
| Ability, even without a combat target | Use the whistle on your companion, or aim at it and press **R** |
| Bakunawa roar | Aim at or ride Bakunawa and press **G** |
| Follow / Stay | Sneak + empty-hand use |
| Passive / Defend | Sneak + whistle use |
| Change Datu / Duwende appearance | Creative: sneak + showcase wand use |
| Mount | Empty-hand use on your Bakunawa, Sarimanok or Datu |
| Steer | **WASD**, facing the direction you want to travel |
| Ascend / descend | **Space / C** on a flying or swimming mount |
| Dismount | **Shift** (vanilla Sneak key) |
| Name | Use a renamed vanilla name tag |

All custom keys can be rebound in Options → Controls → Forgotten Island. Ground Datu uses ground movement rather than ascent/descent. Dismounts give altitude-scaled slow-falling and brief water-breathing protection. Bakunawa supplies air while swimming with a rider.

The guide is craftable from a book and feather; the whistle from a copper ingot and string. `/island guide` also gives a guide. Creatures have spawn eggs and `/summon forgottenisland:<id>` identifiers matching the inventory.

## Repeatable showcase

In a Creative superflat world with cheats enabled:

```mcfunction
/gamerule doMobSpawning false
/time set day
/island showcase
```

This adds thirteen named, befriended, staying companions in a spaced grid and gives the three tools. Running it again adds another group. Walk up and use the whistle/wand to demonstrate each ability. `/island ability raww` requests the nearest owned Raww's ability within 12 blocks; substitute any roster ID. It respects cooldowns. The grid works best on open, flat ground.

The Flaming Aswang Chef befriends with three glowstone dust. Its Sizzling supper extinguishes allies and grants ten seconds of fire resistance; its flame crown and cooking particles never ignite blocks.

Bakunawa's eclipse is a local visual event with an ally protection pulse. It expires automatically and follows loaded living entities; it never changes time, weather, or terrain. Multiple eclipses use the strongest visible event, so removing one source does not leave a global flag behind.

## Build and edit

Run from the repository root. The wrappers download dependencies on the first build.

```sh
./gradlew build runGameTestServer
./gradlew -p fabric build runGameTestServer
neoforge/gradlew -p neoforge -Ptarget=neoforge-1.21.1 build runGameTestServer
neoforge/gradlew -p neoforge -Ptarget=neoforge-26.4.1 build runGameTestServer
python3 tools/package_release.py
```

Use Java 17 for both 1.20.1 builds, Java 21 for 1.21.1 and Java 25 for 26.4.1. Use Python 3.11+ for pack generation and release checks. Packaging requires all four tested JARs. Find the player files, documentation bundle, source archive, and checksums in `build/distributions/0.7.0/`.

Use `runClient` or `runServer` in place of `build runGameTestServer` to play or host a development game. A dedicated server requires the server owner's Minecraft EULA acceptance. See [platform support and releases](docs/platforms.md) for the test matrix, client smoke run, and publishing configuration.

The checked-in game assets are sufficient to build. To regenerate original meshes, textures and sounds:

```sh
python3 -m venv .tools-venv
.tools-venv/bin/pip install -r tools/requirements-assets.txt
.tools-venv/bin/python tools/generate_assets.py
.tools-venv/bin/python tools/generate_adventure_assets.py
.tools-venv/bin/python tools/generate_tranche_assets.py
.tools-venv/bin/python tools/generate_tranche4_assets.py
.tools-venv/bin/python tools/generate_tranche5_assets.py
.tools-venv/bin/python tools/generate_moon_assets.py
.tools-venv/bin/python tools/validate_assets.py
.tools-venv/bin/python tools/validate_adventure_assets.py
```

The generator is the source for initial mesh definitions. Individual JSON meshes in `assets-src/models` are editable; copy an edited file to `src/main/resources/assets/forgottenisland/models/creature` to use it without regenerating. A model's bone pivots are relative to its parent, dimensions are in sixteenths of a block, negative Y points up, and the material index selects a 128-pixel atlas region. Animation lives in `CreatureModel.setupAnim`.

The server controls ability cooldown, eclipse duration, effect radius, mount speed and defensive damage. On Fabric, edit `config/forgottenisland.properties` and restart. Cinematic preferences are saved separately in `config/forgottenisland-cinematics.txt`. Forge and NeoForge use the loader’s TOML configuration files. Ranges and particle rates are bounded. Companion abilities do not destroy terrain or place fire. The adventure adds four dimensions and persistent market inhabitants.

See [asset provenance](docs/asset-licenses.md) and [LICENSE](LICENSE). This fan mod is not endorsed by DreamWorks, Universal, Mojang or Microsoft.
