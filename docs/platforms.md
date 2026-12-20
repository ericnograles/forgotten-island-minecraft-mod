# Building and releasing Forgotten Island

## Compatibility

[`targets.json`](../targets.json) pins the mod version, loaders, Minecraft versions, Java toolchains and packaging targets. Each playable target includes all 13 companions, 14 recipes, four dimensions, the bosses and their cinematics, multipart hit detection, rewards, hatching and growth, equipment, and Moon Pursuit. Both players and servers need the mod. The Forge 1.20.1 build keeps the IDs and journal keys from 0.6.0.

| Target | Toolchain | Local checks |
| --- | --- | --- |
| Forge 1.20.1, 47.4.10 | Gradle 8.8, Java 17 | 15 JUnit, 44 GameTests, 34 item models and 15 entity layers |
| Fabric 1.20.1, Loader 0.20.1, API 0.92.13+1.20.1 | Gradle 8.8, Java 17 | Same suite and client checks |
| NeoForge 1.21.1, 21.1.268 | Gradle 9.2.1, Java 21 | Same suite and client checks |
| NeoForge 26.4.1, 26.4.1.3-beta | Gradle 9.2.1, Java 25 | Same suite and client checks |

The 26.4.1 target depends on a beta loader. Make a fresh profile for each Minecraft and loader pair. There is no supported cross-version save migration.

The original Forge evidence in [verification](verification.md) predates this port. The client checks load resources and renderers. They do not establish visual or multiplayer parity. Before promoting a beta, test two actual clients with the packaged server. Check companion control and mounts, per-player cinematic skipping and fog, armor and wings, the stomach escape, moonrise and the rocket, reward ownership, and persistence after logout and a full restart. Keep a backup before trying a world upgrade.

## Source layout

* [Shared Java](../src/main/java/com/forgottenisland) owns gameplay, registration IDs, models and the GameTests. [Assets and data](../src/main/resources) have one source. [JUnit](../src/test/java) runs unchanged on each platform.
* [Fabric bindings](../fabric/src/main/java/com/forgottenisland) register Fabric API callbacks, networking, persistent attachments and client rendering. The mixins cover multipart hitboxes, damage, travel and cinematic hooks. Loom remaps the game names for distribution. The verifier requires an intermediary access widener and a mapping for every registered mixin.
* [Forge bindings](../src/forge/java/com/forgottenisland) and [NeoForge bindings](../neoforge/src/main/java/com/forgottenisland) implement incompatible network payloads, armor and server-player fixtures. ForgeGradle and Loom share the root Gradle wrapper. ModDevGradle uses the NeoForge wrapper. All four outputs are isolated.
* Shared files compile directly as Java 17 on Forge. [Fabric](../fabric/shared.gradle) and [NeoForge](../neoforge/shared.gradle) stage the shared Java files, select version-specific lines and map API names. Trailing markers limit a Java line to Forge (`// @forge`), Forge and NeoForge (`// @fml`), both 1.20.1 builds (`// @120`) or versions before 26 (`// @pre26`). Leading `// @fabric`, `// @neo` and `// @26` enable alternatives for Fabric, both NeoForge versions and 26.4.1 respectively. Use these for small API differences. Keep independent implementations in the loader source roots.
* [The 26.4.1 bindings](../neoforge/src/26.4.1/java/com/forgottenisland) provide the renderer backends, snapshots of the animated entities, equipment material and test registry. [The source adapter](../tools/modern_sources.py) maps Mojang API renames and derives all test registrations and timeouts from the shared GameTests. An explicit 26.4.1 line bypasses name translation. Generated files under `neoforge/build` are disposable.
* [Pack generation](../tools/publishing/resources.py) translates the registry paths, recipes and pack formats. The 26.4.1 build also derives item definitions, two-colour star eggs, equipment layers, tags, advancement criteria, biome attributes and fixed skies. All inputs come from the shared assets and the species roster. The JAR verifier compares every generated resource against those inputs.
* The Fabric and NeoForge GameTest servers use a flat world preset with an empty dimension registry. A [test-only Gradle task](../gradle/test-preset.gradle) adds the actual dimension definitions to that preset. Fabric loads the preset and test entry points in a separate test mod. Packaging rejects presets and client smoke hooks in player JARs.

## Verify

Run from the repository root with Python 3.11+ and the JDKs listed above. Set `GRADLE_USER_HOME` to a local cache if desired.

```sh
python3 -m venv .tools-venv
.tools-venv/bin/pip install -r tools/requirements-assets.txt
.tools-venv/bin/python tools/validate_assets.py
.tools-venv/bin/python tools/validate_adventure_assets.py
python3 -m unittest discover -s tools/publishing -p 'test_*.py' -v
./gradlew --console=plain build runGameTestServer > forge.log 2>&1
python3 tools/check_build.py forge-1.20.1 forge.log
./gradlew -p fabric --console=plain build runGameTestServer > fabric.log 2>&1
python3 tools/check_build.py fabric-1.20.1 fabric.log
neoforge/gradlew -p neoforge -Ptarget=neoforge-1.21.1 --console=plain build runGameTestServer > neoforge.log 2>&1
python3 tools/check_build.py neoforge-1.21.1 neoforge.log
neoforge/gradlew -p neoforge -Ptarget=neoforge-26.4.1 --console=plain build runGameTestServer > modern.log 2>&1
python3 tools/check_build.py neoforge-26.4.1 modern.log
./gradlew -PsmokeClient runClient
./gradlew -p fabric -PsmokeClient runClient
neoforge/gradlew -p neoforge -PsmokeClient runClient
neoforge/gradlew -p neoforge -Ptarget=neoforge-26.4.1 -PsmokeClient runClient
python3 tools/package_release.py
```

The smoke runs need a display. They start in isolated directories and close after checking item models and baking the creature and boss layers. CI uses Xvfb and installs Mesa Vulkan software rendering for 26.4.1. NeoForge uses `python3` by default. Override the executable with `-Ppython=/path/to/python`. The normal `runClient` remains interactive. GameTests include real damage, protected blocks, cross-dimensional travel, growth hitboxes, aquatic breathing, an unauthorized launch, a Bakunawa defeat and the subsequent flight and boss spawn on the Moon.

## Publish

1. Configure repository variables `CURSEFORGE_PROJECT_ID` (numeric) and `MODRINTH_PROJECT_ID` (project ID). Set repository secrets `CURSEFORGE_TOKEN` (author upload token) and `MODRINTH_TOKEN` ([version creation permission](https://docs.modrinth.com/api/operations/createversion/)). Both projects must exist and the tokens must have upload access. GitHub uses its automatic workflow token. Keep the separate [CurseForge guide sync](curseforge/PUBLISHING.md) disabled until the listing matches available downloads.
2. Set `version` in `targets.json`, update player-facing instructions, and review the CI artifacts. Pull requests, main pushes and manual **Build, test and release** runs build, verify and package without publishing.
3. Push a reviewed `v` tag matching the exact version, for example `v0.7.0-beta.1` for version `0.7.0-beta.1`. Only a tag push in the upstream repository releases files. A suffix marks a GitHub prerelease and a beta on both stores. A plain version publishes a regular release.
4. Check the GitHub release and both dashboards. The workflow uploads the exact tested JARs, a documentation bundle, a source archive and SHA-256 manifest. It then calls the store workflow directly. Each job re-downloads its JAR and verifies its hash, identity, dependency ranges, Java class versions, assets and data. The Fabric listing declares Fabric API as a required dependency on both stores. Moderation is separate from submission.

**Retries.** Select the same version ref in **Distribute GitHub release** and supply its published tag. Dry run verifies the remote files without submitting. With dry run disabled, matching `STORE-TARGET-publication.json` receipts skip completed uploads. A conflicting receipt stops that job. Never retry an ambiguous timeout blindly. Check the dashboard first. If a file exists without a receipt, verify its exact filename and SHA-256. In a trusted checkout at that tag, set `GH_TOKEN`, `GITHUB_REPOSITORY`, `RELEASE_TAG`, `STORE`, `TARGET` and the matching project variable. Run `python3 tools/publishing/release.py prepare`, then `FILE_ID=... python3 tools/publishing/release.py record` with the confirmed file or version ID. Receipt uploads never overwrite another receipt.

### Review a draft before publishing

For 0.7.0, use the [release notes](releases/0.7.0.md), [CurseForge guide](curseforge/description.html) and [Modrinth description](modrinth/description.md). For a new Modrinth project, choose Minecraft Java mod, require installation on the client and server, and link the [source](https://github.com/ericnograles/forgotten-island-minecraft-mod), [issues](https://github.com/ericnograles/forgotten-island-minecraft-mod/issues) and [license](../LICENSE). Copy the project ID into the repository variable. Keep the private token in Actions secrets.

1. For a draft release, download the successful run’s `distribution` artifact, verify `SHA256SUMS.txt` and attach all seven files. Set the draft’s target to the full tested commit SHA and choose the release channel. A prerelease uses the beta channel on both stores. Leave the tag unpushed while reviewing.
2. Run **Distribute GitHub release** at that commit with the intended tag and **dry run** enabled. The workflow checks each draft JAR and reports missing configuration. It cannot check token permissions without contacting the store. Resolve any warnings before release.
3. When approved, publish the draft on GitHub. Check Actions for a tag-triggered run before starting a manual distribution. If needed, select the published tag in **Distribute GitHub release**, specify the same tag as the input and disable dry run. Live submission requires a published release. Check the receipts and each store’s moderation status.
