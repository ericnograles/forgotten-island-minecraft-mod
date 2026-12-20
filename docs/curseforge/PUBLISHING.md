# CurseForge publishing

The listing uses `description.html` and `../branding/curseforge-icon.png`. The existing project ID is `1825044`. The file and upload details in `project.json` document the 0.6.0 submission. Current build targets come from `../../targets.json`. The player guide includes installation, all companions, controls, travel, bosses, crafting, growth, multiplayer, credits, and the unofficial fan-project notice. Keep its version-specific walkthrough/reference links current when preparing a release.

## One-time setup

1. Open the existing Minecraft **Mods** project in the [author dashboard](https://authors.curseforge.com/). Verify the project ID and license before releasing.
2. Set repository Actions variable `CURSEFORGE_PROJECT_ID` to its numeric ID.
3. Create a CurseForge **author upload API token**, then store it directly as repository Actions secret `CURSEFORGE_TOKEN`. Do not put it in source, chat, release notes, or workflow inputs. A CurseForge Core API key is a different credential.
4. Use [the release workflow](../platforms.md#publish) to distribute verified files. The manual **Distribute GitHub release** workflow defaults to dry run. Complete any project submission step shown by the author dashboard. CurseForge moderation remains a separate process.
5. Run **Sync CurseForge player guide** manually and inspect the saved guide in the dashboard. Only if the endpoint works and the content matches, set repository variable `CURSEFORGE_DESCRIPTION_SYNC_ENABLED` to `true`.

The description workflow uses an **undocumented** `update-project` endpoint. The [official upload API](https://support.curseforge.com/support/solutions/articles/9000197321-curseforge-upload-api) documents file upload/update, not project-description updates. The initial listing must contain the full guide regardless of this probe's result. If unsupported, leave automatic description sync disabled and paste the rendered HTML into the dashboard editor whenever the guide changes. The Wiki link still points to the current GitHub reference.

## Future releases

Use the [shared publishing instructions](../platforms.md#publish) for tag builds, required project IDs, token setup, dry runs, and receipt recovery. The records below describe the original Forge-only submissions. Those files and receipts remain unchanged.

## First submission

On November 22, 2026, GitHub Actions uploaded `forgotten-island-0.5.0.jar` as a Beta for Minecraft 1.20.1 on Forge. The receipt identifies project `1825044`, file `9763079`, and the SHA-256 of the GitHub release JAR. [Publishing run](https://github.com/ericnograles/forgotten-island-minecraft-mod/actions/runs/45083293596) · [Publication receipt](https://github.com/ericnograles/forgotten-island-minecraft-mod/releases/download/v0.5.0/curseforge-publication.json)

At submission, the author dashboard showed the file undergoing its malware scan and the new project awaiting moderator approval. The project uses CurseForge-only distribution. [Author file status](https://authors.curseforge.com/#/projects/1825044/files/9763079) · [Public listing after approval](https://www.curseforge.com/minecraft/mc-mods/forgotten-island-wild-companions)

## Moon Pursuit submission

On November 24, 2026, CurseForge accepted the 0.6.0 Beta as file `9800084` for project `1825044`. Its JAR SHA-256 is `4e3e68bcd1b05436d19a941c866069affa45eaf2214fd09db0732930a5f98d25`. The description workflow also submitted the updated player guide. [File receipt](https://github.com/ericnograles/forgotten-island-minecraft-mod/releases/download/v0.6.0/curseforge-publication.json) · [Player-guide sync](https://github.com/ericnograles/forgotten-island-minecraft-mod/actions/runs/45493780393) · [Author file status](https://authors.curseforge.com/#/projects/1825044/files/9800084)
