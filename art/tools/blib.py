"""Shared Blender (bpy) helpers for rendering Brassheart Foundry art: scene, lights, materials, primitives."""
import math

import bpy  # noqa: I001  (bpy must load before bmesh)
import bmesh
from mathutils import Vector

PAL = {
    "soot": (0.012, 0.008, 0.006),
    "copper": (0.93, 0.48, 0.28),
    "brass": (1.0, 0.74, 0.32),
    "gold": (1.0, 0.80, 0.38),
    "iron": (0.07, 0.065, 0.06),
    "steel": (0.62, 0.63, 0.66),
    "molten": (1.0, 0.36, 0.05),
    "white_heat": (1.0, 0.86, 0.55),
    "verdigris": (0.10, 0.48, 0.36),
    "gas_blue": (0.10, 0.36, 0.62),
    "violet": (0.22, 0.15, 0.36),
    "red": (0.58, 0.04, 0.03),
    "brown": (0.30, 0.12, 0.05),
    "leather": (0.20, 0.09, 0.04),
}


# ---------------- scene ----------------
def reset(res=(512, 512), samples=96, transparent=True):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    sc = bpy.context.scene
    sc.render.engine = "CYCLES"
    sc.cycles.device = "CPU"
    sc.cycles.samples = samples
    sc.cycles.use_denoising = True
    sc.cycles.max_bounces = 6
    sc.render.resolution_x, sc.render.resolution_y = res
    sc.render.resolution_percentage = 100
    sc.render.film_transparent = transparent
    sc.render.image_settings.file_format = "PNG"
    sc.render.image_settings.color_mode = "RGBA"
    sc.view_settings.view_transform = "Standard"
    sc.view_settings.look = "None"
    sc.view_settings.exposure = -0.35
    world()
    return sc


def world(strength=0.8, top=(0.95, 0.78, 0.55), bottom=(0.9, 0.32, 0.06)):
    """Warm studio world: dark warm top, molten-orange glow from below (reflections in metal)."""
    w = bpy.data.worlds.new("W")
    bpy.context.scene.world = w
    w.use_nodes = True
    nt = w.node_tree
    nt.nodes.clear()
    out = nt.nodes.new("ShaderNodeOutputWorld")
    bg = nt.nodes.new("ShaderNodeBackground")
    tc = nt.nodes.new("ShaderNodeTexCoord")
    sep = nt.nodes.new("ShaderNodeSeparateXYZ")
    ramp = nt.nodes.new("ShaderNodeValToRGB")
    ramp.color_ramp.elements[0].position = 0.35
    ramp.color_ramp.elements[0].color = (*bottom, 1)
    ramp.color_ramp.elements[1].position = 0.65
    ramp.color_ramp.elements[1].color = (*top, 1)
    mp = nt.nodes.new("ShaderNodeMapRange")
    mp.inputs["From Min"].default_value = -1
    mp.inputs["From Max"].default_value = 1
    nt.links.new(tc.outputs["Generated"], sep.inputs[0])
    nt.links.new(sep.outputs["Z"], mp.inputs["Value"])
    nt.links.new(mp.outputs["Result"], ramp.inputs["Fac"])
    nt.links.new(ramp.outputs["Color"], bg.inputs["Color"])
    bg.inputs["Strength"].default_value = strength
    nt.links.new(bg.outputs[0], out.inputs[0])


def camera(loc=(0, -10, 0), target=(0, 0, 0), ortho=None, lens=85):
    cam = bpy.data.cameras.new("Cam")
    if ortho:
        cam.type = "ORTHO"
        cam.ortho_scale = ortho
    else:
        cam.lens = lens
    ob = bpy.data.objects.new("Cam", cam)
    bpy.context.scene.collection.objects.link(ob)
    ob.location = loc
    d = Vector(target) - Vector(loc)
    ob.rotation_euler = d.to_track_quat("-Z", "Y").to_euler()
    bpy.context.scene.camera = ob
    return ob


def light(kind, loc, energy, color=(1, 1, 1), size=1.0, target=(0, 0, 0)):
    ld = bpy.data.lights.new(kind + "L", kind)
    ld.energy = energy
    ld.color = color
    if kind == "AREA":
        ld.size = size
    elif kind in ("POINT", "SPOT"):
        ld.shadow_soft_size = size
    ob = bpy.data.objects.new(kind, ld)
    bpy.context.scene.collection.objects.link(ob)
    ob.location = loc
    d = Vector(target) - Vector(loc)
    ob.rotation_euler = d.to_track_quat("-Z", "Y").to_euler()
    return ob


def studio(scale=1.0, key=900, under=500, rim=700):
    """House lighting: warm key upper-left, molten underlight, cool-ish rim from behind right."""
    light("AREA", (-4 * scale, -6 * scale, 5 * scale), key * scale**2, (1.0, 0.88, 0.72), 4 * scale)
    light("AREA", (0.5 * scale, -4 * scale, -4.5 * scale), under * scale**2, (1.0, 0.45, 0.12), 5 * scale)
    light("AREA", (4 * scale, 5 * scale, 3 * scale), rim * scale**2, (1.0, 0.8, 0.6), 2 * scale)
    light("AREA", (5 * scale, -5 * scale, 1 * scale), 150 * scale**2, (0.75, 0.85, 1.0), 3 * scale)


def render(path):
    sc = bpy.context.scene
    sc.render.filepath = path
    bpy.ops.render.render(write_still=True)
    grade(path)


def grade(path, sat=1.08, contrast=1.06, bright=1.0):
    """Slot-art grade: AgX is filmic and muted, so push saturation and contrast on the colour channels."""
    from PIL import Image, ImageEnhance

    im = Image.open(path).convert("RGBA")
    a = im.getchannel("A")
    rgb = im.convert("RGB")
    rgb = ImageEnhance.Color(rgb).enhance(sat)
    rgb = ImageEnhance.Contrast(rgb).enhance(contrast)
    rgb = ImageEnhance.Brightness(rgb).enhance(bright)
    out = rgb.convert("RGBA")
    out.putalpha(a)
    out.save(path)


# ---------------- materials ----------------
def _bsdf(name):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    return m, m.node_tree.nodes["Principled BSDF"], m.node_tree


def _noise_rough(nt, bsdf, base, amount=0.15, scale=40.0):
    tex = nt.nodes.new("ShaderNodeTexNoise")
    tex.inputs["Scale"].default_value = scale
    tex.inputs["Detail"].default_value = 8
    mr = nt.nodes.new("ShaderNodeMapRange")
    mr.inputs["To Min"].default_value = max(0.02, base - amount)
    mr.inputs["To Max"].default_value = base + amount
    nt.links.new(tex.outputs["Fac"], mr.inputs["Value"])
    nt.links.new(mr.outputs["Result"], bsdf.inputs["Roughness"])
    bump = nt.nodes.new("ShaderNodeBump")
    bump.inputs["Strength"].default_value = 0.08
    nt.links.new(tex.outputs["Fac"], bump.inputs["Height"])
    nt.links.new(bump.outputs["Normal"], bsdf.inputs["Normal"])


def metal(name, color, rough=0.28, noise=0.12):
    m, b, nt = _bsdf(name)
    b.inputs["Base Color"].default_value = (*color, 1)
    b.inputs["Metallic"].default_value = 1.0
    b.inputs["Roughness"].default_value = rough
    if noise:
        _noise_rough(nt, b, rough, noise)
    return m


def patina_metal(name, color, patina=PAL["verdigris"], rough=0.3, amount=0.35):
    """Metal with verdigris collecting in noise patches."""
    m, b, nt = _bsdf(name)
    tex = nt.nodes.new("ShaderNodeTexNoise")
    tex.inputs["Scale"].default_value = 6
    tex.inputs["Detail"].default_value = 10
    ramp = nt.nodes.new("ShaderNodeValToRGB")
    ramp.color_ramp.elements[0].position = 1 - amount
    ramp.color_ramp.elements[1].position = 1 - amount + 0.08
    nt.links.new(tex.outputs["Fac"], ramp.inputs["Fac"])
    mix = nt.nodes.new("ShaderNodeMix")
    mix.data_type = "RGBA"
    mix.inputs[6].default_value = (*color, 1)
    mix.inputs[7].default_value = (*patina, 1)
    nt.links.new(ramp.outputs["Color"], mix.inputs[0])
    nt.links.new(mix.outputs[2], b.inputs["Base Color"])
    inv = nt.nodes.new("ShaderNodeMath")
    inv.operation = "SUBTRACT"
    inv.inputs[0].default_value = 1.0
    nt.links.new(ramp.outputs["Color"], inv.inputs[1])
    nt.links.new(inv.outputs[0], b.inputs["Metallic"])
    b.inputs["Roughness"].default_value = rough
    return m


def enamel(name, color, rough=0.12):
    m, b, nt = _bsdf(name)
    b.inputs["Base Color"].default_value = (*color, 1)
    b.inputs["Roughness"].default_value = rough
    b.inputs["Coat Weight"].default_value = 1.0
    b.inputs["Coat Roughness"].default_value = 0.05
    _noise_rough(nt, b, rough, 0.05, 25)
    return m


def plain(name, color, rough=0.6, metallic=0.0):
    m, b, nt = _bsdf(name)
    b.inputs["Base Color"].default_value = (*color, 1)
    b.inputs["Roughness"].default_value = rough
    b.inputs["Metallic"].default_value = metallic
    return m


def glass(name, tint=(1, 0.95, 0.85), rough=0.02):
    m, b, nt = _bsdf(name)
    b.inputs["Base Color"].default_value = (*tint, 1)
    b.inputs["Transmission Weight"].default_value = 1.0
    b.inputs["Roughness"].default_value = rough
    b.inputs["IOR"].default_value = 1.45
    return m


def emission(name, color, strength=8.0):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree
    nt.nodes.clear()
    out = nt.nodes.new("ShaderNodeOutputMaterial")
    em = nt.nodes.new("ShaderNodeEmission")
    em.inputs["Color"].default_value = (*color, 1)
    em.inputs["Strength"].default_value = strength
    nt.links.new(em.outputs[0], out.inputs[0])
    return m


def molten(name, strength=10.0, crust=0.45, scale=5.0):
    strength = strength * 0.22  # bright emission clips to white; keep it orange
    """Glowing molten metal with a darker cooling crust in noise patches."""
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree
    nt.nodes.clear()
    out = nt.nodes.new("ShaderNodeOutputMaterial")
    em = nt.nodes.new("ShaderNodeEmission")
    bs = nt.nodes.new("ShaderNodeBsdfPrincipled")
    bs.inputs["Base Color"].default_value = (0.04, 0.018, 0.01, 1)
    bs.inputs["Roughness"].default_value = 0.55
    bs.inputs["Metallic"].default_value = 0.6
    tex = nt.nodes.new("ShaderNodeTexNoise")
    tex.inputs["Scale"].default_value = scale
    tex.inputs["Detail"].default_value = 12
    tex.inputs["Distortion"].default_value = 0.6
    heat = nt.nodes.new("ShaderNodeValToRGB")
    heat.color_ramp.elements[0].color = (0.85, 0.04, 0.0, 1)
    heat.color_ramp.elements[1].color = (1.0, 0.38, 0.03, 1)
    heat.color_ramp.elements[0].position = 0.3
    heat.color_ramp.elements[1].position = 0.75
    nt.links.new(tex.outputs["Fac"], heat.inputs["Fac"])
    nt.links.new(heat.outputs["Color"], em.inputs["Color"])
    em.inputs["Strength"].default_value = strength
    mask = nt.nodes.new("ShaderNodeValToRGB")
    mask.color_ramp.elements[0].position = crust
    mask.color_ramp.elements[1].position = crust + 0.06
    nt.links.new(tex.outputs["Fac"], mask.inputs["Fac"])
    mixs = nt.nodes.new("ShaderNodeMixShader")
    nt.links.new(mask.outputs["Color"], mixs.inputs[0])
    nt.links.new(bs.outputs[0], mixs.inputs[1])
    nt.links.new(em.outputs[0], mixs.inputs[2])
    nt.links.new(mixs.outputs[0], out.inputs[0])
    return m


# ---------------- objects ----------------
def assign(ob, mat):
    ob.data.materials.clear()
    ob.data.materials.append(mat)
    return ob


def smooth(ob, angle=40):
    for p in ob.data.polygons:
        p.use_smooth = True
    try:
        bpy.context.view_layer.objects.active = ob
        bpy.ops.object.shade_smooth_by_angle(angle=math.radians(angle))
    except Exception:
        pass
    return ob


def bevel(ob, width=0.03, segments=3, limit="ANGLE"):
    mod = ob.modifiers.new("Bevel", "BEVEL")
    mod.width = width
    mod.segments = segments
    mod.limit_method = limit
    mod.harden_normals = False
    return ob


def subsurf(ob, levels=2):
    mod = ob.modifiers.new("Sub", "SUBSURF")
    mod.levels = levels
    mod.render_levels = levels
    return ob


def _add(op, mat=None, **kw):
    op(**kw)
    ob = bpy.context.active_object
    if mat:
        assign(ob, mat)
    return ob


def cyl(r, depth, loc=(0, 0, 0), rot=(0, 0, 0), mat=None, verts=64):
    return smooth(_add(bpy.ops.mesh.primitive_cylinder_add, mat, radius=r, depth=depth, location=loc, rotation=rot, vertices=verts))


def cone(r1, r2, depth, loc=(0, 0, 0), rot=(0, 0, 0), mat=None, verts=64):
    return smooth(_add(bpy.ops.mesh.primitive_cone_add, mat, radius1=r1, radius2=r2, depth=depth, location=loc, rotation=rot, vertices=verts))


def sphere(r, loc=(0, 0, 0), scale=(1, 1, 1), mat=None):
    ob = smooth(_add(bpy.ops.mesh.primitive_uv_sphere_add, mat, radius=r, location=loc, segments=48, ring_count=24))
    ob.scale = scale
    return ob


def box(size, loc=(0, 0, 0), rot=(0, 0, 0), mat=None):
    ob = _add(bpy.ops.mesh.primitive_cube_add, mat, size=1, location=loc, rotation=rot)
    ob.scale = size
    bpy.ops.object.transform_apply(scale=True)
    return ob


def torus(R, r, loc=(0, 0, 0), rot=(0, 0, 0), mat=None):
    return smooth(_add(bpy.ops.mesh.primitive_torus_add, mat, major_radius=R, minor_radius=r, location=loc, rotation=rot, major_segments=96, minor_segments=24))


def gear(radius, thickness, teeth, tooth_depth=0.18, hole=0.25, spokes=0, loc=(0, 0, 0), rot=(0, 0, 0), mat=None, bev=0.02):
    """Spur gear built from a toothed outline, extruded, with optional spoke cut-outs (as a ring + spokes)."""
    bm = bmesh.new()
    pts = []
    n = teeth * 4
    for i in range(n):
        a = 2 * math.pi * i / n
        phase = i % 4
        rr = radius if phase in (1, 2) else radius - tooth_depth
        # taper the tooth tips a touch
        da = (math.pi / n) * (0.25 if phase in (1, 2) else -0.25) * (1 if phase in (1, 3) else -1)
        pts.append((rr * math.cos(a + da), rr * math.sin(a + da)))
    verts = [bm.verts.new((x, y, -thickness / 2)) for x, y in pts]
    face = bm.faces.new(verts)
    ext = bmesh.ops.extrude_face_region(bm, geom=[face])
    for v in [e for e in ext["geom"] if isinstance(e, bmesh.types.BMVert)]:
        v.co.z += thickness
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    me = bpy.data.meshes.new("gear")
    bm.to_mesh(me)
    ob = bpy.data.objects.new("gear", me)
    bpy.context.scene.collection.objects.link(ob)
    bpy.context.view_layer.objects.active = ob
    ob.select_set(True)
    if hole:
        cut = cyl(hole, thickness * 3, mat=None)
        bool_cut(ob, cut)
    if spokes:
        inner = radius - tooth_depth - radius * 0.14
        for k in range(spokes):
            a0 = 2 * math.pi * k / spokes
            # window between spokes: a fat wedge-ish cylinder
            wr = inner * 0.33
            c = (inner * 0.58 * math.cos(a0 + math.pi / spokes), inner * 0.58 * math.sin(a0 + math.pi / spokes), 0)
            w = cyl(wr, thickness * 3, loc=c)
            bool_cut(ob, w)
    if bev:
        bevel(ob, bev, 3)
    ob.location = loc
    ob.rotation_euler = rot
    if mat:
        assign(ob, mat)
    smooth(ob, 30)
    return ob


def slab(pts, depth, loc=(0, 0, 0), rot=(0, 0, 0), mat=None, bev=0.1, seg=6):
    """Extrude a closed 2D outline (XY points) to a slab, with a rounded bevel for a pillowy look."""
    bm = bmesh.new()
    verts = [bm.verts.new((x, y, -depth / 2)) for x, y in pts]
    face = bm.faces.new(verts)
    ext = bmesh.ops.extrude_face_region(bm, geom=[face])
    for v in [e for e in ext["geom"] if isinstance(e, bmesh.types.BMVert)]:
        v.co.z += depth
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    me = bpy.data.meshes.new("slab")
    bm.to_mesh(me)
    ob = bpy.data.objects.new("slab", me)
    bpy.context.scene.collection.objects.link(ob)
    if bev:
        m = bevel(ob, bev, seg)
        m.modifiers["Bevel"].profile = 0.5
    ob.location = loc
    ob.rotation_euler = rot
    if mat:
        assign(ob, mat)
    smooth(ob, 60)
    return ob


def pillow(pts, height, loc=(0, 0, 0), rot=(0, 0, 0), mat=None, res=90, falloff=None):
    """Inflated cap over a closed 2D outline: a grid whose height rises from 0 at the edge (sqrt profile).
    Laid on a slab's front face, its jagged rim sits at height 0 so it disappears into the slab."""
    xs = [p[0] for p in pts]
    ys = [p[1] for p in pts]
    x0, x1, y0, y1 = min(xs), max(xs), min(ys), max(ys)
    falloff = falloff or 0.45 * min(x1 - x0, y1 - y0)
    n = len(pts)

    def inside(x, y):
        c = False
        for i in range(n):
            ax, ay = pts[i]
            bx, by = pts[(i + 1) % n]
            if (ay > y) != (by > y) and x < (bx - ax) * (y - ay) / (by - ay + 1e-12) + ax:
                c = not c
        return c

    def edge_dist(x, y):
        best = 1e9
        for i in range(n):
            ax, ay = pts[i]
            bx, by = pts[(i + 1) % n]
            dx, dy = bx - ax, by - ay
            t = max(0, min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy + 1e-12)))
            best = min(best, math.hypot(x - ax - t * dx, y - ay - t * dy))
        return best

    bm = bmesh.new()
    step = max(x1 - x0, y1 - y0) / res
    grid = {}
    nx, ny = int((x1 - x0) / step) + 2, int((y1 - y0) / step) + 2
    for i in range(nx):
        for j in range(ny):
            x, y = x0 + i * step, y0 + j * step
            if inside(x, y):
                d = min(1.0, edge_dist(x, y) / falloff)
                grid[(i, j)] = bm.verts.new((x, y, height * math.sqrt(d * (2 - d))))
    for (i, j), v in grid.items():
        q = [grid.get(k) for k in ((i, j), (i + 1, j), (i + 1, j + 1), (i, j + 1))]
        if all(q):
            bm.faces.new(q)
    me = bpy.data.meshes.new("pillow")
    bm.to_mesh(me)
    ob = bpy.data.objects.new("pillow", me)
    bpy.context.scene.collection.objects.link(ob)
    ob.location = loc
    ob.rotation_euler = rot
    if mat:
        assign(ob, mat)
    for p in ob.data.polygons:
        p.use_smooth = True
    return ob


def tube(points, radius, radii=None, mat=None):
    """Smooth tube along a poly path in world space; radii scales the thickness per point (for tapering)."""
    cu = bpy.data.curves.new("tube", "CURVE")
    cu.dimensions = "3D"
    cu.bevel_depth = radius
    cu.bevel_resolution = 6
    cu.use_fill_caps = True
    sp = cu.splines.new("NURBS")
    sp.points.add(len(points) - 1)
    for i, p in enumerate(points):
        sp.points[i].co = (*p, 1)
        sp.points[i].radius = radii[i] if radii else 1.0
    sp.use_endpoint_u = True
    sp.order_u = 3
    ob = bpy.data.objects.new("tube", cu)
    bpy.context.scene.collection.objects.link(ob)
    if mat:
        ob.data.materials.append(mat)
    return ob


def heart_outline(size=1.0, n=96):
    pts = []
    for i in range(n):
        t = 2 * math.pi * i / n
        x = 16 * math.sin(t) ** 3
        y = 13 * math.cos(t) - 5 * math.cos(2 * t) - 2 * math.cos(3 * t) - math.cos(4 * t)
        pts.append((x * size / 16, (y + 2) * size / 16))
    # drop the duplicate cusp points that make bmesh faces degenerate
    out = []
    for p in pts:
        if not out or (abs(p[0] - out[-1][0]) + abs(p[1] - out[-1][1])) > 1e-4:
            out.append(p)
    return out


def bool_cut(ob, cutter, op="DIFFERENCE"):
    mod = ob.modifiers.new("Bool", "BOOLEAN")
    mod.operation = op
    mod.object = cutter
    mod.solver = "EXACT"
    bpy.context.view_layer.objects.active = ob
    bpy.ops.object.modifier_apply(modifier=mod.name)
    bpy.data.objects.remove(cutter, do_unlink=True)
    return ob


def text3d(body, size=1.0, extrude=0.12, bevel_depth=0.03, loc=(0, 0, 0), rot=(math.pi / 2, 0, 0), mat=None, font=None, spacing=1.0):
    cu = bpy.data.curves.new("txt", "FONT")
    cu.body = body
    cu.size = size
    cu.extrude = extrude
    cu.bevel_depth = bevel_depth
    cu.bevel_resolution = 3
    cu.align_x = "CENTER"
    cu.align_y = "CENTER"
    cu.space_character = spacing
    if font:
        cu.font = bpy.data.fonts.load(font)
    ob = bpy.data.objects.new("txt", cu)
    bpy.context.scene.collection.objects.link(ob)
    ob.location = loc
    ob.rotation_euler = rot
    if mat:
        cu.materials.append(mat)
    return ob


def ring_of(fn, n, radius, z=0.0, plane="XZ", start=0.0):
    """Place n copies made by fn(loc) around a circle."""
    obs = []
    for i in range(n):
        a = start + 2 * math.pi * i / n
        if plane == "XZ":
            loc = (radius * math.cos(a), z, radius * math.sin(a))
        else:
            loc = (radius * math.cos(a), radius * math.sin(a), z)
        obs.append(fn(loc))
    return obs
