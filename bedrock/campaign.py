"""Build the current-engine upgrade without modifying the 1.21 companion pack."""
import json
import re
import shutil
import subprocess

import build
from build import ASSETS, HERE, NS, OUT, RES, ROOT, copy, emit

DEST = OUT / 'campaign'
BP, RP = DEST / 'behavior_pack', DEST / 'resource_pack'
JAVA = ROOT / 'src/main/java/com/forgottenisland/adventure'
VERSION = [0, 7, 1]
FORMAT = '1.26.70'
TEX = 'textures/forgotten/island/'
BIOMES = {'forgotten_island': 'beach', 'highlands': 'bamboo_jungle',
          'bakunawa_interior': 'dripstone_caves', 'moon': 'the_end'}


def read(path):
    return json.loads(path.read_text())


def packs():
    deps = read(HERE / 'package.json')['devDependencies']
    for source, dest in [(build.BP, BP), (build.RP, RP)]:
        shutil.copytree(source, dest)
        file = dest / 'manifest.json'
        pack = read(file)
        h = pack['header']
        h.update(name=h['name'].replace('(Preview)', '(Adventure)'),
                 description='Four realms, festival trails, boss battles and Moon Pursuit.',
                 min_engine_version=list(map(int, FORMAT.split('.'))))
        pack['dependencies'] = pack['dependencies'][:1]
        for entry in [h, *pack['modules'], *pack['dependencies']]:
            entry['version'] = VERSION
        if dest == BP:
            for module in ('@minecraft/server', '@minecraft/server-ui'):
                pack['dependencies'].append({'module_name': module, 'version': deps[module]})
        emit(file, pack)
    for name, biome in BIOMES.items():
        components = {'minecraft:generation': {'generator_type': 'void'},
                      'minecraft:dimension_height': {'min_y': -64, 'height_range': 384},
                      'minecraft:default_biome': {'biome': 'minecraft:' + biome}}
        if name in ('forgotten_island', 'highlands'):
            components['minecraft:clouds'] = {'height': 192}
        emit(BP / f'dimensions/{name}.json', {'format_version': '1.26.50', 'minecraft:dimension':
             {'description': {'identifier': NS + name}, 'components': components}})


def shared_data():
    routes = (JAVA / 'IslandLayout.java').read_text().split('ROUTES={', 1)[1].split('};', 1)[0]
    frame = (JAVA / 'StarPattern.java').read_text().split('PLAN = List.of(', 1)[1].split(');', 1)[0]
    values = {'routes': json.loads('[' + routes.replace('{', '[').replace('}', ']') + ']'),
              'frame': json.loads('[' + frame + ']'), 'recipes': []}
    for file in sorted((RES / 'data/forgottenisland/recipes').glob('*.json')):
        recipe = read(file)
        kind = recipe.pop('type').replace('crafting_', 'recipe_')
        recipe.pop('category', None)
        recipe.update(description={'identifier': NS + file.stem}, tags=['crafting_table'])
        recipe['unlock'] = [next(iter(recipe['key'].values())) if 'key' in recipe else recipe['ingredients'][0]]
        recipe['result'].setdefault('count', 1)
        recipe = json.loads(json.dumps(recipe).replace('forgottenisland:', NS))
        if file.stem == 'bakunawa_spawn_egg':
            # Bedrock reserves <entity>_spawn_egg for the automatic Creative egg.
            recipe['result']['item'] = NS + 'horned_bakunawa_egg'
        emit(BP / 'recipes' / file.name, {'format_version': '1.20.10', kind: recipe})
        title = recipe['result']['item'].split(':')[1].replace('_', ' ').title()
        if 'pattern' in recipe:
            grid = '\n'.join(s.replace(' ', '·') for s in recipe['pattern'])
            parts = [k + ' = ' + v['item'].split(':')[1].replace('_', ' ') for k, v in recipe['key'].items()]
            text = grid + '\n' + '\n'.join(parts)
        else:
            text = ' + '.join(i['item'].split(':')[1].replace('_', ' ') for i in recipe['ingredients'])
        values['recipes'].append(title + '\n' + text)
    emit(BP / 'scripts/layout.js', ''.join(f'export const {k} = {json.dumps(v)};\n' for k, v in values.items()))


def blocks(lang):
    atlas = {}
    custom = [('star_portal', 15)] + [(f'bakunawa_egg_{i}', 5) for i in range(4)]
    for key, light in [('parol_stone', 3), ('parol_lantern', 15), ('stomach_tissue', 3), ('stomach_crystal', 15), *custom]:
        icon = 'forgottenisland_' + key
        atlas[icon] = {'textures': [TEX + 'blocks/' + key]}
        copy(ASSETS / f'textures/block/{key}.png', RP / (TEX + f'blocks/{key}.png'))
        protected = key.startswith('stomach')
        components = {'minecraft:geometry': 'minecraft:geometry.full_block',
                      'minecraft:material_instances': {'*': {'texture': icon, 'render_method': 'opaque'}},
                      'minecraft:light_emission': light,
                      'minecraft:destructible_by_explosion': False,
                      'minecraft:destructible_by_mining': {'seconds_to_destroy': 0.2 if key == 'stomach_crystal' else 1}
                      if key != 'stomach_tissue' else False}
        desc = {'identifier': NS + key}
        if (key, light) in custom:
            portal = key == 'star_portal'
            model = read(ASSETS / f'models/block/{key}.json')
            cubes = []
            for box in model['elements']:
                a, b = box['from'], box['to']
                cubes.append({'origin': [a[0]-8, a[1], a[2]-8], 'size': [y-x for x,y in zip(a,b)],
                              'uv': {d: {'uv': [0, 0], 'uv_size': [16, 16]} for d in box['faces']}})
            geo = 'geometry.forgotten_island.' + key
            emit(RP / f'models/blocks/{key}.geo.json', {'format_version': '1.12.0', 'minecraft:geometry': [{
                 'description': {'identifier': geo, 'texture_width': 16, 'texture_height': 16},
                 'bones': [{'name': 'main', 'pivot': [0, 0, 0], 'cubes': cubes}]}]})
            components['minecraft:geometry'] = geo
            components['minecraft:collision_box'] = False if portal else {'origin': [-5,0,-5], 'size': [10,12,10]}
            components['minecraft:selection_box'] = {'origin': [-8,0,-8], 'size': [16,2,16]} if portal else components['minecraft:collision_box']
            components['minecraft:material_instances']['*']['render_method'] = 'alpha_test'
            components['minecraft:loot'] = 'loot_tables/forgotten/island/empty.json'
        elif not protected:
            desc['menu_category'] = {'category': 'construction'}
        emit(BP / f'blocks/{key}.json', {'format_version': '1.21.100',
             'minecraft:block': {'description': desc, 'components': components}})
        lang.append(f"tile.{NS}{key}.name=" + ('Memory Crystal' if key == 'stomach_crystal' else key.replace('_', ' ').title()))
    emit(BP / 'loot_tables/forgotten/island/empty.json', {'pools': []})
    emit(RP / 'textures/flipbook_textures.json', [{'flipbook_texture': TEX + 'blocks/star_portal',
         'atlas_tile': 'forgottenisland_star_portal', 'ticks_per_frame': 3, 'blend_frames': True}])
    emit(RP / 'textures/terrain_texture.json', {'resource_pack_name': 'forgottenisland',
         'texture_name': 'atlas.terrain', 'padding': 8, 'num_mip_levels': 4, 'texture_data': atlas})


def items(lang):
    atlas = read(RP / 'textures/item_texture.json')
    slots = {'helmet': ('head', 100), 'chestplate': ('chest', 900), 'leggings': ('legs', 250),
             'boots': ('feet', 69), 'wings': ('chest', 0)}
    for key in sorted([p.stem for p in (ASSETS / 'textures/item').glob('*.png')
                       if p.stem not in ('friendship_whistle', 'showcase_wand')] + ['moon_rocket']):
        name = {'star_necklace': 'Homeward Star Necklace', 'bakunawa_spawn_egg': 'Horned Bakunawa Egg',
                'creature_guide': 'Forgotten Island Field Guide'}.get(key, key.replace('_', ' ').title())
        icon = 'forgottenisland_' + key
        if key == 'moon_rocket':
            # The rideable uses a separate 3D model. Reuse the Bedrock firework icon in inventory.
            icon = 'fireworks'
        else:
            copy(ASSETS / f'textures/item/{key}.png', RP / (TEX + f'items/{key}.png'))
            atlas['texture_data'][icon] = {'textures': [TEX + 'items/' + key]}
        if key == 'bakunawa_spawn_egg':
            key = 'horned_bakunawa_egg'
        components = {'minecraft:icon': {'textures': {'default': icon}},
                      'minecraft:max_stack_size': 64 if key == 'prismatic_crystal' else 1,
                      'minecraft:display_name': {'value': f'item.{NS}{key}.name'}}
        if key in ('creature_guide', 'moon_rocket', 'star_necklace') or key.endswith('_egg'):
            components.update({NS + 'use': {}, 'minecraft:interact_button': True})
        slot = key.split('_')[-1]
        if slot in slots or slot == 'sword' or key == 'star_necklace':
            life = {'wings': 648, 'necklace': 64}.get(slot, 4096)
            components['minecraft:durability'] = {'max_durability': life}
            if slot != 'necklace':
                repair = {'wings': 'minecraft:phantom_membrane', 'sword': 'minecraft:netherite_ingot'}
                components['minecraft:repairable'] = {'repair_items': [{
                    'items': [repair.get(slot, NS + 'prismatic_crystal')], 'repair_amount': life // 4}]}
                components['minecraft:enchantable'] = {'slot': 'armor_torso' if slot == 'wings' else
                    'sword' if slot == 'sword' else 'armor_' + {'boots': 'feet', 'helmet': 'head',
                    'chestplate': 'torso', 'leggings': 'legs'}[slot], 'value': 15}
        if slot == 'sword':
            components.update({'minecraft:damage': 8, 'minecraft:hand_equipped': True})
        if slot in slots:
            part, strength = slots[slot]
            components['minecraft:wearable'] = {'slot': 'slot.armor.' + part, 'protection': strength}
        lang.append(f'item.{NS}{key}.name={name}')
        emit(BP / f'items/{key}.json', {'format_version': '1.21.100', 'minecraft:item': {
            'description': {'identifier': NS + key, 'menu_category': {'category': 'equipment'}}, 'components': components}})
    emit(RP / 'textures/item_texture.json', atlas)


def actor(key, name, width, height, components, groups=None, events=None):
    base = {'minecraft:physics': {'has_gravity': False, 'has_collision': False},
            'minecraft:pushable': {'is_pushable': False, 'is_pushable_by_piston': False},
            'minecraft:collision_box': {'width': width, 'height': height},
            'minecraft:fire_immune': {}, 'minecraft:persistent': {},
            'minecraft:type_family': {'family': ['forgottenisland_actor']}}
    emit(BP / f'entities/{key}.json', {'format_version': '1.21.100', 'minecraft:entity': {
        'description': {'identifier': NS + key, 'is_spawnable': False, 'is_summonable': True},
        'components': {**base, **components}, 'component_groups': groups or {}, 'events': events or {}}})
    return f'entity.{NS}{key}.name={name}'


def wearables():
    for part, layer in [('helmet', 1), ('chestplate', 1), ('leggings', 2), ('boots', 1), ('wings', 0)]:
        key = 'manang_wings' if not layer else 'crystal_' + part
        texture = TEX + 'items/manang_wings'
        if layer:
            texture = TEX + 'armor/crystal_' + str(layer)
            copy(ASSETS / f'textures/models/armor/crystal_layer_{layer}.png', RP / (texture + '.png'))
        desc = {'identifier': NS + key, 'materials': {'default': 'armor', 'enchanted': 'armor_enchanted'},
                'geometry': {'default': 'geometry.humanoid.armor.' + part},
                'textures': {'default': texture, 'enchanted': 'textures/misc/enchanted_actor_glint'},
                'render_controllers': ['controller.render.armor']}
        if not layer:
            # Re-parent the model's two articulated wings to the wearer's upper body.
            mesh = build.geometry('manang')
            geo = mesh['minecraft:geometry'][0]
            desc['geometry']['default'] = geo['description']['identifier'] = 'geometry.forgotten_island.manang_wings'
            # Sample the original inventory sprite's gold trim, membrane and dark ribs.
            geo['description'].update(texture_width=32, texture_height=32)
            parts = [{'name': 'body', 'pivot': [0, 24, 0]}]
            for b in geo['bones']:
                if not b['name'].startswith(('wing_', 'spar_')):
                    continue
                if b['parent'] == 'upper':
                    b['parent'] = 'body'
                b['pivot'][1] -= 5
                for c in b['cubes']:
                    c['origin'][1] -= 5
                    uv = {256: [27, 15], 384: [27, 3], 768: [25, 15]}[c['uv'][0]]
                    c['uv'] = {side: {'uv': uv, 'uv_size': [1, 1]}
                               for side in ('north', 'south', 'east', 'west', 'up', 'down')}
                parts.append(b)
            geo['bones'] = parts
            emit(RP / 'models/entity/manang_wings.geo.json', mesh)
            desc.update(animations={'wings': 'animation.forgotten_island.wings'}, scripts={'animate': ['wings']})
        emit(RP / f'attachables/{key}.json', {'format_version': '1.10.0', 'minecraft:attachable': {'description': desc}})


def actors(lang):
    wing_motion = {f'wing_{side}': {'rotation': [0, 0, f'{sign} * (query.is_on_ground ? 43 : math.sin(query.life_time * 220) * 8)']}
                   for side, sign in (('left', -1), ('right', 1))}
    motions = {'animation.forgotten_island.wings': {'loop': True, 'bones': wing_motion}}
    controllers = {}
    def client(key, geo, tex, animation, storm=False):
        motion = 'animation.forgotten_island.' + key
        motions[motion] = {'loop': True, 'bones': animation}
        render = 'controller.render.forgotten_island.' + key
        controller = {'geometry': 'Geometry.default', 'materials': [{'*': 'Material.default'}],
                      'textures': ['Texture.default']}
        textures = {'default': TEX + 'entity/' + tex}
        if storm:
            textures['storm'] = TEX + 'entity/bakunawa_storm'
            controller.update(arrays={'textures': {'Array.skin': ['Texture.default', 'Texture.storm']}},
                              textures=['Array.skin[query.variant]'],
                              part_visibility=[{'stormwing_*': 'query.variant == 1'}])
        controllers[render] = controller
        desc = {'identifier': NS + key, 'materials': {'default': 'entity_alphatest'}, 'textures': textures,
                'geometry': {'default': 'geometry.forgotten_island.' + geo}, 'animations': {'motion': motion},
                'scripts': {'animate': ['motion']}, 'render_controllers': [render]}
        emit(RP / f'entity/{key}.entity.json', {'format_version': '1.10.0', 'minecraft:client_entity': {'description': desc}})

    for key, name, scale, health in [('bakunawa_boss', 'Bakunawa', 3, 400), ('manang_boss', 'Manang', 2, 220)]:
        serpent = key == 'bakunawa_boss'
        geo = key if serpent else 'manang'
        mesh = build.geometry(geo)
        bones = mesh['minecraft:geometry'][0]['bones']
        anim = build.animation(geo, bones)['bones']
        if serpent:
            for i in range(9):
                # The Java renderer positions each segment at runtime.
                anim['segment' + str(i)]['position'] = [f'math.sin(query.life_time * 90 - {i*35}) * {i+1}',
                                                        f'math.cos(query.life_time * 120 - {i*30}) * 3', 12 + i * 12]
            anim['root'] = {'position': [0, 10, 12]}
            anim['jaw'] = {'rotation': ['query.mark_variant == 1 ? 42 : 12 + math.sin(query.life_time * 170) * 12', 0, 0]}
            for i in range(9):
                side = (-1 if i % 2 else 1) * (i + 1) * 2
                anim['segment' + str(i)]['position'][0] += f' + (query.mark_variant == 2 ? {side} : 0)'
            mesh['minecraft:geometry'][0]['description'].update(visible_bounds_width=48, visible_bounds_height=32)
            emit(RP / f'models/entity/{key}.geo.json', mesh)
            for skin in [key, 'bakunawa_storm']:
                copy(ASSETS / f'textures/entity/{skin}.png', RP / (TEX + 'entity/' + skin + '.png'))
        else:
            anim['upper'] = {'position': [0, 'query.variant * (9 + math.sin(query.life_time * 180) * 3)', 0]}
        client(key, geo, geo, anim, serpent)
        lang.append(actor(key, name, 1.7 if serpent else 1.1, 1.8 if serpent else 2.6,
            {'minecraft:boss': {'should_darken_sky': False, 'hud_range': 48, 'name': name},
             'minecraft:health': {'value': health, 'max': health}, 'minecraft:scale': {'value': scale},
             'minecraft:variant': {'value': 0}, 'minecraft:mark_variant': {'value': 0}},
            {NS + 'second': {'minecraft:variant': {'value': 1}, 'minecraft:scale': {'value': scale + int(serpent)}},
             **{NS + k: {'minecraft:mark_variant': {'value': i}} for i, k in enumerate(('idle', 'bite', 'split'))}},
            {NS + k: {'add': {'component_groups': [NS + k]}} for k in ('second', 'idle', 'bite', 'split')}))
    # Moonrise uses the serpent model without a boss bar or any combat AI.
    client('moonrise', 'bakunawa_boss', 'bakunawa_boss',
           motions['animation.forgotten_island.bakunawa_boss']['bones'], True)
    lang.append(actor('moonrise', 'Bakunawa', 0.1, 0.1,
                      {'minecraft:scale': {'value': 1.4}, 'minecraft:variant': {'value': 0},
                       'minecraft:mark_variant': {'value': 0},
                       'minecraft:timer': {'looping': False, 'time': 6,
                                           'time_down_event': {'event': NS + 'fade', 'target': 'self'}}},
                      {NS + 'fade': {'minecraft:instant_despawn': {}}},
                      {NS + 'fade': {'add': {'component_groups': [NS + 'fade']}}}))
    # Invisible hit regions follow the drawn segments and route damage to one health pool.
    client('body_part', 'bakunawa_boss', 'bakunawa_boss', {'root': {'scale': 0}})
    controllers['controller.render.forgotten_island.body_part']['part_visibility'] = [{'*': False}]
    lang.append(actor('body_part', 'Bakunawa', 3.1, 3.1, {'minecraft:health': {'value': 20, 'max': 20}}))
    copy(ASSETS / 'textures/entity/encounter_moon.png', RP / (TEX + 'entity/encounter_moon.png'))
    emit(RP / 'particles/forgotten/island/moon.particle.json', {'format_version': '1.10.0', 'particle_effect': {
        'description': {'identifier': NS + 'moon_disc', 'basic_render_parameters': {
            'material': 'particles_alpha', 'texture': TEX + 'entity/encounter_moon'}},
        'components': {'minecraft:emitter_rate_instant': {'num_particles': 1},
                       'minecraft:emitter_lifetime_once': {'active_time': 0.1},
                       'minecraft:emitter_shape_point': {}, 'minecraft:particle_lifetime_expression': {'max_lifetime': 0.16},
                       'minecraft:particle_initial_speed': 0,
                       'minecraft:particle_appearance_billboard': {'size': [2, 2], 'facing_camera_mode': 'lookat_xyz',
                           'uv': {'texture_width': 64, 'texture_height': 64, 'uv': [0, 0], 'uv_size': [64, 64]}}}
    }})
    # The rocket uses the pack's existing crystal and gold palette.
    rocket = [{'name': 'hull', 'pivot': [0, 0, 0], 'cubes': [
        {'origin': [x, y, z], 'size': [w, h, d], 'uv': [128 * material, 0]}
        for x, y, z, w, h, d, material in [(-8, 3, -8, 16, 22, 16, 0), (-6, 25, -6, 12, 6, 12, 1),
            (-4, 31, -4, 8, 6, 8, 2), (-2, 37, -2, 4, 4, 4, 2), (-5, 9, -9, 10, 10, 1, 3),
            (-15, 0, -3, 7, 10, 6, 2), (8, 0, -3, 7, 10, 6, 2), (-6, 0, -6, 12, 4, 12, 4)]]}]
    desc = {'identifier': 'geometry.forgotten_island.rocket', 'texture_width': 1024, 'texture_height': 128,
            'visible_bounds_width': 4, 'visible_bounds_height': 5, 'visible_bounds_offset': [0, 1.5, 0]}
    emit(RP / 'models/entity/rocket.geo.json', {'format_version': '1.12.0',
         'minecraft:geometry': [{'description': desc, 'bones': rocket}]})
    client('rocket', 'rocket', 'bakunawa_boss', {'hull': {'position': [0, 'math.sin(query.life_time*360)*0.3', 0]}})
    lang.append(actor('rocket', 'Moon Rocket', 1.1, 2.4, {'minecraft:rideable': {
        'seat_count': 1, 'family_types': ['player'], 'pull_in_entities': False,
        'seats': [{'position': [0, 1.3, 0.7]}]}}))
    for key, pet in build.roster().items():
        resident = 'resident_' + key
        lang.append(actor(resident, pet['name'], pet['width'], pet['height'],
            {'minecraft:behavior.look_at_player': {'priority': 1, 'look_distance': 9}}))
        desc = read(RP / f'entity/{key}.entity.json')
        info = desc['minecraft:client_entity']['description']
        info['identifier'] = NS + resident
        info.pop('spawn_egg')
        emit(RP / f'entity/{resident}.entity.json', desc)
    file = BP / 'entities/bakunawa.json'
    pet = read(file)
    body = pet['minecraft:entity']
    body['component_groups'][NS + 'young'] = {'minecraft:is_baby': {}, 'minecraft:scale': {'value': .46}}
    for verb, action in [('hatch', 'add'), ('grow', 'remove')]:
        body['events'][NS + verb] = {action: {'component_groups': [NS + 'young']}}
    emit(file, pet)
    emit(RP / 'animations/adventure.animation.json', {'format_version': '1.8.0', 'animations': motions})
    emit(RP / 'render_controllers/adventure.render_controllers.json',
         {'format_version': '1.8.0', 'render_controllers': controllers})


def main():
    if DEST.exists():
        shutil.rmtree(DEST)
    packs()
    lang = (RP / 'texts/en_US.lang').read_text().splitlines()
    shared_data()
    blocks(lang)
    items(lang)
    actors(lang)
    wearables()
    emit(RP / 'texts/en_US.lang', '\n'.join(lang) + '\n')
    sounds = RP / 'sounds/sound_definitions.json'
    data = read(sounds)
    for file in sorted((ASSETS / 'sounds').glob('*.ogg')):
        copy(file, RP / 'sounds/forgotten/island' / file.name)
        data['sound_definitions'].setdefault('forgottenisland.' + file.stem,
            {'category': 'ambient', 'sounds': ['sounds/forgotten/island/' + file.stem]})
    emit(sounds, data)
    subprocess.run([HERE / 'node_modules/.bin/tsc', '-p', HERE / 'adventure'], check=True)
    main = BP / 'scripts/main.js'
    emit(main, 'import "./adventure.js";\n' + main.read_text())
    build.package(DEST, BP, RP, '.'.join(map(str, VERSION)) + '-adventure')


if __name__ == '__main__':
    main()
