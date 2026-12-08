# 무료(CC0) 스킬 이펙트 그림을 한 줄 띠(프레임 가로로)로 묶어 js/fx_data.js 에 data URI로 넣는다.
# 출처: OpenGameArt — Mikodrak "2D Spell Effects"(CC0), StarsteelGaming "Spell Effects"(CC0), DevWizard "Pixel Art Spells"(CC0)
import glob, re, io, base64, json, sys
from PIL import Image
SRC = sys.argv[1] if len(sys.argv) > 1 else '/tmp/fx'
def frames_dir(d, pat):
    fs = glob.glob(f'{SRC}/{d}/*.png')
    fs.sort(key=lambda f: int(re.findall(r'(\d+)\.png$', f)[0]))
    return [Image.open(f).convert('RGBA') for f in fs]
def frames_strip(path, fw):
    im = Image.open(path).convert('RGBA'); return [im.crop((i * fw, 0, (i + 1) * fw, im.height)) for i in range(im.width // fw)]
def star(name):
    fs = [f for f in glob.glob(f'{SRC}/x_spelleffects/{name}*.png')]
    fs.sort(key=lambda f: int((re.findall(name + r'(\d*)\.png$', f)[0] or '1')))
    return [Image.open(f).convert('RGBA') for f in fs]
PW = f'{SRC}/x_pixelart_spells_1/Pixelart Spells/PNG Files/'
FX = {
    'burst':   (frames_dir('x_FX/fx4_sign_of_fire', ''), 2, 96),
    'fireball': (frames_dir('x_FX/fx3_fireBall', ''), 2, 110),
    'slash':   (frames_dir('x_FX/fx2_swordFire', ''), 3, 120),
    'scissor': (frames_dir('x_FX/fx5_fire_scissors', ''), 1, 90),
    'eater':   (frames_dir('x_FX/fx6_eaterFire', ''), 2, 110),
    'energy':  (frames_dir('x_FX/fx7_energyBall', ''), 2, 64),
    'thunder': (frames_dir('x_FX/fx8_lighteningBall', ''), 2, 64),
    'pillar':  (frames_dir('x_FX/fx1_blue_topEffect', ''), 2, 110),
    'smoke':   (frames_dir('x_FX/fx10_blackExplosion', ''), 2, 64),
    'rain':    (frames_dir('x_FX/fx9_rainOnGround', ''), 3, 64),
    'ice':     (star('Icespear'), 1, 64),
    'orb':     (star('Thundersphere'), 1, 64),
    'flame':   (star('Fireball'), 1, 64),
    'shield':  (frames_strip(PW + 'Pixelart Shield.png', 48), 1, 72),
    'splash':  (frames_strip(PW + 'Splash.png', 32), 1, 56),
    'wind':    (frames_strip(PW + 'Wind Bolt.png', 16), 1, 40),
    'spark':   (frames_strip(PW + 'Magic Sparks.png', 16), 1, 36),
    'dark':    (frames_strip(PW + 'Darkness Orb.png', 16), 1, 36),
    'light':   (frames_strip(PW + 'Light Bolt.png', 16), 1, 36),
}
out = {}
for name, (frs, step, maxdim) in FX.items():
    frs = frs[::step]
    w, h = frs[0].size; s = min(1, maxdim / max(w, h)) if max(w, h) > maxdim else maxdim / max(w, h) if max(w, h) < 24 else 1
    nw, nh = max(1, round(w * s)), max(1, round(h * s))
    rs = Image.NEAREST if s >= 1 else Image.LANCZOS
    sheet = Image.new('RGBA', (nw * len(frs), nh))
    for i, f in enumerate(frs): sheet.paste(f.resize((nw, nh), rs), (i * nw, 0))
    b = io.BytesIO(); sheet.save(b, 'PNG', optimize=True)
    out[name] = {'src': 'data:image/png;base64,' + base64.b64encode(b.getvalue()).decode(), 'w': nw, 'h': nh, 'n': len(frs)}
    print(name, nw, nh, len(frs), len(b.getvalue()) // 1024, 'KB')
open('js/fx_data.js', 'w').write('/* 스킬 이펙트 (CC0, tools/build_fx.py 로 만듦) */\nwindow.FXDATA=' + json.dumps(out, separators=(',', ':')) + ';\n')
