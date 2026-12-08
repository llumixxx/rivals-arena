# LPC(Liberated Pixel Cup) 캐릭터 조각을 골라 js/lpc_data.js 하나로 묶는다 (그림은 data URI → file://에서도 색 바꾸기 가능)
# 쓰는 법: python3 tools/build_lpc.py <universal-lpc 저장소 경로>
import json, os, sys, base64, io, glob
from PIL import Image
R = sys.argv[1]; SD = R + '/sheet_definitions/'; SS = R + '/spritesheets/'
ANIMS = {'walk': 9, 'slash': 6, 'thrust': 8, 'shoot': 13, 'spellcast': 7, 'hurt': 6}
CUSTOM = {'slash_128': 'slash', 'slash_oversize': 'slash', 'thrust_oversize': 'thrust', 'walk_128': 'walk', 'thrust_128': 'thrust'}
PREF = ['steel', 'medium', 'iron', 'base', 'light']
def pick(d):
    fs = sorted(glob.glob(d + '/*.png'))
    if not fs: return None
    for p in PREF:
        for f in fs:
            if os.path.basename(f)[:-4] == p: return f
    return fs[0]
def uri(img):
    b = io.BytesIO(); img.save(b, 'PNG', optimize=True); return 'data:image/png;base64,' + base64.b64encode(b.getvalue()).decode()
OUT = {}
def add(key, defpath, body, variant=None, mat=None, only=None, head=None):
    d = json.load(open(SD + defpath)); res = {'mat': mat if mat is not None else (d.get('recolors', {}).get('material') if isinstance(d.get('recolors', {}).get('material'), str) else None), 'layers': []}
    for lk in sorted(k for k in d if k.startswith('layer_')):
        L = d[lk]; path = L.get(body) or L.get('male')
        if not path: continue
        if head: path = path.replace('${head}', head)
        z = L.get('zPos', 50); ca = L.get('custom_animation'); imgs = {}
        for an, n in ANIMS.items():
            if only and an not in only: continue
            f = None
            if ca:
                if CUSTOM.get(ca) != an: continue
                base = SS + path
                f = (base + variant + '.png') if variant and os.path.exists(base + variant + '.png') else pick(base)
            else:
                base = SS + path
                for cand in [base + an + '.png', (base + an + '/' + variant + '.png') if variant else None]:
                    if cand and os.path.exists(cand): f = cand; break
                if not f and os.path.isdir(base + an): f = pick(base + an)
            if not f: continue
            im = Image.open(f).convert('RGBA'); fs = im.width // n
            if fs < 32: continue
            rows = 1 if an == 'hurt' else 4
            im = im.crop((0, 0, fs * n, min(im.height, fs * rows)))
            if im.getbbox() is None: continue
            imgs[an] = [uri(im), fs]
        if imgs: res['layers'].append({'z': z, 'img': imgs})
    if res['layers']: OUT[key] = res
    else: print('EMPTY', key, defpath, body)
G = {'m': 'male', 'f': 'female'}
for g, b in G.items():
    add('body_' + g, 'body/body.json', b)
    add('head_' + g, 'head/heads/human/heads_human_' + b + '.json', b)
    add('shirt_' + g, 'torso/shirts/longsleeve/torso_clothes_longsleeve.json', b)
    add('pants_' + g, 'legs/pants/legs_pants.json', b)
    add('shoes_' + g, 'feet/shoes/feet_shoes_basic.json', b)
    add('boots_' + g, 'feet/boots/feet_boots_basic.json', b)
    add('plateboots_' + g, 'feet/feet_armour.json', b)
    add('platelegs_' + g, 'legs/legs_armour.json', b)
    add('leather_' + g, 'torso/armour/torso_armour_leather.json', b)
    add('chain_' + g, 'torso/torso_chainmail.json', b)
    add('plate_' + g, 'torso/armour/torso_armour_plate.json', b)
    add('legion_' + g, 'torso/armour/torso_armour_legion.json', b)
    add('gloves_' + g, 'arms/arms_gloves.json' if os.path.exists(SD + 'arms/arms_gloves.json') else [p[len(SD):] for p in glob.glob(SD + 'arms/**/*glove*.json', recursive=True)][0], b)
    add('cape_' + g, 'torso/cape/cape_solid.json', b)
FACES = ['neutral', 'happy', 'happy2', 'blush', 'closing', 'angry', 'shock', 'eyeroll', 'sad', 'closed', 'look_r', 'angry2', 'sad2', 'shame', 'look_l']
for g, b in G.items():
    for fc in FACES:
        if os.path.exists(SD + 'head/faces/face_%s.json' % fc): add('face_%s_%s' % (fc, g), 'head/faces/face_%s.json' % fc, b, head=b, only=['walk', 'hurt', 'slash', 'thrust', 'shoot', 'spellcast'])
    add('platearms_' + g, 'arms/arms_armour.json', b)
    add('pauldron_' + g, 'arms/shoulders/shoulders_pauldrons.json', b, mat='metal')
    add('legionsh_' + g, 'arms/shoulders/shoulders_legion.json', b, mat='metal')
add('skirt_f', 'legs/skirts/legs_skirts_plain.json', 'female')
HAIR = {'m': ['hair/spiky/hair_spiked.json', 'hair/short/hair_messy1.json', 'hair/short/hair_parted.json', 'hair/short/hair_bedhead.json', 'hair/short/hair_cowlick_tall.json', 'hair/short/hair_mop.json'],
        'f': ['hair/long/hair_long_straight.json', 'hair/pigtails/hair_pigtails.json', 'hair/bob/hair_bob.json', 'hair/xlong/hair_princess.json', 'hair/pigtails/hair_bunches.json', 'hair/long/hair_bangslong.json']}
for g, L in HAIR.items():
    for i, p in enumerate(L): add('hair_%s%d' % (g, i), p, G[g])
HELMS = ['mail', 'nasal', 'kettle', 'norman', 'bascinet', 'barbuta', 'armet', 'greathelm', 'horned', 'spangenhelm_viking', 'maximus', 'legion']
for h in HELMS:
    p = 'headwear/helmets/helmets/hat_helmet_%s.json' % h
    if os.path.exists(SD + p): add('helm_' + h, p, 'male')
for a in ['plumage', 'horns_upward', 'crest']:
    add('hacc_' + a, 'headwear/helmets/accessories/hat_accessory_%s.json' % a, 'male')
add('wizard', 'headwear/hats/magic/hat_magic_wizard.json', 'male')
for s, v in [('shield_round', None), ('shield_kite', 'kite_gray'), ('shield_spartan', None)]:
    add(s, 'weapons/shields/%s.json' % s, 'male', variant=v, mat='metal')
for s in glob.glob(SD + 'weapons/shields/heater/shield_heater_revised_trim.json'): add('shield_heater', s[len(SD):], 'male', mat='metal')
W = {'dagger': 'sword/weapon_sword_dagger', 'arming': 'sword/weapon_sword_arming', 'longsword': 'sword/weapon_sword_longsword', 'glowsword': 'sword/weapon_sword_glowsword', 'katana': 'sword/weapon_sword_katana', 'saber': 'sword/weapon_sword_saber', 'scimitar': 'sword/weapon_sword_scimitar', 'rapier': 'sword/weapon_sword_rapier',
     'mace': 'blunt/weapon_blunt_mace', 'club': 'blunt/weapon_blunt_club', 'flail': 'blunt/weapon_blunt_flail', 'waraxe': 'blunt/weapon_blunt_waraxe',
     'spear': 'polearm/weapon_polearm_spear', 'longspear': 'polearm/weapon_polearm_longspear', 'halberd': 'polearm/weapon_polearm_halberd', 'trident': 'polearm/weapon_polearm_trident', 'scythe': 'polearm/weapon_polearm_scythe', 'dragonspear': 'polearm/weapon_polearm_dragonspear',
     'bow': 'ranged/bow/weapon_ranged_bow_normal', 'greatbow': 'ranged/bow/weapon_ranged_bow_great', 'recurve': 'ranged/bow/weapon_ranged_bow_recurve', 'crossbow': 'ranged/weapon_ranged_crossbow', 'slingshot': 'ranged/weapon_ranged_slingshot', 'boomerang': 'ranged/weapon_ranged_boomerang',
     'wand': 'magic/weapon_magic_wand', 'simple': 'magic/weapon_magic_simple', 'gnarled': 'magic/weapon_magic_gnarled', 'crystal': 'magic/weapon_magic_crystal', 'diamond': 'magic/weapon_magic_diamond', 'loop': 'magic/weapon_magic_loop', 'sstaff': 'magic/weapon_magic_s'}
for k, p in W.items(): add('w_' + k, 'weapons/' + p + '.json', 'male', variant='steel', mat='metal')
for k in ['skeleton', 'zombie']:
    p = [x[len(SD):] for x in glob.glob(SD + 'body/special/body_%s.json' % k)]
    if p: add('mbody_' + k, p[0], 'male')
for k in ['orc_male', 'goblin', 'troll', 'wolf_male', 'minotaur', 'skeleton', 'zombie']:
    p = [x[len(SD):] for x in glob.glob(SD + 'head/heads/*/heads_%s.json' % k)]
    if p: add('mhead_' + k, p[0], 'male')
pals = {}
for m in ['hair', 'cloth', 'body', 'eye', 'metal']:
    pals[m] = json.load(open(R + '/palette_definitions/%s/%s_ulpc.json' % (m, m)))
    pals[m]['_base'] = json.load(open(R + '/palette_definitions/%s/meta_%s.json' % (m, m)))['base']
js = 'window.LPC = ' + json.dumps({'fc': ANIMS, 'pal': pals, 'L': OUT}, separators=(',', ':')) + ';\n'
open(sys.argv[2], 'w').write(js); print('layers', len(OUT), 'size', len(js) // 1024, 'KB')
