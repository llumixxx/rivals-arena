# Source of Tales(LPC 기반, CC-BY-SA 3.0 / GPL 3.0) 땅·물체·몬스터·아이템 아이콘을 js/tiles_data.js로 묶는다
# 쓰는 법: python3 tools/build_tiles.py <sourceoftales 경로> js/tiles_data.js
import sys, os, io, base64, json, glob, colorsys
from PIL import Image
R = sys.argv[1]
def uri(im): b = io.BytesIO(); im.save(b, 'PNG', optimize=True); return 'data:image/png;base64,' + base64.b64encode(b.getvalue()).decode()
def tint(im, fn):
    im = im.convert('RGBA'); px = im.load()
    for y in range(im.height):
        for x in range(im.width):
            r, g, b, a = px[x, y]
            if a: px[x, y] = tuple(int(max(0, min(255, v))) for v in fn(r, g, b)) + (a,)
    return im
def hsv(dh=0, ds=1, dv=1, add=0):
    def f(r, g, b):
        h, s, v = colorsys.rgb_to_hsv(r / 255, g / 255, b / 255); h = (h + dh) % 1; s = min(1, s * ds); v = min(1, v * dv + add)
        return [c * 255 for c in colorsys.hsv_to_rgb(h, s, v)]
    return f
T = lambda n: Image.open(R + '/tiles/' + n).convert('RGBA')
TER = {k: T(k + '.png') for k in ['grass', 'grassalt', 'dirt', 'dirt2', 'sand', 'water', 'lava', 'lavarock', 'holemid', 'brackish', 'watergrass', 'tallgrass']}
TER['snow'] = tint(T('sand.png'), hsv(.55, .15, 1.0, .28))
TER['ice'] = tint(T('water.png'), hsv(0, .45, 1.15, .2))
TER['pink'] = tint(T('grass.png'), hsv(.6, .55, 1.15, .08))
TER['pale'] = tint(T('grass.png'), hsv(-.02, .55, 1.12, .12))
TER['cave'] = tint(T('holemid.png'), hsv(.1, 1.3, 1.25, .03))
TER['voidlava'] = tint(T('lava.png'), hsv(.75, 1, .9))
TER['metal'] = tint(T('dirt2.png'), hsv(.5, .1, 1.05))
TER['stone'] = tint(T('dirt.png'), hsv(.55, .12, .9))
TER['cloud'] = tint(T('water.png'), hsv(0, .15, 1.3, .3))
OBJ = {k: T(k + '.png') for k in ['outside', 'cherry_blossom_trees', 'gravestones', 'whitheredtree1', 'reed', 'flowers', 'castle_lightsources', 'mushrooms', 'tree_stump', 'treetop', 'trunk', 'town_buildings', 'housey', 'building11', 'tent', 'lpc-well', 'crossed_swords', 'campfire', 'barrel', 'fence', 'wood_and_bronze_house', 'signs', 'chests']}
OBJ['windmill'] = T('windmill.png').crop((0, 0, 896, 320))
OBJ['outside_snow'] = tint(T('outside.png'), hsv(.5, .3, 1.05, .18))
OBJ['outside_dark'] = tint(T('outside.png'), hsv(.7, .8, .8))
MON = {}
for f in ['slime', 'bat', 'bee', 'beetle', 'snake', 'eyeball', 'small_worm']:
    MON[f] = Image.open(R + '/sprites/monsters/' + f + '.png').convert('RGBA')
# 아이템 아이콘 아틀라스
fs = sorted(glob.glob(R + '/items/*.png')); COLS = 32; rows = (len(fs) + COLS - 1) // COLS
at = Image.new('RGBA', (COLS * 32, rows * 32), (0, 0, 0, 0)); names = []
for i, f in enumerate(fs):
    im = Image.open(f).convert('RGBA')
    if im.size != (32, 32): im = im.resize((32, 32))
    at.paste(im, ((i % COLS) * 32, (i // COLS) * 32)); names.append(os.path.basename(f)[:-4])
out = {'ter': {k: uri(v) for k, v in TER.items()}, 'obj': {k: uri(v) for k, v in OBJ.items()}, 'mon': {k: [uri(v), v.width, v.height] for k, v in MON.items()}, 'icons': uri(at), 'iconNames': names, 'iconCols': COLS}
js = 'window.TILES = ' + json.dumps(out, separators=(',', ':')) + ';\n'
open(sys.argv[2], 'w').write(js); print('size', len(js) // 1024, 'KB', 'icons', len(names))
