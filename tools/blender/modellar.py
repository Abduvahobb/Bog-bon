"""Bog'bon maketi modellari: hammasi shu skriptda Blender bilan noldan yasaladi (o'z ishimiz, CC0).
Ishlatish:  python -m venv bl && bl/bin/pip install bpy && bl/bin/python tools/blender/modellar.py src/models [--render out.png]
O'lcham: 1 birlik = 1 metr, Z tepaga, old tomon -Y (three.js da +Z). Rang vertex color'da, soya (AO) ham shu yerda pishiriladi.
Material nomlari: v (oddiy), barg, meva, gul, shisha, gilam. Fasl va hosilga qarab scene.js ularni boshqaradi."""
import bpy, sys, os, math, random
from mathutils import Vector, Matrix, noise
from mathutils.bvhtree import BVHTree
OUT = os.path.abspath(sys.argv[1]); RENDER = sys.argv[sys.argv.index('--render') + 1] if '--render' in sys.argv else None
os.makedirs(OUT, exist_ok=True)
bpy.ops.wm.read_factory_settings(use_empty=True)
pi, tau = math.pi, math.tau
V = Vector
def lin(h):
    h = h.lstrip('#'); return tuple((c / 12.92 if c <= .04045 else ((c + .055) / 1.055) ** 2.4) for c in (int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)))
def mix(a, b, t): return tuple(x + (y - x) * t for x, y in zip(a, b))
def mul(a, k): return tuple(min(1, x * k) for x in a)
MATS = {}
def material(n):
    if n in MATS: return MATS[n]
    m = bpy.data.materials.new(n); m.use_nodes = True; nt = m.node_tree
    b = next(x for x in nt.nodes if x.type == 'BSDF_PRINCIPLED'); b.inputs['Roughness'].default_value = {'shisha': .15, 'meva': .4}.get(n, .85)
    if n == 'shisha': b.inputs['Base Color'].default_value = (.3, .5, .65, 1)
    else:
        a = nt.nodes.new('ShaderNodeVertexColor'); a.layer_name = 'Color'; nt.links.new(a.outputs['Color'], b.inputs['Base Color'])
    m.use_backface_culling = n not in ('barg', 'gul'); MATS[n] = m; return m

class Model:
    def __init__(s, name, seed=1): s.name = name; s.r = random.Random(seed); s.p = {}
    def g(s, mat): return s.p.setdefault(mat, dict(v=[], f=[], c=[], sm=[], n=[], uv=[], ao=[]))
    def add(s, vs, fs, col, mat='v', smooth=False, normals=None, uv=None, ao=1.0):
        g = s.g(mat); o = len(g['v']); g['v'] += [V(v) for v in vs]; g['f'] += [tuple(i + o for i in f) for f in fs]
        g['c'] += list(col) if isinstance(col, list) else [col] * len(vs); g['sm'] += [smooth] * len(fs)
        g['n'] += normals or [None] * len(vs); g['uv'] += uv or [(0, 0)] * len(vs); g['ao'] += [ao] * len(vs)
    # ---- shakllar ----
    def box(s, c, size, col, bev=.02, rot=None, mat='v', cuts=0, jit=0, var=.06):
        """Faskali quti. cuts: katta devorda AO yumshoq chiqishi uchun to'r"""
        x, y, z = (d / 2 for d in size); b = min(bev, x * .45, y * .45, z * .45); M = (rot or Matrix()).to_4x4(); C = V(c); vs = []; fs = []; idx = {}
        def P(p):
            k = tuple(round(q, 5) for q in p)
            if k not in idx: idx[k] = len(vs); vs.append(V(p))
            return idx[k]
        H = (x, y, z); n = cuts + 1
        for ax in range(3):
            u, w = (ax + 1) % 3, (ax + 2) % 3
            for sg in (-1, 1):
                def q(a, d):
                    p = [0, 0, 0]; p[ax] = sg * H[ax]; p[u] = (H[u] - b) * a; p[w] = (H[w] - b) * d; return P(p)
                for i in range(n):
                    for j in range(n):
                        a0, a1, d0, d1 = -1 + 2 * i / n, -1 + 2 * (i + 1) / n, -1 + 2 * j / n, -1 + 2 * (j + 1) / n
                        f = [q(a0, d0), q(a1, d0), q(a1, d1), q(a0, d1)]; fs.append(f if sg > 0 else f[::-1])
        for ax in range(3):  # qirralar
            u, w = (ax + 1) % 3, (ax + 2) % 3
            for su in (-1, 1):
                for sw in (-1, 1):
                    for i in range(n):
                        def e(t, side):
                            p = [0, 0, 0]; p[ax] = (H[ax] - b) * t; p[u] = su * (H[u] if side else H[u] - b); p[w] = sw * (H[w] - b if side else H[w]); return P(p)
                        t0, t1 = -1 + 2 * i / n, -1 + 2 * (i + 1) / n; f = [e(t0, 1), e(t1, 1), e(t1, 0), e(t0, 0)]; fs.append(f if su * sw > 0 else f[::-1])
        for sx in (-1, 1):
            for sy in (-1, 1):
                for sz in (-1, 1):
                    f = [P((sx * H[0], sy * (H[1] - b), sz * (H[2] - b))), P((sx * (H[0] - b), sy * H[1], sz * (H[2] - b))), P((sx * (H[0] - b), sy * (H[1] - b), sz * H[2]))]
                    fs.append(f if sx * sy * sz > 0 else f[::-1])
        if jit: vs = [v + V((s.r.uniform(-jit, jit), s.r.uniform(-jit, jit), s.r.uniform(-jit, jit))) for v in vs]
        k = 1 + s.r.uniform(-var, var); s.add([M @ v + C for v in vs], fs, mul(col, k), mat)
    def lathe(s, prof, col, c=(0, 0, 0), n=12, rot=None, mat='v', smooth=True, sc=(1, 1), rib=0, ribn=8, cf=None):
        """prof: [(radius, z), ...] pastdan tepaga"""
        M = (rot or Matrix()).to_4x4(); C = V(c); vs = []; fs = []; cs = []
        for j, (rd, z) in enumerate(prof):
            for i in range(n):
                a = tau * i / n; q = rd * (1 - rib * (.5 + .5 * math.cos(a * ribn))) if rib else rd
                vs.append(M @ V((q * math.cos(a) * sc[0], q * math.sin(a) * sc[1], z)) + C); cs.append(cf(i, j, a) if cf else (col[j] if isinstance(col, list) else col))
        for j in range(len(prof) - 1):
            for i in range(n): k = (i + 1) % n; fs.append((j * n + i, j * n + k, (j + 1) * n + k, (j + 1) * n + i))
        if prof[0][0] > 1e-4: fs.append(tuple(range(n))[::-1])
        if prof[-1][0] > 1e-4: fs.append(tuple(range((len(prof) - 1) * n, len(prof) * n)))
        s.add(vs, fs, cs, mat, smooth)
    def ball(s, c, rad, col, mat='v', n=8, m=5, sq=1.0, rot=None, **k):
        s.lathe([(max(1e-5, rad * math.sin(pi * j / m)), -rad * sq * math.cos(pi * j / m)) for j in range(m + 1)], col, c, n, rot, mat, **k)
    def tube(s, pts, rad, col, n=6, mat='v', smooth=True):
        pts = [V(p) for p in pts]; vs = []; fs = []; cs = []; up = V((.3, .9, .2)); L = len(pts)
        for j, p in enumerate(pts):
            d = (pts[min(j + 1, L - 1)] - pts[max(j - 1, 0)]).normalized(); a = d.cross(up)
            if a.length < 1e-3: a = d.cross(V((1, 0, 0)))
            a.normalize(); b = d.cross(a); rr = rad[j] if isinstance(rad, (list, tuple)) else rad
            for i in range(n): t = tau * i / n; vs.append(p + (a * math.cos(t) + b * math.sin(t)) * rr); cs.append(col[j] if isinstance(col, list) else col)
        for j in range(L - 1):
            for i in range(n): k = (i + 1) % n; fs.append((j * n + i, j * n + k, (j + 1) * n + k, (j + 1) * n + i))
        fs += [tuple(range(n))[::-1], tuple(range((L - 1) * n, L * n))]; s.add(vs, fs, cs, mat, smooth)
    def leaf(s, base, dr, length, width, col, droop=.4, mat='barg', fold=.25, tip=None, st=(0, .3, .68, 1), wd=(.12, 1, .75, 0)):
        """Egilgan barg: o'rtasi bukilgan, uchi osilgan"""
        d = V(dr).normalized(); side = d.cross(V((0, 0, 1)))
        side = V((1, 0, 0)) if side.length < 1e-3 else side.normalized(); up = side.cross(d).normalized(); vs = []; cs = []; fs = []; tip = tip or mul(col, 1.25); p = V(base); pr = 0
        for t, w in zip(st, wd):
            q = V(base) + d * length * t + V((0, 0, -droop * length * t * t)); h = width * w / 2
            c = mix(mul(col, .7), tip, t); vs += [q - side * h + up * h * fold * 2, q, q + side * h + up * h * fold * 2]; cs += [c, mul(c, .86), c]
        for j in range(len(st) - 1):
            a = j * 3; b = a + 3; fs += [(a, a + 1, b + 1, b), (a + 1, a + 2, b + 2, b + 1)]
        s.add(vs, fs, cs, mat, True)
    def canopy(s, blobs, count, size, mat='barg', core=True, tint=None, zmin=None):
        """Barra shox-shabba: ko'p mayda barg, normallari markazdan tashqariga (yumshoq yorug'lik)"""
        r = s.r; zs = [c.z for c, _ in blobs]; z0, z1 = min(zs) - max(b for _, b in blobs), max(zs) + max(b for _, b in blobs); cen = sum((c for c, _ in blobs), V()) / len(blobs)
        W = [b * b for _, b in blobs]
        if core:
            for c, b in blobs: s.ball(c, b * .8, (.34, .34, .34), mat, 7, 4, .9)
        for _ in range(count):
            c, b = r.choices(blobs, W)[0]
            d = V((r.gauss(0, 1), r.gauss(0, 1), r.gauss(0, 1) + .25)).normalized(); p = c + V((d.x, d.y, d.z * .9)) * b * r.uniform(.82, 1.12)
            if any((p - c2).length < b2 * .72 for c2, b2 in blobs): continue
            nr = (d * .75 + (p - cen).normalized() * .5 + V((r.uniform(-.35, .35), r.uniform(-.35, .35), r.uniform(-.2, .5)))).normalized()
            t = nr.cross(V((r.uniform(-1, 1), r.uniform(-1, 1), r.uniform(-1, 1)))).normalized(); u = nr.cross(t); L = size * r.uniform(.75, 1.25); w = L * .3
            vs = [p - t * L * .5, p + u * w - nr * L * .08, p + t * L * .55 - nr * L * .16, p - u * w - nr * L * .08]
            lum = (.5 + .5 * (p.z - z0) / (z1 - z0)) * r.uniform(.82, 1.12); hue = r.uniform(-.06, .06); col = (min(1, lum * (1 + hue)), min(1, lum), min(1, lum * (1 - hue * 1.5)))
            f = (0, 3, 2, 1) if (vs[3] - vs[0]).cross(vs[2] - vs[0]).dot(nr) > 0 else (0, 1, 2, 3)
            sn = (d * .8 + (p - cen).normalized() * .5).normalized(); s.add(vs, [f], col, mat, True, [sn] * 4)
    # ---- eksport ----
    def build(s, ao=True, ground=True, aor=1.2, strength=.62):
        tris = []; tv = []
        for m, g in s.p.items():
            if m in ('yozgi', 'dast') or m in ('barg', 'gul') and len(g['f']) > 400: continue  # mavsumiy buyum soyasi qotib qolmasin
            o = len(tv); tv += g['v']; tris += [tuple(i + o for i in f) for f in g['f']]
        if ground: o = len(tv); tv += [V((-9, -9, -.001)), V((9, -9, -.001)), V((9, 9, -.001)), V((-9, 9, -.001))]; tris.append((o, o + 1, o + 2, o + 3))
        bvh = BVHTree.FromPolygons(tv, tris) if ao else None; rr = random.Random(5); dirs = []
        while len(dirs) < 40:
            d = V((rr.gauss(0, 1), rr.gauss(0, 1), rr.gauss(0, 1))).normalized(); dirs.append(d)
        root = bpy.data.objects.new(s.name, None); bpy.context.scene.collection.objects.link(root); s.obs = [root]; s.tris = 0
        for m, g in s.p.items():
            me = bpy.data.meshes.new(s.name + '_' + m); me.from_pydata(g['v'], [], g['f']); me.update()
            for p, sm in zip(me.polygons, g['sm']): p.use_smooth = sm
            vn = [V(v.normal) for v in me.vertices]; at = me.color_attributes.new('Color', 'FLOAT_COLOR', 'POINT')
            for i, c in enumerate(g['c']):
                k = 1.0
                if ao and g['ao'][i] and not (m in ('barg', 'gul') and len(g['f']) > 400):
                    n = vn[i]; hit = tot = 0
                    for d in dirs:
                        d = d if d.dot(n) > 0 else -d; w = d.dot(n); tot += w; h = bvh.ray_cast(g['v'][i] + n * .012 + d * .004, d, aor)
                        if h[0] is not None: hit += w * (1 - (h[3] / aor) ** .5 * .8)
                    k = 1 - strength * hit / max(tot, 1e-6)
                at.data[i].color = (*mul(c, k), 1)
            me.color_attributes.active_color = at; me.color_attributes.render_color_index = 0
            if m == 'gilam':
                uv = me.uv_layers.new(name='UVMap')
                for l in me.loops: uv.data[l.index].uv = g['uv'][l.vertex_index]
            if any(n is not None for n in g['n']): me.normals_split_custom_set_from_vertices([n if n is not None else vn[i] for i, n in enumerate(g['n'])])
            me.materials.append(material(m)); o = bpy.data.objects.new(s.name + '_' + m, me); bpy.context.scene.collection.objects.link(o); o.parent = root; s.obs.append(o); s.tris += sum(len(p.vertices) - 2 for p in me.polygons)
        return s
    def export(s):
        bpy.ops.object.select_all(action='DESELECT')
        for o in s.obs: o.select_set(True)
        f = f'{OUT}/{s.name}.glb'
        bpy.ops.export_scene.gltf(filepath=f, export_format='GLB', use_selection=True, export_yup=True, export_apply=True, export_vertex_color='ACTIVE', export_active_vertex_color_when_no_material=True, export_animations=False, export_texcoords='gilam' in s.p, export_extras=False)
        print(f'{s.name:12s} {s.tris:6d} uchburchak {os.path.getsize(f) / 1024:6.0f} KB')

RX = lambda a: Matrix.Rotation(a, 4, 'X'); RY = lambda a: Matrix.Rotation(a, 4, 'Y'); RZ = lambda a: Matrix.Rotation(a, 4, 'Z')
CLAY, CLAY2, STONE, WOOD, WOODD, WOODL, BLUE, BLUED = map(lin, ('#dcbb8c', '#c9a574', '#b3a591', '#8a5a34', '#5f3b22', '#b5834f', '#2f7fb8', '#1f5f94'))
RED, NAVY, CREAM, GOLD, TERRA = map(lin, ('#b3262f', '#26407a', '#f3e6c8', '#e0a63a', '#b9633a'))
ALL = []
def reg(m, **k): m.build(**k); ALL.append(m); return m
def column(m, x, y, z0, h, t=1.0, col=WOOD):
    m.box((x, y, z0 + .07), (.24 * t, .24 * t, .14), mul(col, .85), .02)
    P = [(.06, .14), (.1, .18), (.115, .27), (.085, .37), (.05, .43), (.062, .48), (.078, .56), (.072, h * .55), (.058, h - .3), (.075, h - .27), (.055, h - .23), (.09, h - .12)]
    m.lathe([(a * t, z0 + b) for a, b in P], col, (x, y, 0), 10); m.box((x, y, z0 + h - .07), (.52 * t, .14 * t, .12), mul(col, .92), .03)

# ================= UY =================
def uy():
    m = Model('U_Uy', 3); r = m.r; W, D0, A = 4.2, 2.9, 1.5; yb = 1.45  # devor y: -1.45..1.45, ayvon -1.45..-2.95
    m.box((0, -A / 2, .12), (W + .1, D0 + A, .24), mul(STONE, .8), .02)
    for side in range(4):  # tosh poydevor
        n = 13 if side % 2 == 0 else 14; w = (W + .2 if side % 2 == 0 else D0 + A + .1) / n
        for i in range(n):
            t = -(n - 1) / 2 * w + i * w; p = {0: (t, -yb - A - .06), 1: (W / 2 + .08, -A / 2 + t), 2: (t, yb + .06), 3: (-W / 2 - .08, -A / 2 + t)}[side]; sz = (w * r.uniform(.86, .97), .16) if side % 2 == 0 else (.16, w * r.uniform(.86, .97))
            m.box((p[0], p[1], .13 + r.uniform(-.01, .015)), (*sz, .27), mix(STONE, lin('#8f8272'), r.random() * .6), .035, jit=.008, var=.12)
    for i in range(14): m.box((-W / 2 + .15 + i * .3, -yb - A / 2, .27), (.285, A - .06, .05), WOODL, .008, var=.12)  # pol
    m.box((0, 0, 1.45), (W, D0, 2.4), CLAY, .09, cuts=7, jit=.006, var=0)
    m.box((0, 0, .42), (W + .05, D0 + .05, .34), mul(CLAY2, .8), .04, cuts=5, var=0)  # etak
    # tom: loy tom, chetida somonli lab
    RY0 = -A / 2; m.box((0, RY0, 2.78), (W + .5, D0 + A + .4, .16), WOODD, .02, cuts=3, var=0)
    m.box((0, RY0, 2.93), (W + .56, D0 + A + .46, .2), CLAY2, .07, cuts=6, jit=.008, var=0)
    for sx, sy, w, d in ((0, 1, W + .5, .2), (0, -1, W + .5, .2), (1, 0, .2, D0 + A + .4), (-1, 0, .2, D0 + A + .4)): m.box((sx * (W / 2 + .16), RY0 + sy * ((D0 + A) / 2 + .11), 3.06), (w, d, .12), CLAY, .045, cuts=3, jit=.008, var=.02)
    for i in range(13): m.lathe([(.055, 0), (.055, .42)], [WOOD, mul(WOODL, 1.1)], (-W / 2 + .1 + i * (W - .2) / 12, -yb - A - .02, 2.64), 8, RX(pi / 2), smooth=False)  # xari uchlari
    for i in range(10): m.lathe([(.05, 0), (.05, D0 + A)], WOOD, (-W / 2 + .3 + i * .4, yb, 2.64), 6, RX(pi / 2))
    m.box((0, -yb - A + .2, 2.51), (W + .1, .17, .17), WOOD, .02, cuts=3)
    for x in (-1.92, -.64, .64, 1.92): column(m, x, -yb - A + .2, .28, 2.16)
    # panjara
    for x0, x1 in ((-1.92, -.64), (.64, 1.92)):
        L = x1 - x0; y = -yb - A + .2; m.box(((x0 + x1) / 2, y, .82), (L - .1, .07, .06), WOOD, .012); m.box(((x0 + x1) / 2, y, .42), (L - .1, .05, .05), WOOD, .012)
        for i in range(8): m.lathe([(.016, .44), (.026, .52), (.014, .6), (.026, .7), (.016, .8)], WOODL, (x0 + (i + 1) * L / 9, y, 0), 6)
    # eshik
    dy = -yb; m.box((-.0, dy - .02, 1.3), (1.32, .14, 2.12), WOODD, .02)
    for sx in (-1, 1):
        m.box((sx * .29, dy - .09, 1.27), (.55, .06, 1.94), BLUE, .012)
        for z, h in ((.68, .56), (1.3, .52), (1.88, .5)): m.box((sx * .29, dy - .125, z), (.4, .03, h), BLUED, .02); m.box((sx * .29, dy - .145, z), (.22, .02, h * .55), lin('#5aa6d6'), .02, rot=None)
        m.lathe([(.035, -.01), (.035, .02), (.02, .035)], GOLD, (sx * .07, dy - .12, 1.25), 8, RX(pi / 2))
    m.box((0, dy - .16, .33), (1.2, .3, .08), STONE, .02)
    # derazalar
    def win(x, y, rot, shut=True):
        R = RZ(rot); T = lambda p: tuple(V((x, y, 0)) + R @ V(p))
        m.box(T((0, -.02, 1.62)), (.92, .12, 1.0), WOODD, .015, R); m.box(T((0, -.075, 1.62)), (.76, .04, .84), CREAM, .005, R, 'shisha', var=0)
        for a, b in (((.05, .05, .84), 0), ((.76, .05, .045), 0), ((.76, .05, .04), .24)): m.box(T((0, -.095, 1.62 + b)), a, CREAM, .008, R)
        m.box(T((0, -.12, 1.1)), (1.05, .22, .06), WOODL, .012, R)
        if shut:
            for sx in (-1, 1):
                q = R @ RZ(sx * .5); m.box(T((sx * .66, -.12, 1.62)), (.4, .04, .9), BLUE, .01, q)
                for z in (1.42, 1.82): m.box(T((sx * .665, -.145, z)), (.27, .03, .3), BLUED, .012, q)
    win(-1.35, dy, 0); win(1.35, dy, 0); win(W / 2, 0, pi / 2); win(-W / 2, 0, -pi / 2); win(.4, yb, pi, False)
    for x in (-1.5, -1.2, 1.35):  # tuvakdagi gul
        m.lathe([(.05, 0), (.075, .11), (.082, .13)], TERRA, (x, dy - .16, 1.13), 8)
        for i in range(7): a = i * 2.4; m.leaf((x, dy - .16, 1.24), (math.cos(a), math.sin(a), 1.1), .13, .06, lin('#4d8f3a'), mat='v', droop=.2)
        for i in range(4): a = i * 1.7; m.ball((x + .05 * math.cos(a), dy - .16 + .05 * math.sin(a), 1.35), .03, lin('#e2475a'), n=5, m=3)
    # xum, qalampir shodasi, narvon, mo'ri
    m.lathe([(.12, .28), (.24, .45), (.27, .62), (.2, .82), (.12, .9), (.15, .97), (.12, .96)], [mul(TERRA, .8), TERRA, TERRA, mul(TERRA, 1.1), TERRA, mul(TERRA, 1.2), mul(TERRA, .3)], (-1.85, dy - .4, 0), 14)
    m.lathe([(.08, .28), (.16, .4), (.17, .5), (.1, .64), (.12, .7), (.09, .69)], lin('#3f8fae'), (-1.45, dy - .33, 0), 12)
    for k in range(18): a = k * 2.4; m.lathe([(.001, -.13), (.018, -.07), (.022, 0), (.006, .02)], lin('#c8261f'), (.64 + .05 * math.cos(a), -yb - A + .05 + .03 * math.sin(a), 2.25 - k * .045), 5, RX(.5 * math.sin(a)) @ RY(.5 * math.cos(a)), mat='v')
    lx = W / 2 + .5
    for y in (-.2, .25): m.tube([(lx + .35, y + .6, 0), (W / 2 + .3, y + .6, 3.45)], .035, WOODL, 6)
    for i in range(9): t = (i + .7) / 9.6; m.tube([(lx + .35 - t * .55, .36, t * 3.45), (lx + .35 - t * .55, .89, t * 3.45)], .024, WOOD, 5)
    m.box((-1.3, .75, 3.35), (.42, .42, .7), CLAY, .05, jit=.008); m.box((-1.3, .75, 3.72), (.52, .52, .08), CLAY2, .03); m.box((-1.3, .75, 3.765), (.26, .26, .02), lin('#2b2019'), .004)
    # tomda quritilayotgan o'rik (turshak): patnislar
    for x, y, c, R0 in ((.75, .35, '#f0912b', .52), (.35, -.85, '#c43a24', .42), (1.45, -.75, '#f5b942', .36)):
        m.lathe([(R0, 3.035), (R0 + .05, 3.06), (R0 + .04, 3.09), (R0 - .02, 3.055), (.001, 3.05)], lin('#c9a468'), (x, y, 0), 16, mat='yozgi')
        for i in range(int(95 * R0)): q = R0 * .88 * math.sqrt((i + .5) / (95 * R0)); a = i * 2.39996; m.ball((x + q * math.cos(a), y + q * math.sin(a), 3.075), .036, mix(lin(c), lin('#7a2f10'), r.random() * .35), n=5, m=3, sq=.55, mat='yozgi')
    return reg(m)

# ================= SO'RI =================
def sori():
    m = Model('U_Sori', 4); r = m.r; W, D, H = 2.6, 2.2, .52
    for x in (-1, 1):
        for y in (-1, 1): m.lathe([(.06, 0), (.085, .06), (.05, .14), (.08, .26), (.085, .4), (.06, H)], WOOD, (x * (W / 2 - .1), y * (D / 2 - .1), 0), 10)
    m.box((0, 0, H - .02), (W, D, .13), WOOD, .02, cuts=3)
    for y in (-1, 1): m.box((0, y * D / 2, H - .02), (W + .06, .05, .17), WOODD, .015)
    for i in range(13): m.box((-W / 2 + .1 + i * .2, 0, H + .055), (.19, D - .04, .03), WOODL, .006, var=.1)
    def rail(p0, p1, n):
        a, b = V(p0), V(p1); d = b - a; R = RZ(math.atan2(d.y, d.x)); c = (a + b) / 2
        m.box((c.x, c.y, H + .5), (d.length, .07, .06), WOOD, .015, R); m.box((c.x, c.y, H + .15), (d.length, .045, .045), WOOD, .01, R)
        for i in range(n): q = a + d * (i + .5) / n; m.lathe([(.015, H + .16), (.028, H + .24), (.014, H + .31), (.028, H + .39), (.015, H + .48)], WOODL, (q.x, q.y, 0), 6)
    x, y = W / 2 - .05, D / 2 - .05; rail((-x, y), (x, y), 13); rail((-x, -y), (-x, y), 11); rail((x, -y), (x, y), 11)
    for px, py in ((-x, y), (x, y), (-x, -y), (x, -y)): m.lathe([(.04, H), (.05, H + .1), (.035, H + .3), (.05, H + .5), (.03, H + .56), (.05, H + .62), (.001, H + .69)], WOOD, (px, py, 0), 8)
    z = H + .078; a, b = W / 2 - .12, D / 2 - .12
    m.add([(-a, -b, z), (a, -b, z), (a, b, z), (-a, b, z)], [(0, 1, 2, 3)], (1, 1, 1), 'gilam', False, None, [(0, 0), (1, 0), (1, 1), (0, 1)])
    keep = m.p.pop('v')
    def pad(c, size, cols, ax):  # ko'rpacha: yo'l-yo'l atlas
        n = 9; L = size[ax]
        for i in range(n):
            p = list(c); p[ax] += -L / 2 + (i + .5) * L / n; q = list(size); q[ax] = L / n + .004; m.box(p, q, cols[i % len(cols)], .028, var=.03)
    pad((0, b - .24, z + .05), (2 * a - .1, .5, .09), [RED, GOLD, lin('#c93a55'), CREAM, NAVY], 0)
    pad((-a + .24, -.24, z + .05), (.46, 2 * b - .62, .09), [NAVY, lin('#3b8fb0'), CREAM, lin('#2e6f8f')], 1)
    pad((a - .24, -.24, z + .05), (.46, 2 * b - .62, .09), [lin('#2f7d56'), GOLD, lin('#5aa86a'), CREAM], 1)
    for x0, c in ((-.62, lin('#8a1f3d')), (.62, NAVY)): m.lathe([(.02, -.36), (.1, -.35), (.115, -.28), (.115, .28), (.1, .35), (.02, .36)], [GOLD, c, c, c, c, GOLD], (x0, b - .12, z + .2), 10, RY(pi / 2))  # lo'la bolish
    # xontaxta
    tz = z + .27; m.box((0, -.28, tz), (.86, .7, .045), WOOD, .015); m.box((0, -.28, tz + .026), (.7, .54, .008), CREAM, .002)
    for i in (-1, 1):
        for j in (-1, 1): m.lathe([(.022, z), (.035, z + .12), (.022, tz)], WOODD, (i * .35, -.28 + j * .27, 0), 6)
    m.box((0, -.28, tz + .031), (.12, .54, .006), RED, .002)
    T = tz + .034; bl = lin('#1f56a8'); wh = lin('#f6f3ea')
    m.lathe([(.05, 0), (.085, .035), (.09, .075), (.055, .115), (.03, .12), (.035, .13), (.012, .15), (.001, .16)], [wh, bl, bl, wh, bl, bl, GOLD, GOLD], (.14, -.2, T), 12)
    m.tube([(.22, -.2, T + .05), (.27, -.2, T + .08), (.29, -.2, T + .12)], [.018, .013, .009], bl, 6); m.tube([(.06, -.2, T + .1), (.0, -.2, T + .09), (.0, -.2, T + .05), (.055, -.2, T + .035)], .009, bl, 5)
    for x0, y0 in ((.3, -.42), (.02, -.46), (-.3, -.12)): m.lathe([(.02, 0), (.035, .02), (.045, .045), (.04, .044), (.001, .025)], [wh, bl, wh, wh, lin('#a8641f')], (x0, y0, T), 10)
    for x0, y0, k in ((-.2, -.38, 0), (-.24, -.33, .035)): m.lathe([(.09, 0 + k), (.115, .018 + k), (.1, .04 + k), (.05, .02 + k), (.001, .018 + k)], [lin('#c9822f'), lin('#dd9a3e'), lin('#e8ae55'), lin('#b96d22'), lin('#d9963c')], (x0, y0, T), 14)  # non
    for k in range(3): m.lathe([(.001, -.02), (.1, -.018), (.1, .018), (.001, .02)], [lin('#e0353a'), lin('#2f7d3a'), lin('#2f7d3a'), lin('#e0353a')], (-.02 + k * .05, -.08, T + .03), 12, RX(pi / 2 - .5) @ RZ(.4 * k))
    for px in (-.55, .1): m.lathe([(.05, .0), (.055, .03), (.05, .05), (.03, .09)], WOODD, (px, -D / 2 - .22, .0), 8, None, 'v', True, (1, 2)) # kovush
    m.p['dast'] = m.p.pop('v'); m.p['v'] = keep  # dasturxon va ko'rpachalar: qishda yig'iladi
    return reg(m)

# ================= TOK ISHKOMI =================
def ishkom():
    m = Model('U_Ishkom', 9); r = m.r; W, D, H = 3.4, 3.0, 2.55; x, y = W / 2, D / 2
    for sx in (-1, 1):
        for sy in (-1, 1): m.tube([(sx * x, sy * y, 0), (sx * x + r.uniform(-.03, .03), sy * y, H * .5), (sx * x, sy * y, H + .08)], [.065, .055, .05], WOOD, 7)
    for sy in (-1, 1): m.tube([(-x - .25, sy * y, H), (0, sy * y, H + .02), (x + .25, sy * y, H)], .05, WOOD, 6)
    for i in range(6): q = -x + i * W / 5; m.tube([(q, -y - .25, H + .08), (q, y + .25, H + .08)], .034, WOODL, 5)
    for i in range(4): q = -y + .3 + i * (D - .6) / 3; m.tube([(-x - .2, q, H + .13), (x + .2, q, H + .13)], .022, WOODL, 5)
    bk = lin('#6b4a30')
    for sx, sy in ((-1, 1), (1, 1)):
        pts = [(sx * x + .12 * math.sin(k * 1.3) * sx, sy * y - .1 + .08 * math.cos(k * 1.5), k * H / 7) for k in range(8)] + [(sx * (x - .7), sy * y - .6, H + .18), (sx * (x - 1.4), 0, H + .2), (sx * .2, -y + .3, H + .18)]
        m.tube(pts, [.06, .055, .05, .046, .042, .04, .038, .035, .03, .022, .012], bk, 6)
    bl = [(V((r.uniform(-x, x), r.uniform(-y, y), H + .2)), r.uniform(.22, .34)) for _ in range(30)] + [(V((sx * x, y - .1, H * k)), .2) for sx in (-1, 1) for k in (.62, .82)]
    m.canopy([(V((c.x, c.y, c.z)), b * (1 if c.z > H else .8)) for c, b in bl], 1500, .25, core=False)
    for i in range(16):  # uzum boshlari
        c = V((r.uniform(-x + .2, x - .2), r.uniform(-y + .2, y - .2), H - .02)); col = lin('#5b2a63') if i % 3 else lin('#a9bf4a')
        for k in range(11): a = k * 2.4; q = .055 * (1 - k / 13); m.ball(c + V((q * math.cos(a), q * math.sin(a), -.022 * k)), .026, mul(col, r.uniform(.85, 1.25)), 'meva', 5, 3)
    return reg(m, ground=False)

# ================= DARAXTLAR =================
def tree(name, seed, H, spread, lean, leafn, size, fruit, nb=5):
    m = Model(name, seed); r = m.r; bk, bk2 = lin('#6d4c35'), lin('#8d6a4c'); tips = []
    fork = V((lean, .05, H * .3)); m.tube([(0, 0, -.05), (.02, 0, .06), (lean * .4, .03, H * .14), fork], [.27, .19, .15, .13], [mul(bk, .8), bk, bk, bk2], 9)
    for i in range(5): a = tau * i / 5 + .4; m.tube([(.12 * math.cos(a), .12 * math.sin(a), .14), (.27 * math.cos(a), .27 * math.sin(a), .03), (.4 * math.cos(a), .4 * math.sin(a), -.03)], [.08, .055, .02], bk, 5)
    def br(p, d, L, rad, lv):
        mid = p + d * L * .5 + V((r.uniform(-.06, .06), r.uniform(-.06, .06), .03)) * L; e = p + d * L + V((0, 0, .1 * L)); m.tube([p, mid, e], [rad, rad * .8, rad * .6], [bk, bk2, bk2], 7 if lv == 0 else 5)
        if lv == 0: tips.append((mid, .8))
        if lv < 2:
            for k in range(3 if lv == 0 else 2):
                a = tau * k / 3 + r.uniform(-.5, .5); o = V((math.cos(a), math.sin(a), r.uniform(.15, .6))) * .75; br(e if k else mid.lerp(e, .8), (d + o).normalized(), L * r.uniform(.55, .75), rad * .55, lv + 1)
        else: tips.append((e, 1))
        if lv == 1: tips.append((e, 1.15))
    for i in range(nb): a = tau * i / nb + r.uniform(-.25, .25); br(fork, V((math.cos(a) * spread, math.sin(a) * spread, r.uniform(.75, 1.15))).normalized(), H * .27, .1, 0)
    br(fork, V((-.1, 0, 1)), H * .3, .1, 0); r.shuffle(tips)
    blobs = [(V((p.x, p.y, max(p.z, H * .42))), r.uniform(.3, .42) * H / 4 * k * 1.1) for p, k in tips[:38]]; m.canopy(blobs, leafn, size)
    cols = [lin(c) for c in fruit]
    for _ in range(46):
        c, b = r.choice(blobs); d = V((r.gauss(0, 1), r.gauss(0, 1), r.gauss(-.1, .7))).normalized(); p = c + d * b * 1.05
        if any((p - c2).length < b2 * .9 for c2, b2 in blobs): continue
        m.ball(p, .062, mul(r.choice(cols), r.uniform(.9, 1.15)), 'meva', 6, 4)
    return reg(m)

def buta():
    m = Model('U_Buta', 21); r = m.r
    for i in range(6): a = i * 1.05; m.tube([(0, 0, 0), (.12 * math.cos(a), .12 * math.sin(a), .22), (.26 * math.cos(a), .26 * math.sin(a), .5)], [.025, .018, .01], WOODD, 5)
    bl = [(V((0, 0, .46)), .32)] + [(V((.27 * math.cos(a), .27 * math.sin(a), .34 + .06 * math.sin(3 * a))), .24) for a in (0, 1.2, 2.5, 3.8, 5.1)]; m.canopy(bl, 330, .13)
    for i in range(30):  # atirgul
        c, b = r.choice(bl); d = V((r.gauss(0, 1), r.gauss(0, 1), abs(r.gauss(.4, .6)))).normalized(); p = c + d * b * 1.04
        if any((p - c2).length < b2 * .9 for c2, b2 in bl): continue
        m.ball(p, .05, [lin('#f06a86'), lin('#e23b5c'), lin('#ffd0d8')][i % 3], 'gul', 6, 3, .75); m.ball(p + d * .025, .026, lin('#b81f3f'), 'gul', 5, 3)
    return reg(m)
def ot():
    m = Model('U_Ot', 22); r = m.r; vs = []
    for i in range(11):
        a = i * 2.4; q = .02 + .05 * r.random(); h = r.uniform(.12, .27); b = V((q * math.cos(a), q * math.sin(a), 0)); d = V((math.cos(a), math.sin(a), 0)); s = V((-d.y, d.x, 0)) * .011; ln = r.uniform(.25, .7) * h
        c0, c1, c2 = lin('#4f7d2e'), lin('#7fae45'), lin('#b5d06a'); p1 = b + d * ln * .3 + V((0, 0, h * .6)); p2 = b + d * ln + V((0, 0, h))
        m.add([b - s, b + s, p1 + s * .8, p1 - s * .8, p2], [(0, 1, 2, 3), (3, 2, 4)], [c0, c0, c1, c1, c2], 'barg', True, [V((d.x * .3, d.y * .3, 1)).normalized()] * 5, ao=0)
    return reg(m, ao=False)
def gulcha():
    m = Model('U_Gul', 23); r = m.r
    for i, c in enumerate(('#f4c430', '#e5484d', '#ffffff', '#e5484d', '#f4c430')):
        a = i * 1.9; p = V((.13 * math.cos(a), .13 * math.sin(a), 0)); h = r.uniform(.16, .26); e = p + V((.03 * math.cos(a), .03 * math.sin(a), h)); m.tube([p, e], .006, lin('#5c8f35'), 4, 'barg')
        m.leaf(p, (math.cos(a + 1), math.sin(a + 1), .7), .1, .04, lin('#5c8f35'))
        for k in range(5): b = k * tau / 5; m.leaf(e, (math.cos(b), math.sin(b), .45), .06, .05, lin(c), .2, 'gul', st=(0, .5, 1), wd=(.3, 1, .3))
        m.ball(e + V((0, 0, .012)), .014, lin('#3a2a18') if c == '#e5484d' else GOLD, 'gul', 5, 3)
    return reg(m, ao=False)
def tosh():
    m = Model('U_Tosh', 24); r = m.r
    for c, q in (((0, 0, .1), .26), ((.32, .08, .05), .16), ((-.2, .24, .04), .13)):
        n, k = 9, 5; vs = []; o = V((r.random() * 9, r.random() * 9, 0)); pr = [(max(1e-4, q * math.sin(pi * j / k)), -q * .72 * math.cos(pi * j / k)) for j in range(k + 1)]; m.lathe(pr, lin('#a79c8c'), c, n, smooth=False)
        g = m.g('v'); N = n * (k + 1)
        for i in range(len(g['v']) - N, len(g['v'])): v = g['v'][i]; d = (v - V(c)); g['v'][i] = V(c) + d * (1 + .35 * noise.noise(d.normalized() * 1.6 + o)); g['c'][i] = mul(lin('#a79c8c'), 1 + .3 * noise.noise(v * 5 + o))
    return reg(m)

# ================= PANJARA, QUDUQ, TANDIR, QO'RIQCHI =================
def panjara():
    m = Model('U_Panjara', 31); r = m.r; L = 1.2; w = lin('#a9825a')
    m.box((-L / 2, 0, .4), (.09, .09, .84), mul(w, .72), .015); m.box((-L / 2, 0, .845), (.12, .12, .05), mul(w, .85), .015)
    for z in (.24, .56): m.box((0, .03, z), (L, .03, .06), mul(w, .82), .006)
    for i in range(6):
        x = -L / 2 + (i + 1) * L / 7; h = .7 + r.uniform(-.03, .03); t = r.uniform(-.03, .03); c = mul(w, r.uniform(.86, 1.16)); a, b = .045, .011
        vs = [(x + sx * a + t * z / .7, -.005 + sy * b, z) for z in (.05, h - .07) for sx, sy in ((-1, -1), (1, -1), (1, 1), (-1, 1))] + [(x + t, -.005 - b, h), (x + t, -.005 + b, h)]
        m.add(vs, [(0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7), (4, 5, 8), (6, 7, 9), (5, 6, 9, 8), (7, 4, 8, 9)], c)
    return reg(m, aor=.35)
def quduq():
    m = Model('U_Quduq', 32); r = m.r
    for k in range(4):
        for i in range(12): a = tau * (i + .5 * (k % 2)) / 12; m.box((.56 * math.cos(a), .56 * math.sin(a), .09 + k * .17), (.2, .285, .165), mix(STONE, lin('#8c8478'), r.random() * .8), .03, RZ(a), jit=.007, var=.12)
    m.lathe([(.46, .5), (.001, .5)], lin('#2f6f9f'), n=14)
    for i in range(12): a = tau * i / 12; m.box((.57 * math.cos(a), .57 * math.sin(a), .74), (.27, .305, .06), WOODL, .012, RZ(a), var=.1)
    for x in (-1, 1): m.box((x * .66, 0, .98), (.1, .12, 1.9), WOOD, .015); m.tube([(x * .66, .05, 1.35), (x * .4, .0, 1.86)], .03, WOOD, 5)
    m.lathe([(.055, -.74), (.055, .8)], WOODL, (0, 0, 1.42), 8, RY(pi / 2)); m.lathe([(.075, -.2), (.082, 0), (.075, .2)], lin('#d9c08a'), (0, 0, 1.42), 10, RY(pi / 2))
    m.tube([(.8, 0, 1.42), (.8, .0, 1.18), (.95, 0, 1.18)], .018, lin('#3b3b40'), 5); m.tube([(.05, -.07, 1.42), (.05, -.07, .98)], .011, lin('#d9c08a'), 4)
    m.lathe([(.09, .74), (.12, .98), (.112, .975), (.08, .8)], [WOODD, WOODL, mul(WOODD, .5), mul(WOODD, .4)], (.05, -.07, 0), 10); m.lathe([(.125, .93), (.125, .95)], lin('#44454a'), (.05, -.07, 0), 10)
    for s in (-1, 1):  # tom taxtachalari
        R = RX(s * .72)
        for k in range(4):
            for i in range(7): m.box(V((-.72 + i * .24, 0, 2.22)) + R @ V((0, -s * (.1 + k * .17), .015 * (4 - k) - .02)), (.228, .2, .028), mix(TERRA, lin('#8a3f28'), r.random() * .7), .006, R, var=.12)
    m.tube([(-.86, 0, 2.27), (.86, 0, 2.27)], .035, WOODD, 6); m.box((0, 0, 1.9), (1.42, .09, .09), WOOD, .015)
    return reg(m)
def tandir():
    m = Model('U_Tandir', 33); r = m.r; m.box((0, 0, .11), (1.5, 1.35, .22), CLAY2, .07, cuts=3, jit=.01)
    k = lin('#2a1c14'); m.lathe([(.52, .2), (.58, .4), (.56, .66), (.44, .88), (.33, .97), (.35, 1.03), (.3, 1.04), (.26, .98), (.34, .7), (.001, .5)], [CLAY2, CLAY, CLAY, CLAY, mix(CLAY, k, .3), mix(CLAY, k, .5), mix(CLAY, k, .75), k, k, lin('#e0632a')], n=18)
    m.box((0, -.55, .36), (.24, .14, .2), k, .03)
    for i in range(9): j = 0 if i < 5 else 1; q = i if i < 5 else i - 4.5; m.lathe([(.055, -.36), (.055, .36)], [WOOD, WOOD], (1.0 + (q - 2) * .115, .0, .055 + j * .1), 7, RX(pi / 2), smooth=False)
    for i in range(3): m.lathe([(.11, 0), (.14, .02), (.12, .045), (.06, .024), (.001, .022)], [lin('#c9822f'), lin('#dd9a3e'), lin('#e8ae55'), lin('#b96d22'), lin('#d9963c')], (-.5 + .03 * i, .4, .22 + i * .04), 14)
    return reg(m)
def qoriqchi():
    m = Model('U_Qoriqchi', 34); r = m.r; m.tube([(0, 0, 0), (.01, 0, 1.75)], [.035, .028], WOOD, 6); m.tube([(-.62, 0, 1.27), (.62, .02, 1.3)], .024, WOOD, 6); st = [NAVY, lin('#7a2350'), lin('#2f7d56'), GOLD]
    n = 16; pr = [(.33, .5), (.3, .7), (.23, 1.0), (.2, 1.2), (.1, 1.42)]; m.lathe(pr, RED, n=n, sc=(1, .62), smooth=False, cf=lambda i, j, a: st[i % 4])  # chopon
    for s in (-1, 1):
        m.lathe([(.075, .08), (.085, .3), (.1, .56)], NAVY, (0, .01, 1.29), 8, RY(s * pi / 2), cf=lambda i, j, a: st[i % 4], smooth=False)
        for k in range(6): m.tube([(s * .55, 0, 1.29), (s * .68, .05 * math.cos(k), 1.27 + .05 * math.sin(k * 1.7))], [.012, .005], lin('#d9b65c'), 4)
    m.lathe([(.205, .92), (.21, .98)], GOLD, n=12, sc=(1.08, .72)); m.ball((0, 0, 1.6), .16, lin('#e3c27a'), n=10, m=7)
    m.lathe([(.165, 1.66), (.16, 1.74), (.12, 1.8), (.001, 1.82)], [lin('#f2ead6'), lin('#15171c'), lin('#15171c'), lin('#15171c')], n=8, smooth=False)  # do'ppi
    for s in (-1, 1): m.ball((s * .055, -.148, 1.62), .016, lin('#1a1512'), n=5, m=3)
    m.tube([(-.05, -.15, 1.55), (0, -.162, 1.535), (.05, -.15, 1.55)], .007, lin('#8a2f20'), 4)
    for k in range(9): a = k * .7; m.tube([(.24 * math.cos(a), .15 * math.sin(a), .52), (.29 * math.cos(a), .18 * math.sin(a), .4)], [.012, .004], lin('#d9b65c'), 4)
    return reg(m)

# ================= EKINLAR =================
G1, G2, G3, G4 = map(lin, ('#3f7d2c', '#5b9a38', '#7db54a', '#2f6a32'))
def crop(n, seed): return Model('E_' + n, seed)
def rose(m, n, L, w, col, el=(.25, .9), z=0, rad=.02, droop=.5, **k):
    for i in range(n):
        a = i * 2.39996; t = i / max(1, n - 1); e = el[0] + (el[1] - el[0]) * t; q = m.r.uniform(.85, 1.15); m.leaf((rad * math.cos(a), rad * math.sin(a), z), (math.cos(a) * math.cos(e), math.sin(a) * math.cos(e), math.sin(e)), L * q * (1 - .3 * t), w * q, mul(col, m.r.uniform(.85, 1.18)), droop, **k)
def pomidor():
    m = crop('pomidor', 41); r = m.r; m.tube([(.05, .04, 0), (.05, .04, 1.05)], .012, WOODL, 4); m.tube([(0, 0, 0), (.02, .01, .4), (.04, .03, .9)], [.014, .011, .006], G1, 4)
    for i in range(11):
        a = i * 2.4; z = .12 + i * .075; d = V((math.cos(a), math.sin(a), .25)); L = .3 * (1 - i * .035); b = V((.03, .02, z)); m.leaf(b, d, L, .15, G2 if i % 2 else G1, .55)
        for s in (-1, 1): p = b + d * L * .5; m.leaf(p, d + V((-d.y, d.x, 0)) * s * 1.2, L * .5, .09, G2, .5, st=(0, .45, 1), wd=(.15, 1, 0))
    for i in range(7): a = i * 2.4 + 1; z = .2 + i * .085; m.ball((.13 * math.cos(a) + .03, .13 * math.sin(a), z), .046, lin('#d8321f') if i < 5 else lin('#e0842a'), 'meva', 7, 4, .88)
    return reg(m, aor=.3)
def kartoshka():
    m = crop('kartoshka', 42); r = m.r; rose(m, 20, .3, .15, G1, (.15, 1.25), .04, .03, .5)
    for i in range(6): a = i * 1.05; m.leaf((.1 * math.cos(a), .1 * math.sin(a), .16), (math.cos(a), math.sin(a), 1.1), .22, .13, G2, .5)
    for i in range(5): a = i * 1.3; p = (.09 * math.cos(a), .09 * math.sin(a), .39 + .02 * (i % 2)); m.lathe([(.008, -.03), (.034, .0), (.03, .008), (.001, .002)], [G2, lin('#f4eefb'), lin('#f4eefb'), GOLD], p, 5, mat='meva')
    return reg(m, aor=.3)
def bodring():
    m = crop('bodring', 43); r = m.r
    for s in (-1, 1): m.tube([(s * .14, 0, 0), (0, 0, 1.12)], .011, WOODL, 4)
    m.tube([(0, 0, 0), (.06, .03, .3), (-.04, -.03, .6), (.02, .02, 1.0)], [.011, .01, .008, .005], G2, 4)
    for i in range(13): a = i * 2.4; z = .08 + i * .075; m.leaf((.03 * math.cos(a), .03 * math.sin(a), z), (math.cos(a), math.sin(a), .35), .22 * (1.1 - i * .03), .2, G2 if i % 2 else G1, .6, wd=(.3, 1, .8, .1))
    for i in range(5): a = i * 2.4 + .7; m.lathe([(.006, -.17), (.026, -.13), (.03, -.05), (.02, .0), (.004, .02)], [lin('#a9c95c'), lin('#4f8f35'), lin('#2f6f2a'), lin('#2f6f2a'), G2], (.12 * math.cos(a), .12 * math.sin(a), .32 + i * .13), 6, mat='meva')
    for i in range(3): a = i * 2 + .2; m.ball((.13 * math.cos(a), .13 * math.sin(a), .5 + i * .16), .024, lin('#f5cf2f'), 'meva', 5, 3, .6)
    return reg(m, aor=.3)
def qalampir():
    m = crop('qalampir', 44); m.tube([(0, 0, 0), (0, 0, .3)], [.014, .009], G1, 5)
    for i in range(17): a = i * 2.4; z = .14 + i * .021; m.leaf((.02 * math.cos(a), .02 * math.sin(a), z), (math.cos(a), math.sin(a), .55 + i * .03), .22, .1, G4 if i % 3 else G1, .6)
    for i in range(7): a = i * 2.4 + .8; m.lathe([(.002, -.13), (.02, -.08), (.031, -.02), (.024, .01), (.006, .022)], [lin('#c2160f')] * 4 + [G1] if i % 3 else [lin('#3f8f35')] * 5, (.15 * math.cos(a), .15 * math.sin(a), .23 + .025 * i), 6, mat='meva')
    return reg(m, aor=.3)
def piyoz():
    m = crop('piyoz', 45); r = m.r
    for i in range(8): a = i * 2.4; h = r.uniform(.3, .46); l = r.uniform(.06, .2); m.tube([(.012 * math.cos(a), .012 * math.sin(a), .03), (.03 * math.cos(a) + l * .3 * math.cos(a), .03 * math.sin(a) + l * .3 * math.sin(a), h * .6), (l * math.cos(a), l * math.sin(a), h)], [.011, .013, .002], [lin('#cfe0a0'), G2, G1], 5, 'barg')
    m.lathe([(.03, -.01), (.058, .015), (.055, .045), (.02, .075), (.012, .1)], [lin('#c98a3c'), lin('#d99b45'), lin('#d99b45'), lin('#e8c98a'), lin('#dbe3b0')], n=9, mat='meva'); return reg(m, aor=.2)
def sarimsoq():
    m = crop('sarimsoq', 46)
    m.tube([(0, 0, 0), (0, 0, .16)], [.014, .01], lin('#dfe6bd'), 5)
    for i in range(8): a = pi * i + .2 * math.sin(i); m.leaf((0, 0, .06 + i * .018), (math.cos(a), math.sin(a) * .6 + .1 * (i % 3 - 1), 1.5), .4 - i * .012, .034, lin('#6f9f5a'), .55, st=(0, .35, .7, 1), wd=(.8, 1, .8, 0))
    m.lathe([(.02, -.01), (.045, .01), (.04, .035), (.012, .065)], lin('#efe6d8'), n=7, mat='meva', rib=.15, ribn=7); return reg(m, aor=.2)
def sabzi():
    m = crop('sabzi', 47); r = m.r
    for i in range(12):
        a = i * 2.4; e = .7 + .6 * i / 12; d = V((math.cos(a) * math.cos(e), math.sin(a) * math.cos(e), math.sin(e))); L = r.uniform(.28, .38); m.leaf((0, 0, .02), d, L, .025, G2, .35, st=(0, .6, 1), wd=(.5, .8, .1))
        for t in (.5, .72, .9):
            p = d * L * t + V((0, 0, .02 - .35 * L * t * t))
            for s in (-1, 1): m.leaf(p, d * .7 + V((-d.y, d.x, .2)) * s, L * (.42 - .22 * t), .045, G3 if t > .6 else G2, .4, st=(0, .5, 1), wd=(.2, 1, 0))
    m.lathe([(.03, -.03), (.036, .01), (.03, .03), (.008, .036)], [lin('#e8731a')] * 3 + [G2], n=8, mat='meva'); return reg(m, aor=.2)
def karam():
    m = crop('karam', 48); A, B, C = lin('#6fa06a'), lin('#9cc47c'), lin('#cfe3a4'); w = (.45, 1, 1, .5)
    for i in range(8): a = i * tau / 8; m.leaf((.05 * math.cos(a), .05 * math.sin(a), .03), (math.cos(a), math.sin(a), .28), .31, .27, mul(A, m.r.uniform(.9, 1.12)), .12, fold=.18, wd=w, tip=B)
    for i in range(6): a = i * tau / 6 + .3; m.leaf((.06 * math.cos(a), .06 * math.sin(a), .04), (math.cos(a), math.sin(a), .95), .27, .23, B, -.25, fold=.22, wd=w, tip=C)
    m.ball((0, 0, .15), .125, B, 'barg', 9, 5, .85, cf=lambda i, j, a: mix(B, C, j / 5) if i % 3 else mix(A, C, j / 5)); m.ball((0, 0, .165), .15, B, 'meva', 9, 5, .82, cf=lambda i, j, a: mix(B, C, j / 5) if i % 3 else mix(B, A, .3)); return reg(m, aor=.3)
def lavlagi():
    m = crop('lavlagi', 49); st = lin('#a31f4a')
    for i in range(10): a = i * 2.4; e = .6 + .07 * i; d = V((math.cos(a) * math.cos(e), math.sin(a) * math.cos(e), math.sin(e))); m.tube([(0, 0, .03), d * .13], [.009, .006], st, 4, 'barg'); m.leaf(d * .12, d, .23, .11, G1 if i % 2 else lin('#4a6b32'), .55)
    m.lathe([(.03, -.03), (.055, .0), (.05, .035), (.016, .055)], [lin('#7a1838'), lin('#8e1f42'), lin('#8e1f42'), st], n=9, mat='meva'); return reg(m, aor=.2)
def makka():
    m = crop('makka', 50); r = m.r; m.tube([(0, 0, 0), (.01, 0, .8), (0, 0, 1.6)], [.022, .018, .008], [G2, G3, G3], 6)
    for i in range(10): a = pi * i + .35 * i; z = .14 + i * .135; m.leaf((0, 0, z), (math.cos(a), math.sin(a), 1.1), .58 - abs(i - 4) * .035, .075, G2 if i % 2 else G1, .75, st=(0, .3, .65, 1), wd=(.7, 1, .75, 0))
    for i in range(6): a = i * 1.05; m.tube([(0, 0, 1.55), (.03 * math.cos(a), .03 * math.sin(a), 1.7), (.1 * math.cos(a), .1 * math.sin(a), 1.82)], [.007, .008, .003], lin('#d9b65c'), 4, 'meva')
    for s, z in ((0, .68), (2.6, .84)): 
        R = RZ(s) @ RY(.38); m.lathe([(.02, 0), (.04, .05), (.04, .15), (.02, .2)], G3, (.03 * math.cos(s), .03 * math.sin(s), z), 7, R, 'meva'); m.lathe([(.03, .1), (.031, .19), (.015, .25), (.004, .26)], lin('#f0c23a'), (.03 * math.cos(s), .03 * math.sin(s), z), 7, R, 'meva')
    return reg(m, aor=.3)
def poliz(n, seed, col, lw):
    m = crop(n, seed); r = m.r
    for i in range(5):
        a = tau * i / 5 + .2; pts = [V((q * math.cos(a + .35 * math.sin(q * 5 + i)), q * math.sin(a + .35 * math.sin(q * 5 + i)), .03 + .03 * math.sin(q * 9))) for q in (0, .2, .42, .62)]; m.tube(pts, [.011, .01, .008, .004], G2, 4, 'barg')
        for k in (1, 2, 3):
            b = a + r.uniform(-1.2, 1.2); m.leaf(pts[k], (math.cos(b), math.sin(b), 1.1), lw * r.uniform(.8, 1.1), lw * .95, mul(col, r.uniform(.85, 1.2)), .75, wd=(.35, 1, .9, .15))
    return m
def tarvuz():
    m = poliz('tarvuz', 51, G4, .21); a, b = lin('#1f5a2a'), lin('#8fc05a')
    for x, y, q in ((.24, .1, .16), (-.2, -.24, .13)): m.ball((x, y, q * .9), q, a, 'meva', 14, 7, .92, cf=lambda i, j, t: a if i % 2 else b)
    return reg(m, aor=.4)
def qovoq():
    m = poliz('qovoq', 52, G1, .27); a, b = lin('#e07a1c'), lin('#f0a03a')
    for x, y, q in ((.22, .12, .17), (-.22, -.2, .13)): m.ball((x, y, q * .7), q, a, 'meva', 16, 6, .74, rib=.13, ribn=8, cf=lambda i, j, t: a if i % 2 else b); m.tube([(x, y, q * 1.35), (x + .02, y, q * 1.75)], [.022, .014], lin('#6b7a35'), 5, 'meva')
    return reg(m, aor=.4)

uy(); sori(); ishkom()
tree('U_Orik', 61, 4.0, .95, .22, 1500, .27, ('#f29a2e', '#f5b041', '#e8742a'))
tree('U_Tut', 67, 4.6, .8, -.15, 1700, .3, ('#f3ecd9', '#4a1f3d', '#e8dfc6'), 6)
buta(); ot(); gulcha(); tosh(); panjara(); quduq(); tandir(); qoriqchi()
pomidor(); kartoshka(); bodring(); qalampir(); piyoz(); sarimsoq(); sabzi(); karam(); lavlagi(); makka(); tarvuz(); qovoq()
for m in ALL: m.export()

if RENDER:  # ko'rgazma surati (Cycles)
    big = ['U_Uy', 'U_Orik', 'U_Sori', 'U_Ishkom', 'U_Tut', 'U_Quduq', 'U_Tandir', 'U_Qoriqchi', 'U_Buta']; pos = {'U_Uy': (-3.6, 3), 'U_Orik': (2.2, 5), 'U_Sori': (1.5, .3), 'U_Ishkom': (6.0, 1.0), 'U_Tut': (7.8, 6), 'U_Quduq': (-5.8, -1.6), 'U_Tandir': (-3.4, -2.2), 'U_Qoriqchi': (-1.3, -2.3), 'U_Buta': (3.8, -1.6), 'U_Panjara': (5.0, -2), 'U_Tosh': (6.3, -2), 'U_Ot': (.6, -2), 'U_Gul': (2.6, -2)}
    k = 0
    for m in ALL:
        root = m.obs[0]
        if m.name in pos: root.location = (*pos[m.name], 0)
        else: root.location = (-6.2 + k * 1.13, -4.6, 0); k += 1
        for o in m.obs[1:]:
            if o.name.endswith('_barg') and m.name[:2] == 'U_' and m.name not in ('U_Ot', 'U_Gul'):
                c = {'U_Orik': (.95, .62, .7, 1), 'U_Buta': (.13, .3, .06, 1)}.get(m.name, (.16, .36, .07, 1)); mt = MATS['barg'].copy(); nt = mt.node_tree; b = next(x for x in nt.nodes if x.type == 'BSDF_PRINCIPLED'); a = next(x for x in nt.nodes if x.type == 'VERTEX_COLOR')
                mx = nt.nodes.new('ShaderNodeMix'); mx.data_type = 'RGBA'; mx.blend_type = 'MULTIPLY'; mx.inputs[0].default_value = 1; nt.links.new(a.outputs[0], mx.inputs[6]); mx.inputs[7].default_value = c; nt.links.new(mx.outputs[2], b.inputs['Base Color']); o.data.materials[0] = mt
            if m.name == 'U_Orik' and o.name.endswith('_meva'): o.hide_render = True
    sc = bpy.context.scene; bpy.ops.mesh.primitive_plane_add(size=60); pl = bpy.context.object; mt = bpy.data.materials.new('yer'); mt.use_nodes = True; next(x for x in mt.node_tree.nodes if x.type == 'BSDF_PRINCIPLED').inputs['Base Color'].default_value = (.42, .52, .26, 1); pl.data.materials.append(mt)
    sd = bpy.data.lights.new('q', 'SUN'); sd.energy = 4; sd.angle = .05; sd.color = (1, .9, .75); so = bpy.data.objects.new('q', sd); so.rotation_euler = (.85, .1, -.7); sc.collection.objects.link(so)
    w = bpy.data.worlds.new('w'); w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (.55, .75, 1, 1); w.node_tree.nodes['Background'].inputs[1].default_value = .7; sc.world = w
    cd = bpy.data.cameras.new('c'); cd.lens = 42; co = bpy.data.objects.new('c', cd); co.location = (.6, -19, 10.5); co.rotation_euler = (V((.6, .6, .9)) - co.location).to_track_quat('-Z', 'Y').to_euler(); sc.collection.objects.link(co); sc.camera = co
    sc.render.engine = 'CYCLES'; sc.cycles.device = 'CPU'; sc.cycles.samples = 40; sc.cycles.use_denoising = False; sc.render.resolution_x = 1920; sc.render.resolution_y = 1080; sc.view_settings.view_transform = 'AgX'; sc.render.filepath = RENDER; bpy.ops.render.render(write_still=True)
