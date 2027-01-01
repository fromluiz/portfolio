"""Render with Blender's Python module (bpy 4.5). python model.py switch|pressed|metal [width] [samples]"""
import math
import sys
from pathlib import Path

import bpy
from mathutils import Vector

mode = sys.argv[1]
# Separate the three real pieces, keeping the camera on their midpoint.
spread = float(sys.argv[4]) if len(sys.argv) > 4 else 0
metal = mode == 'metal'
width = int(sys.argv[2]) if len(sys.argv) > 2 else 1200
samples = int(sys.argv[3]) if len(sys.argv) > 3 else 32
bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
scene.render.engine = 'CYCLES'
scene.cycles.samples = samples
scene.cycles.use_denoising = True
scene.cycles.max_bounces = 6
scene.render.resolution_x = scene.render.resolution_y = width
scene.render.threads_mode = 'FIXED'
scene.render.threads = 6
scene.render.film_transparent = True
scene.render.image_settings.file_format = 'PNG'
scene.render.image_settings.color_mode = 'RGBA'
scene.render.filepath = str(Path.cwd() / (mode + '.png'))
scene.view_settings.view_transform = 'AgX'
scene.view_settings.look = 'AgX - High Contrast'
scene.world = bpy.data.worlds.new("Studio")
scene.world.color = (.008,.009,.012) if metal else (.33,.35,.37)


def material(name, color, rough=.35, metallic=0., grain=0., glow=0.):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    nodes = m.node_tree.nodes
    surface = nodes.get('Principled BSDF')
    surface.inputs['Base Color'].default_value = (*color, 1)
    surface.inputs['Roughness'].default_value = rough
    surface.inputs['Metallic'].default_value = metallic
    if glow:
        surface.inputs['Emission Color'].default_value = (*color, 1)
        surface.inputs['Emission Strength'].default_value = glow
    if grain:
        texture = nodes.new('ShaderNodeTexNoise')
        texture.inputs['Scale'].default_value = 310.
        texture.inputs['Detail'].default_value = 2.
        bump = nodes.new('ShaderNodeBump')
        bump.inputs['Strength'].default_value = grain
        bump.inputs['Distance'].default_value = .012
        m.node_tree.links.new(texture.outputs['Fac'], bump.inputs['Height'])
        m.node_tree.links.new(bump.outputs['Normal'], surface.inputs['Normal'])
    return m


def finish(obj, material, bevel=0):
    obj.data.materials.append(material)
    if bevel:
        mod = obj.modifiers.new('Machined edges', 'BEVEL')
        mod.width = bevel
        mod.segments = 8
        mod.harden_normals = True
    for polygon in obj.data.polygons:
        polygon.use_smooth = True
    obj.modifiers.new('Face normals', 'WEIGHTED_NORMAL')
    return obj


def cylinder(pos, radius, depth, material, bevel=0):
    bpy.ops.mesh.primitive_cylinder_add(vertices=64, radius=radius, depth=depth, location=pos)
    return finish(bpy.context.object, material, bevel)


def prism(points, center, depth, material, bevel=0):
    # Input outline is counterclockwise in the xy plane.
    mesh = bpy.data.meshes.new(material.name)
    n = len(points)
    verts = [(x,y,z) for z in (-depth/2, depth/2) for x,y in points]
    faces = [list(reversed(range(n))), list(range(n,2*n))]
    faces.extend((i, (i+1)%n, (i+1)%n+n, i+n) for i in range(n))
    mesh.from_pydata(verts, [], faces)
    obj = bpy.data.objects.new(material.name, mesh)
    scene.collection.objects.link(obj)
    obj.location = center
    return finish(obj, material, bevel)


def panel(x, y, z, w, h, depth, radius, material, bevel=0):
    points = []
    for side,(sx,sy) in enumerate([(1,1),(-1,1),(-1,-1),(1,-1)]):
        for j in range(13):
            a = (side + j/12)*math.pi/2
            points.append((sx*(w/2-radius)+radius*math.cos(a), sy*(h/2-radius)+radius*math.sin(a)))
    return prism(points,(x,y,z),depth,material,bevel)


def spiral(size, y, z, thickness, material, bevel=0):
    # Trace the outside boundary of the two joined paths in Luiz's SVG.
    path = [(4,4),(60,4),(60,45),(19,45),(19,19),(45,19),(45,31),
            (36,31),(36,28),(28,28),(28,36),(51,36),(51,13),(13,13),
            (13,51),(45,51),(45,60),(4,60)]
    return prism([((x-32)*size/56,(32-y0)*size/56) for x,y0 in reversed(path)],
                 (0,y,z),thickness,material,bevel)


def aim(obj, point):
    obj.rotation_euler = (Vector(point)-obj.location).to_track_quat('-Z','Y').to_euler()


def softbox(pos, power, w, h, color=(1,1,1), target=(0,0,.5)):
    bpy.ops.object.light_add(type='AREA', location=pos)
    lamp = bpy.context.object
    lamp.data.shape = 'RECTANGLE'
    lamp.data.size = w
    lamp.data.size_y = h
    lamp.data.energy = power
    lamp.data.color = color
    aim(lamp, target)


def instrument():
    ivory = material("Porcelain ABS",(.73,.705,.635),.44,grain=.15)
    edge = material("Flax ABS",(.48,.46,.39),.52,grain=.12)
    charcoal = material("Graphite",(.036,.033,.031),.37,grain=.11)
    rubber = material("Rubber",(.007,.006,.005),.74)
    black = material("Ink",(.014,.012,.011),.61)
    red = material("Vermilion cap",(.69,.037,.0006),.36,grain=.22)
    hot = material("LED",(1,.07,.002),.19,glow=12 if mode=='pressed' else .45)
    steel = material("Brushed steel",(.39,.38,.35),.26,.9)
    white = material("Warm white",(.98,.945,.84),.4)
    for x in (-1.35,1.35):
        for y in (-1.39,1.39):
            cylinder((x,y,.08),.24,.16,rubber,.03)
    panel(0,0,.22,3.8,3.94,.27,.39,charcoal,.065)
    panel(0,0,.41,4,4.14,.28,.42,edge,.055)
    panel(0,0,.565,3.95,4.09,.1,.414,charcoal,.015)
    panel(0,0,.94,4,4.14,.7,.42,ivory,.086)
    for side in (-1,1):
        for i in range(12):
            slot = panel(side*2,-.67+i*.12,.91,.34,.052,.022,.025,edge,.008)
            slot.rotation_euler.y = math.pi/2
            slot = panel(side*2.002,-.67+i*.12,.913,.304,.041,.023,.02,black,.006)
            slot.rotation_euler.y = math.pi/2
    for x in (-1.67,1.67):
        for y in (-1.74,1.74):
            cylinder((x,y,1.29),.105,.01,edge,.004)
            cylinder((x,y,1.295),.089,.01,rubber,.004)
            cylinder((x,y,1.302),.078,.027,steel,.01)
            for i in range(2):
                slot = panel(x,y,1.316,.099,.022,.003,.009,rubber)
                slot.rotation_euler.z = x*y*.95 + math.pi*i/2
    # Inset switch surround and two stepped seals.
    y = -.25
    panel(0,y,1.29,2.965,2.965,.058,.465,edge,.026)
    panel(0,y,1.317,2.895,2.895,.12,.438,charcoal,.048)
    panel(0,y,1.374,2.66,2.66,.08,.351,rubber,.028)
    lift = .0 if mode=='pressed' else .257
    panel(0,y,1.38+lift/2,2.419,2.419,.12+lift,.315,black,.035)
    panel(0,y,1.425+lift,2.34,2.34,.32,.294,red,.106)
    spiral(1.14,y,1.586+lift,.004,white)
    for row in (-1,0,1):
        for i in range(10):
            x = .015+i*.128
            cylinder((x,1.501+row*.119,1.291),.048,.008,edge,.002)
            cylinder((x,1.501+row*.119,1.296),.036,.005,black,.002)
    cylinder((-1.16,1.501,1.296),.116,.036,charcoal,.012)
    cylinder((-1.16,1.501,1.322),.083,.044,hot,.021)
    bpy.ops.object.text_add(location=(-.94,1.42,1.292))
    txt = bpy.context.object
    txt.data.body = "HOLD"
    txt.data.size = .222
    txt.data.space_character = 1.13
    txt.data.materials.append(black)
    softbox((-4,-3,8),495,5,4,(1,.96,.9))
    softbox((2,5,5),315,4,2,(1,.98,.955))
    softbox((6,-2,3),58,2,4,(.85,.94,1))


def sculpture():
    alloy = material("Platinum",(.64,.66,.68),.205,1.,.04)
    core = material("Amber acrylic",(1,.085,.003),.21,.2,glow=1.8)
    base = material("Smoked steel",(.2,.21,.23),.23,1.,.055)
    spiral(5,0,.56+spread*1.52,.87,alloy,.107)
    spiral(5,0,.043,.178,core,.045)
    spiral(5,0,-.238-spread*1.52,.4,base,.065)
    softbox((-4,1,5),690,1,9,(.86,.92,1))
    softbox((-2,6,6),900,8,2,(.94,.97,1))
    softbox((4,3,1),480,2,5,(.77,.88,1))
    softbox((4,-3,-1),195,.3,4,(1,.3,.11))
    softbox((-5,-5,2),450,.5,7)
    softbox((0,-7,-3),210,8,.35,(.95,.99,1))


bpy.ops.object.camera_add(location=(-6,-9,12) if metal else (5,-10,14))
scene.camera = bpy.context.object
scene.camera.data.type = 'ORTHO'
scene.camera.data.ortho_scale = (7.6+spread*1.3) if metal else 6
aim(scene.camera,(0,0,.15 if metal else .78))
if metal:
    sculpture()
else:
    instrument()
bpy.ops.render.render(write_still=True)
