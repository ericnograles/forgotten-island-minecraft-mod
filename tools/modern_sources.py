"""Versioned source aliases for renames. Changes to gameplay or calling conventions stay in Java."""
from pathlib import Path
import re
import sys

# Apply these to 1.21 Mojang names only, after choosing the explicit NeoForge lines.
ALIASES = {
    "ResourceLocation": "Identifier",
    "net.minecraft.Util": "net.minecraft.util.Util",
    ".location()": ".identifier()",
    ".isClientSide": ".isClientSide()",
    ".serverLevel()": ".level()",
    ".getSharedSpawnPos()": ".getRespawnData().pos()",
    "isControlledByLocalInstance()": "isLocalInstanceAuthoritative()",
    ".getMinBuildHeight()": ".getMinY()",
    ".getMaxBuildHeight()": ".getMaxY()+1",
    ".setUnsaved(true)": ".markUnsaved()",
    ".toLong()": ".pack()",
    "ChunkPos.asLong(": "ChunkPos.pack(",
    "new ChunkPos(": "ChunkPos.containing(",
    "new net.minecraft.world.level.ChunkPos(": "net.minecraft.world.level.ChunkPos.containing(",
    "Mth.clamp(": "Math.clamp(",
    ".setInvulnerable(": ".setPermanentlyInvulnerable(",
    ".hurt(": ".hurtOrSimulate(",
    ".moveTo(": ".snapTo(",
    ".invulnerableTime": ".damageCooldownTime",
    ".registryOrThrow(": ".lookupOrThrow(",
    ".getHolderOrThrow(": ".getOrThrow(",
    ".getAllKeys()": ".keySet()",
    ".getAsString()": ".asString().orElseThrow()",
    ".getCompound(": ".getCompoundOrEmpty(",
    "MobEffects.DAMAGE_RESISTANCE": "MobEffects.RESISTANCE",
    "MobEffects.MOVEMENT_SPEED": "MobEffects.SPEED",
    "MobEffects.MOVEMENT_SLOWDOWN": "MobEffects.SLOWNESS",
    "MobEffects.JUMP": "MobEffects.JUMP_BOOST",
    "MobEffects.DIG_SPEED": "MobEffects.HASTE",
    ".gift.getDescription()": ".gift.getDefaultInstance().getHoverName()",
    ".getDayTime()": ".getOverworldClockTime()",
    "EntityType.PIG": "EntityTypes.PIG",
    "EntityType.ZOMBIE": "EntityTypes.ZOMBIE",
    "EntityType.VINDICATOR": "EntityTypes.VINDICATOR",
    ".drawString(": ".text(",
    ".drawCenteredString(": ".centeredText(",
    ".drawWordWrap(": ".textWithWordWrap(",
    "mc.screen": "mc.gui.screen()",
    ".setScreen(": ".gui.setScreen(",
    "mc.options.hideGui": "mc.gui.hud.isHidden()",
    "RenderGuiLayerEvent": "RenderHudLayerEvent",
    "CustomizeGuiOverlayEvent": "CustomizeHudOverlayEvent",
    "RenderGuiEvent": "RenderHudEvent",
    "RegisterGuiLayersEvent": "RegisterHudLayersEvent",
}


def remap(s):
    """Translate a shared Java line. Explicit 26.4.1 lines bypass all aliases."""
    if s.lstrip().startswith(("//", "*", "/*")):
        return s
    for old, new in ALIASES.items():
        s = s.replace(old,new)
    s = s.replace("net.minecraft.util.Math.clamp", "Math.clamp")
    s = re.sub(r"\bGuiGraphics\b", "GuiGraphicsExtractor", s)
    s = re.sub(r'\b(player|p|pilot|owner|sender)\.server\b',r'\1.level().getServer()',s)
    s = re.sub(r'\b(pos|chunk|cp|chunkPos|position|currentChunk)\.([xz])\b(?!\()',r'\1.\2()',s)
    s = re.sub(r'\.create\((level|l|server|world|mc.level|minecraft.level|p.level\(\)|h.getLevel\(\)|helper.getLevel\(\))\)',r'.create(\1,net.minecraft.world.entity.EntitySpawnReason.TRIGGERED)',s)
    s = re.sub(r'\.getList\(([^,]+),\s*Tag\.TAG_\w+\)',r'.getListOrEmpty(\1)',s)
    for key,val in [('Int','0'),('Long','0L'),('String','""'),('Boolean','false'),('Float','0f'),('Double','0d')]:
        s = re.sub(r'\.get'+key+r'\(("[^"]+"|key|COOLDOWN|PURSUIT|REVEAL|id)\)',r'.get'+key+r'Or(\1,'+val+r')',s)
    s = re.sub(r'\.getLongArray\(("[^"]+")\)',r'.getLongArray(\1).orElseGet(()->new long[0])',s)
    s = re.sub(r'\.putUUID\(("[^"]+"),',r'.store(\1,net.minecraft.core.UUIDUtil.CODEC,',s)
    s = re.sub(r'\.getUUID\(("[^"]+")\)',r'.read(\1,net.minecraft.core.UUIDUtil.CODEC).orElseThrow()',s)
    s = re.sub(r'\.hasUUID\(("[^"]+")\)',r'.read(\1,net.minecraft.core.UUIDUtil.CODEC).isPresent()',s)
    s = re.sub(r'\.displayClientMessage\(([^;\n]*?),\s*true\)',r'.sendOverlayMessage(\1)',s)
    s = re.sub(r'\.displayClientMessage\(([^;\n]*?),\s*false\)',r'.sendSystemMessage(\1)',s)
    s = re.sub(r'\b(?:java.util.)?List<Component> lines,','net.minecraft.world.item.component.TooltipDisplay display,java.util.function.Consumer<Component> lines,',s)
    s = s.replace("lines.add(Component.", "lines.accept(Component.")
    for mat,kind in [('WOOL','WOOL'),('TERRACOTTA','DYED_TERRACOTTA')]:
        s = re.sub('Blocks.([A-Z]+)_'+mat+r'\b',lambda m:'Blocks.'+kind+'.'+m.group(1).lower()+'()',s)
    return s


TEST = re.compile(r'@GameTest\(template="empty"(?:,timeoutTicks=(\d+))?\)\s+public static void (\w+)\(')
TEST_IMPORTS = ("@GameTestHolder", "@PrefixGameTestTemplate", "import net.neoforged.neoforge.gametest", "@GameTest(")


def collect_cases(owner, source):
    """Use the same methods and timeouts for the modern function registry."""
    cases = []
    for ticks, method in TEST.findall(source):
        cases.append(f'        new Case("{method.lower()}", {ticks or 100}, {owner}::{method})')
    if len(cases) != source.count("@GameTest("):
        raise ValueError(f"Unsupported GameTest declaration in {owner}")
    return cases


def select(source):
    for line in source.splitlines():
        if line.endswith(" // @pre26") or line.lstrip().startswith(TEST_IMPORTS):
            continue
        if line.lstrip().startswith("// @26 "):
            yield line.replace("// @26 ", "", 1)
        else:
            yield remap(line)


def generate(shared, bindings, output):
    cases = []
    for path in sorted(shared.rglob("*.java")):
        relative = path.relative_to(shared)
        if (bindings / relative).is_file():
            continue
        source = path.read_text(encoding="utf-8")
        cases.extend(collect_cases(path.stem, source))
        target = output / relative
        target.parent.mkdir(parents=True, exist_ok=True)
        target.write_text("\n".join(select(source)) + "\n", encoding="utf-8")
    if not cases:
        raise ValueError("No GameTests found")
    for path in sorted(bindings.rglob("*.java")):
        source = path.read_text(encoding="utf-8")
        if path.name == "ModernTests.java":
            source = source.replace("        // @cases", ",\n".join(cases))
        target = output / path.relative_to(bindings)
        target.parent.mkdir(parents=True, exist_ok=True)
        target.write_text(source, encoding="utf-8")


if __name__ == "__main__":
    generate(*map(Path, sys.argv[1:]))
