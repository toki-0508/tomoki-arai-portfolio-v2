"""Render the portfolio cover from the original desk .blend without saving changes.
Usage: blender -b desk.blend -P scripts/art/render-workbench.py -- output.webp
Run from the repository root. No external textures or add-ons are required.
"""
import sys
from pathlib import Path
import bpy
from mathutils import Vector
from bpy_extras.object_utils import world_to_camera_view

root = Path(__file__).resolve().parents[2]
scene = bpy.context.scene
objects = list(scene.objects)
for obj in objects:
    if obj.type != 'MESH':
        bpy.data.objects.remove(obj, do_unlink=True)

def finish(name, color, metal=0, roughness=.4):
    material = bpy.data.materials.new(name)
    material.use_nodes = True
    shader = material.node_tree.nodes.get("Principled BSDF")
    shader.inputs['Base Color'].default_value = (*color, 1)
    shader.inputs['Metallic'].default_value = metal
    shader.inputs['Roughness'].default_value = roughness
    return material

porcelain = finish('Porcelain lacquer', (.83,.87,.88), .18)
silver = finish('Satin aluminium', (.45,.53,.57), .78, .28)
ink = finish('Graphite', (.026,.034,.04), .35)
cyan = finish('Anodised blue', (.008,.28,.66), .42)
slate = finish('Slate fabric', (.046,.112,.17), 0, .85)
frost = finish('Frost keys', (.42,.74,.86), .12)

def dress(obj, material, bevel=0):
    obj.data.materials.clear()
    obj.data.materials.append(material)
    if bevel:
        mod = obj.modifiers.new('Edge highlights','BEVEL')
        mod.width = bevel
        mod.segments = 3
        obj.modifiers.new('Face normals','WEIGHTED_NORMAL')
    return obj

def block(pos, size, material, bevel):
    bpy.ops.mesh.primitive_cube_add(size=1,location=pos)
    obj = bpy.context.object
    obj.dimensions = size
    bpy.ops.object.transform_apply(location=False,rotation=False,scale=True)
    return dress(obj,material,bevel)

for obj in list(scene.objects):
    material = ink if obj.name.startswith('円柱') or obj.name=='立方体' else porcelain if obj.name=='平面' else silver
    dress(obj, material)

# Applied only to the exhibition render: a perforated front and inset side panel.
tower = bpy.data.objects['立方体']
corners = [tower.matrix_world @ Vector(p) for p in tower.bound_box]
front, side, top = max(p.x for p in corners), min(p.y for p in corners), max(p.z for p in corners)
block((front+.001,.54,.24),(.004,.27,.408),silver,.002)
for col in range(33):
    block((front+.004,.425+col*.0072,.22),(.003,.0038,.285),ink,.0015)
block((front+.005,.54,top-.055),(.004,.024,.004),cyan,.0015)
block((0,side-.001,.25),(.36,.004,.38),slate,.002)
for x in (-.166,.166):
    for z in (.08,.42):
        block((x,side-.005,z),(.007,.003,.007),silver,.001)

def display(obj, filename, frame_color):
    # The large recessed front quad is distinct from the bezel and rear housing.
    faces = sorted(obj.data.polygons,key=lambda p:-p.area)
    face = next(p for p in faces if 350 < p.area < 405)
    center = obj.matrix_world @ face.center
    normal = (obj.matrix_world.to_quaternion() @ face.normal).normalized()
    up = Vector((0,0,1))
    right = up.cross(normal).normalized()
    up = normal.cross(right).normalized()
    pos = center + normal*.003
    width, height = .452, .244
    corners = [(-1,-1),(1,-1),(1,1),(-1,1)]
    mesh = bpy.data.meshes.new('Display')
    mesh.from_pydata([pos + right*x*width*.5 + up*y*height*.5 for x,y in corners],[],[(0,1,2,3)])
    panel = bpy.data.objects.new('Display',mesh)
    scene.collection.objects.link(panel)
    image = bpy.data.images.load(str(root/'public/images/projects'/filename))
    uv = mesh.uv_layers.new()
    ratio = width / height / (image.size[0]/image.size[1])
    for i,(x,y) in enumerate(corners):
        uv.data[i].uv = (.5+x*max(1,ratio)*.5,.5+y*max(1,1/ratio)*.5)
    material = bpy.data.materials.new('Display light')
    material.use_nodes = True
    nodes, links = material.node_tree.nodes, material.node_tree.links
    texture = nodes.new('ShaderNodeTexImage')
    texture.image = image
    texture.extension = 'CLIP'
    mix = nodes.new('ShaderNodeMixRGB')
    mix.inputs[1].default_value = (*frame_color,1)
    links.new(texture.outputs['Alpha'],mix.inputs[0])
    links.new(texture.outputs['Color'],mix.inputs[2])
    emission = nodes.new('ShaderNodeEmission')
    links.new(mix.outputs[0],emission.inputs[0])
    links.new(emission.outputs[0],nodes.get('Material Output').inputs[0])
    mesh.materials.append(material)
    return pos

app_pos = display(bpy.data.objects['円柱.011'],'mtools.png',(.12,.47,.81))
game_pos = display(bpy.data.objects['円柱.001'],'ai-kata.png',(.12,.47,.81))
# Staging props: a compact keyboard and desk mat, not new portfolio entries.
block((.105,-.16,.031),(.254,.88,.008),slate,.003)
block((.108,-.28,.046),(.119,.365,.025),silver,.008)
for row in range(5):
    for col in range(15):
        if row == 4 and 4 <= col <= 9: continue
        long = row == 4 and col == 3
        block((.065+row*.021,-.44+col*.0228+(.0684 if long else 0),.063),
              (.018,.152 if long else .0198,.013),
              cyan if (row,col) in [(0,0),(2,14)] else frost if col >= 13 else porcelain,.0027)

# The same mouse GLB used by the interactive viewer.
bpy.ops.import_scene.gltf(filepath=str(root/'public/models/hero.glb'))
mouse_parts = list(bpy.context.selected_objects)
empty = bpy.data.objects.new('Mouse placement',None)
scene.collection.objects.link(empty)
for obj in mouse_parts:
    if obj.parent is None:
        obj.parent = empty
bounds = [obj.matrix_world @ Vector(c) for obj in mouse_parts if obj.type=='MESH' for c in obj.bound_box]
lo, hi = [Vector([fn(p[i] for p in bounds) for i in range(3)]) for fn in (min,max)]
scale = .118 / max(hi-lo)
empty.scale = (scale,)*3
mouse_pos = Vector((.116,.078,.043))
empty.location = mouse_pos - Vector(((hi.x+lo.x)/2,(hi.y+lo.y)/2,lo.z))*scale

def track(obj, target):
    obj.rotation_euler = (Vector(target)-obj.location).to_track_quat('-Z','Y').to_euler()

def softbox(pos, size, power, color):
    bpy.ops.object.light_add(type='AREA',location=pos)
    light = bpy.context.object
    light.data.shape = 'DISK'
    light.data.size = size
    light.data.energy = power
    light.data.color = color
    track(light,(0,0,0))

bpy.ops.mesh.primitive_plane_add(size=100,location=(0,0,-.755))
bpy.context.object.is_shadow_catcher = True
softbox((1.3,-2.2,3.6),3.4,220,(.89,.96,1))
softbox((-.9,2.4,2.3),2,170,(.48,.78,1))
softbox((2.3,2.5,.9),1.6,68,(1,.91,.82))
scene.world = bpy.data.worlds.new('Studio daylight')
scene.world.use_nodes = True
scene.world.node_tree.nodes.get('Background').inputs[0].default_value=(.73,.82,.93,1)
scene.world.node_tree.nodes.get('Background').inputs[1].default_value=.65
target = Vector((0,-.01,-.17))
bpy.ops.object.camera_add(location=target+Vector((2.3,-1.34,1.35)))
scene.camera = bpy.context.object
track(scene.camera,target)
scene.camera.data.type='ORTHO'
scene.camera.data.ortho_scale=2.40
scene.render.engine='CYCLES'
scene.cycles.samples=40
scene.cycles.use_denoising=True
scene.render.resolution_x,scene.render.resolution_y=1440,1080
scene.render.resolution_percentage=100
scene.render.film_transparent=True
scene.render.image_settings.file_format='WEBP'
scene.render.image_settings.color_mode='RGBA'
scene.render.image_settings.quality=90
scene.render.filepath=sys.argv[sys.argv.index('--')+1]
bpy.context.view_layer.update()
for label,p in [('app',app_pos),('game',game_pos),('mouse',mouse_pos)]:
    uv=world_to_camera_view(scene,scene.camera,p)
    print(label,'image anchor',round(uv.x,3),round(1-uv.y,3),flush=True)
bpy.ops.render.render(write_still=True)
