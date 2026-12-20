"""Generate Bedrock packs from the Java roster, original meshes, textures and calls."""
import hashlib
import io
import json
import math
from pathlib import Path
import re
import shutil
import uuid
from zipfile import ZipFile, ZipInfo, ZIP_DEFLATED

HERE = Path(__file__).resolve().parent
ROOT = HERE.parent
OUT = HERE / 'build'
BP, RP = OUT / 'behavior_pack', OUT / 'resource_pack'
RES = ROOT / 'src/main/resources'
ASSETS = RES / 'assets/forgottenisland'
VERSION = [int(v) for v in json.loads((ROOT / 'targets.json').read_text())['version'].split('-')[0].split('.')]
ENGINE = [1, 21, 100]
FORMAT = '.'.join(map(str, ENGINE))
API = json.loads((HERE / 'package.json').read_text())['devDependencies']['@minecraft/server-legacy'].split('@')[-1]
NAME = "Forgotten Island: Wild Companions"
NS = "forgotten_island:"


def identifier(name):
    return str(uuid.uuid5(uuid.NAMESPACE_URL, 'https://github.com/ericnograles/forgotten-island-minecraft-mod/bedrock/' + name))


def emit(file, value):
    file.parent.mkdir(parents=True, exist_ok=True)
    file.write_text(value if isinstance(value, str) else json.dumps(value, indent=2, ensure_ascii=False) + '\n', encoding='utf-8')


def copy(source, dest):
    dest.parent.mkdir(parents=True, exist_ok=True)
    shutil.copyfile(source, dest)


def roster():
    java = (ROOT / 'src/main/java/com/forgottenisland/entity/Species.java').read_text()
    result = {}
    for row in re.findall(r'^    [A-Z_]+\((.*)\)[,;]$', java, re.M):
        values = re.findall(r'"[^"]*"|[^, ]+', row)
        key, name, width, height, hp, base, accent, flies, ride, item, role, ability, secondary = values
        key = json.loads(key)
        if key in result:
            raise ValueError(f'Duplicate ID {key}')
        result[key] = dict(name=json.loads(name), width=float(width.rstrip('f')), height=float(height.rstrip('f')),
                           hp=int(hp), base=base.replace('0x', '#'), accent=accent.replace('0x', '#'),
                           flies=flies == 'true', mount=ride == 'true', gift='minecraft:' + item.split('.')[1].lower(),
                           role=json.loads(role), ability=json.loads(ability))
    if len(result) != len(re.findall(r'^    [A-Z_]+\(', java, re.M)) or not result:
        raise ValueError('Check Species.java declarations')
    return result


def manifest(kind):
    label = 'Behavior' if kind == 'data' else 'Resources'
    pack = {'format_version': 2,
            'header': {'name': f'{NAME} · {label} (Preview)', 'description': 'Befriend, call and ride wild companions.',
                       'min_engine_version': ENGINE, 'uuid': identifier(kind), 'version': VERSION},
            'modules': [{'type': kind, 'uuid': identifier(kind + '-module'), 'version': VERSION}],
            'metadata': {'authors': ['Forgotten Island mod contributors'], 'license': (ROOT / 'LICENSE').read_text()}}
    if kind == 'data':
        pack['modules'].append({'type': 'script', 'language': 'javascript', 'entry': 'scripts/main.js',
                                'uuid': identifier('scripts'), 'version': VERSION})
        pack['dependencies'] = [{'uuid': identifier('resources'), 'version': VERSION},
                                {'module_name': '@minecraft/server', 'version': API}]
    else:
        pack['header']['pack_scope'] = 'world'
        pack['dependencies'] = [{'uuid': identifier('data'), 'version': VERSION}]
    return pack


def geometry(key):
    mesh = json.loads((ASSETS / f'models/creature/{key}.json').read_text())
    # Java pivots are parent-relative. Bedrock stores absolute rest pivots, with X and Y reversed.
    bones = [{'name': 'root', 'pivot': [0, 0, 0]}]
    parents = {'root': bones[0]}
    for part in mesh['bones']:
        parent = parents[part.get('parent', 'root')]
        x, y, z = part['pivot']
        pivot = [round(a + b, 5) for a, b in zip(parent['pivot'], (-x, -y, z))]
        rx, ry, rz = part['rotation']
        name = part['name'].replace('-', 'neg')
        # Raww has distinct dog and upright head/tail bones with the same local names.
        if key == 'raww' and parent['name'].startswith('dog'):
            name = 'dog_' + name
        bone = {'name': name, 'parent': parent['name'], 'pivot': pivot,
                'rotation': [round(math.degrees(r), 5) for r in (-rx, -ry, rz)]}
        for bx, by, bz, w, h, d, material in part['boxes']:
            origin = [round(a + b, 5) for a, b in zip(pivot, (-bx - w, -by - h, bz))]
            bone.setdefault('cubes', []).append({'origin': origin, 'size': [w, h, d], 'uv': [128 * material, 0]})
        bones.append(bone)
        parents[part['name']] = bone
    if len(set(b['name'] for b in bones)) != len(bones):
        raise ValueError('Duplicate Bedrock bone for ' + key)
    desc = {'identifier': 'geometry.forgotten_island.' + key,
            'texture_width': mesh['texture_width'], 'texture_height': mesh['texture_height'],
            'visible_bounds_width': 20 if key == 'bakunawa' else 7,
            'visible_bounds_height': 8, 'visible_bounds_offset': [0, 1.8, 0]}
    return {'format_version': '1.12.0', 'minecraft:geometry': [{'description': desc, 'bones': bones}]}


def animation(key, bones):
    parts = {}
    for bone in bones:
        name = bone['name']
        sign = -1 if name.endswith('right') else 1
        walk = 'math.sin(query.modified_distance_moved * 38) * math.min(1, query.modified_move_speed)'
        if name == 'root':
            hover = 0.7 if key in ('zippy', 'manang') else 0.17
            parts[name] = {'position': [0, f'math.sin(query.life_time * 90) * {hover}', 0]}
        elif name in ('head', 'dog_head'):
            parts[name] = {'rotation': ['math.clamp(query.target_x_rotation, -25, 25)',
                                       'math.clamp(query.target_y_rotation, -40, 40)', 0]}
        elif name.startswith(('leg_', 'arm_', 'dog_front_', 'dog_back_')):
            amp = (-28 if name.startswith(('arm_', 'dog_back_')) else 38) * sign
            parts[name] = {'rotation': [f'{walk} * {amp}', 0, 0]}
        elif name.startswith('segment'):
            phase = int(name[7:]) * 30
            parts[name] = {'rotation': [f'math.sin(query.life_time * 90 - {phase}) * 2.6',
                                       f'math.sin(query.life_time * 110 - {phase}) * 7', 0]}
        elif name.startswith(('wing_', 'fin_', 'ear_')):
            amp = 33 if name.startswith('wing_') else 8
            freq = 970 if key == 'zippy' else 360
            parts[name] = {'rotation': [0, 0, f'math.sin(query.life_time * {freq}) * {amp * sign}']}
        elif name in ('tail', 'dog_tail'):
            parts[name] = {'rotation': [0, 'math.sin(query.life_time * 255) * 23', 0]}
        elif name.startswith('flame'):
            parts[name] = {'scale': f'1 + math.sin(query.life_time * 460 + {int(name[-1]) * 120}) * 0.09'}
    return {'loop': True, 'bones': parts}


def client(key, pet, controllers, animations):
    mesh = geometry(key)
    emit(RP / f'models/entity/{key}.geo.json', mesh)
    copy(ASSETS / f'textures/entity/{key}.png', RP / f'textures/forgotten/island/entity/{key}.png')
    copy(ASSETS / f'sounds/{key}_call.ogg', RP / f'sounds/forgotten/island/{key}_call.ogg')
    motion = 'animation.forgotten_island.' + key
    animations[motion] = animation(key, mesh['minecraft:geometry'][0]['bones'])
    controller = 'controller.render.forgotten_island.' + ('raww' if key == 'raww' else 'companion')
    controllers[controller] = {'geometry': 'Geometry.default', 'materials': [{'*': 'Material.default'}],
                               'textures': ['Texture.default']}
    if key == 'raww':
        controllers[controller]['part_visibility'] = [{'dog': 'query.variant == 1'}, {'upright': 'query.variant != 1'}]
    desc = {'identifier': NS + key, 'materials': {'default': 'entity_alphatest'},
            'textures': {'default': 'textures/forgotten/island/entity/' + key},
            'geometry': {'default': 'geometry.forgotten_island.' + key},
            'animations': {'motion': motion}, 'scripts': {'animate': ['motion']},
            'render_controllers': [controller], 'spawn_egg': {'base_color': pet['base'], 'overlay_color': pet['accent']}}
    emit(RP / f'entity/{key}.entity.json', {'format_version': '1.10.0', 'minecraft:client_entity': {'description': desc}})


def behavior(key, pet):
    flying = pet['flies'] and key != 'bakunawa'
    amphibious = key in ('bakunawa', 'mermahn')
    base = {
        'minecraft:type_family': {'family': ['forgottenisland_companion', 'mob']},
        'minecraft:health': {'value': pet['hp'], 'max': pet['hp']},
        'minecraft:collision_box': {'width': pet['width'], 'height': pet['height']},
        'minecraft:physics': {'has_gravity': not flying}, 'minecraft:pushable': {'is_pushable': True},
        'minecraft:movement': {'value': 0.25}, 'minecraft:jump.static': {},
        'minecraft:nameable': {}, 'minecraft:persistent': {}, 'minecraft:attack': {'damage': 4},
        'minecraft:breathable': {'breathes_air': True, 'breathes_water': amphibious, 'total_supply': 15},
        'minecraft:behavior.look_at_player': {'priority': 7, 'look_distance': 8},
        'minecraft:behavior.random_look_around': {'priority': 9},
        'minecraft:tameable': {'probability': 0, 'tame_items': [pet['gift']],
                               'tame_event': {'event': NS + 'bond', 'target': 'self'}},
        'minecraft:interact': {'interactions': [{'interact_text': 'action.interact.forgottenisland',
            'on_interact': {'event': NS + 'inspect', 'target': 'self'}}]},
    }
    if flying:
        base.update({'minecraft:can_fly': {}, 'minecraft:movement.fly': {}, 'minecraft:flying_speed': {'value': 0.2},
                     'minecraft:navigation.fly': {'can_path_over_water': True, 'avoid_damage_blocks': True}})
    else:
        base.update({'minecraft:navigation.walk': {'can_path_over_water': True, 'can_swim': True,
                                                  'avoid_damage_blocks': True},
                     'minecraft:movement.basic': {}, 'minecraft:behavior.float': {'priority': 0}})
    active = {'minecraft:behavior.follow_owner': {'priority': 4, 'speed_multiplier': 1.2,
              'start_distance': 6, 'stop_distance': 2.5, 'can_teleport': True}}
    if flying:
        active['minecraft:behavior.random_hover'] = {'priority': 8, 'xz_dist': 5, 'y_dist': 2,
                                                     'y_offset': 1, 'hover_height': {'min': 1, 'max': 3}}
    else:
        active['minecraft:behavior.random_stroll'] = {'priority': 8, 'speed_multiplier': 0.8}
    bond = {'minecraft:is_tamed': {}}
    if pet['mount']:
        seat = {'bakunawa': [0, 1.7, 0], 'sarimanok': [0, 1.5, 0], 'datu': [0, 2.6, -0.55]}[key]
        bond['minecraft:rideable'] = {'seat_count': 1, 'family_types': ['player'], 'controlling_seat': 0,
                                      'rider_can_interact': True, 'pull_in_entities': False,
                                      'on_rider_enter_event': NS + 'mounted',
                                      'on_rider_exit_event': NS + 'dismounted',
                                      'seats': [{'position': seat}]}
    hostile = [{'filters': {'test': 'is_family', 'subject': 'other', 'value': 'monster'}}]
    groups = {NS + 'bonded': bond, NS + 'moving': active,
              NS + 'guarding': {'minecraft:behavior.owner_hurt_by_target': {'priority': 1, 'entity_types': hostile},
                                  'minecraft:behavior.owner_hurt_target': {'priority': 2, 'entity_types': hostile},
                                  'minecraft:behavior.melee_attack': {'priority': 3, 'speed_multiplier': 1.15}}}
    events = {NS + 'inspect': {}}
    for event, group, action in [('bond', 'bonded', 'add'), ('stay', 'moving', 'remove'),
                                  ('follow', 'moving', 'add'), ('defend', 'guarding', 'add'),
                                  ('passive', 'guarding', 'remove')]:
        events[NS + event] = {action: {'component_groups': [NS + group]}}
    events[NS + 'bond']['add']['component_groups'].append(NS + 'moving')
    if pet['mount']:
        if pet['flies']:
            controls = {'minecraft:input_air_controlled': {}, 'minecraft:can_fly': {},
                        'minecraft:physics': {'has_gravity': False}, 'minecraft:flying_speed': {'value': 0.3}}
        else:
            controls = {'minecraft:input_ground_controlled': {}, 'minecraft:can_power_jump': {}}
        groups[NS + 'ridden'] = controls
        events[NS + 'mounted'] = {'add': {'component_groups': [NS + 'ridden']}}
        events[NS + 'dismounted'] = {'remove': {'component_groups': [NS + 'ridden']}}
    if key == 'raww':
        groups[NS + 'dog'] = {'minecraft:variant': {'value': 1},
                             'minecraft:timer': {'looping': False, 'time': 5, 'time_down_event':
                                                  {'event': NS + 'revert', 'target': 'self'}}}
        events[NS + 'transform'] = {'add': {'component_groups': [NS + 'dog']}}
        events[NS + 'revert'] = {'remove': {'component_groups': [NS + 'dog']}}
    desc = {'identifier': NS + key, 'is_spawnable': True, 'is_summonable': True, 'is_experimental': False}
    return {'format_version': FORMAT, 'minecraft:entity': {'description': desc, 'component_groups': groups,
                                                            'components': base, 'events': events}}


def item(key, title, icon, ingredients, lang, entity=None):
    components = {'minecraft:icon': {'textures': {'default': 'forgottenisland_' + icon}},
                  'minecraft:max_stack_size': 1 if not entity else 16,
                  'minecraft:display_name': {'value': f'item.{NS}{key}.name'}}
    if entity:
        components['minecraft:entity_placer'] = {'entity': NS + entity}
    lang.append(f'item.{NS}{key}.name={title}')
    desc = {'identifier': NS + key}
    emit(BP / f'items/{key}.json', {'format_version': FORMAT,
        'minecraft:item': {'description': {**desc, 'menu_category': {'category': 'equipment'}}, 'components': components}})
    emit(BP / f'recipes/{key}.json', {'format_version': '1.20.10',
         'minecraft:recipe_shapeless': {'description': desc, 'tags': ['crafting_table'],
             'unlock': [{'item': ingredients[0]}], 'ingredients': [{'item': entry} for entry in ingredients], 'result': {'item': NS + key, 'count': 1}}})


def archive(entries):
    data = io.BytesIO()
    with ZipFile(data, 'w') as z:
        for name, contents in sorted(entries):
            z.writestr(ZipInfo(name, (2026, 1, 1, 0, 0, 0)), contents, compress_type=ZIP_DEFLATED, compresslevel=9)
    return data.getvalue()


def build():
    pets = roster()
    for path, kind in ((BP, 'data'), (RP, 'resources')):
        if path.exists():
            shutil.rmtree(path)
        emit(path / 'manifest.json', manifest(kind))
        copy(ASSETS / 'textures/item/bakunawa_spawn_egg.png', path / 'pack_icon.png')
    lang = ['action.interact.forgottenisland=Interact']
    sounds, controllers, animations = {}, {}, {}
    for key, pet in pets.items():
        emit(BP / f'entities/{key}.json', behavior(key, pet))
        client(key, pet, controllers, animations)
        sounds[f'forgottenisland.{key}_call'] = {'category': 'neutral', 'sounds': [f'sounds/forgotten/island/{key}_call']}
        lang.extend([f"entity.{NS}{key}.name={pet['name']}", f"item.spawn_egg.entity.{NS}{key}.name=Spawn {pet['name']}"])
        item(key + '_charm', pet['name'] + ' Charm', 'creature_guide',
             ['minecraft:egg', 'minecraft:amethyst_shard', pet['gift']], lang, key)
    whistle = json.loads((RES / 'data/forgottenisland/recipes/friendship_whistle.json').read_text())
    item('friendship_whistle', 'Friendship Whistle', 'friendship_whistle',
         [i['item'] for i in whistle['ingredients']], lang)
    icons = {}
    for icon in ('friendship_whistle', 'creature_guide'):
        copy(ASSETS / f'textures/item/{icon}.png', RP / f'textures/forgotten/island/items/{icon}.png')
        icons['forgottenisland_' + icon] = {'textures': ['textures/forgotten/island/items/' + icon]}
    emit(RP / 'textures/item_texture.json', {'resource_pack_name': 'forgottenisland', 'texture_name': 'atlas.items',
                                            'texture_data': icons})
    emit(RP / 'animations/companions.animation.json', {'format_version': '1.8.0', 'animations': animations})
    emit(RP / 'render_controllers/companions.render_controllers.json', {'format_version': '1.8.0', 'render_controllers': controllers})
    emit(RP / 'sounds/sound_definitions.json', {'format_version': '1.14.0', 'sound_definitions': sounds})
    emit(RP / 'texts/languages.json', ['en_US'])
    emit(RP / 'texts/en_US.lang', '\n'.join(lang) + '\n')
    for script in sorted((HERE / 'scripts').glob('*.js')):
        copy(script, BP / 'scripts' / script.name)
    emit(BP / 'scripts/roster.js', 'export const roster = ' + json.dumps(pets, ensure_ascii=False, indent=2) + ';\n')
    if not (BP / 'scripts/main.js').is_file():
        raise ValueError('Missing Bedrock Script API entry point')
    package(OUT, BP, RP, '.'.join(map(str, VERSION)) + '-preview')


def package(folder, behavior_pack, resource_pack, version):
    target = folder / ('forgotten-island-bedrock-' + version + '.mcaddon')
    packs = [(f'forgottenisland_{path.name}.mcpack', archive([(f.relative_to(path).as_posix(), f.read_bytes())
              for f in path.rglob('*') if f.is_file()])) for path in (behavior_pack, resource_pack)]
    target.write_bytes(archive(packs))
    digest = hashlib.sha256(target.read_bytes()).hexdigest()
    emit(folder / 'SHA256SUMS.txt', f'{digest}  {target.name}\n')
    print(f'{target.name} · SHA-256 {digest}')


if __name__ == '__main__':
    build()
