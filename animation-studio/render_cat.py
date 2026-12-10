import bpy, math, os
from mathutils import Vector
bpy.ops.object.select_all(action='SELECT')
bpy.ops.object.delete(use_global=False)
def mat(name,c):
 m=bpy.data.materials.new(name);m.diffuse_color=(*c,1);return m
orange=mat('Ginger',(.95,.32,.07)); cream=mat('Cream',(1,.82,.56)); black=mat('Eyes',(.035,.025,.02)); pink=mat('Pink',(.9,.25,.35)); green=mat('Grass',(.23,.65,.16)); blue=mat('Mat',(.12,.36,.85)); red=mat('Hat',(.8,.08,.12))
def sphere(name,loc,scale,material,parent=None):
 bpy.ops.mesh.primitive_uv_sphere_add(segments=32,ring_count=16,location=loc)
 o=bpy.context.object;o.name=name;o.scale=scale;o.data.materials.append(material)
 for p in o.data.polygons:p.use_smooth=True
 if parent:o.parent=parent
 return o
def cube(name,loc,scale,material):
 bpy.ops.mesh.primitive_cube_add(size=1,location=loc);o=bpy.context.object;o.name=name;o.scale=scale;o.data.materials.append(material);return o
bpy.ops.object.empty_add();cat=bpy.context.object;cat.name='Milo'
sphere('Body',(0,0,.65),(.48,.36,.52),orange,cat)
sphere('Head',(0,-.08,1.3),(.48,.39,.43),orange,cat)
for x in [-.31,.31]:
 bpy.ops.mesh.primitive_cone_add(vertices=32,radius1=.23,depth=.48,location=(x,-.05,1.72));o=bpy.context.object;o.data.materials.append(orange);o.parent=cat
 sphere('Eye',(x*.65,-.42,1.38),(.095,.05,.13),black,cat)
 sphere('Muzzle',(x*.35,-.43,1.17),(.17,.09,.12),cream,cat)
 sphere('Paw',(x,-.13,.22),(.19,.23,.18),cream,cat)
sphere('Nose',(0,-.52,1.25),(.08,.045,.06),pink,cat)
tail=sphere('Tail',(.55,.15,.65),(.13,.13,.65),orange,cat);tail.rotation_euler.y=.7
cube('Lawn',(0,0,-.12),(30,30,.2),green)
cube('Reading mat',(0,0,.025),(2.8,2,.06),blue)
sphere('Hat brim',(2,0,.12),(.65,.5,.08),red)
sphere('Hat crown',(2,0,.4),(.38,.34,.35),red)
for x in [-5,-3,3,5]:
 cube('Trunk',(x,3,.8),(.25,.25,1.6),mat('Bark',(.35,.17,.06)))
 sphere('Tree',(x,3,2),(.9,.9,1.1),green)
def aim(o,p):o.rotation_euler=(Vector(p)-o.location).to_track_quat('-Z','Y').to_euler()
bpy.ops.object.camera_add(location=(4,-8,3.6));cam=bpy.context.object;aim(cam,(0,0,1));cam.data.lens=43
s=bpy.context.scene;s.camera=cam
for loc,power,size in [((2,-4,6),1100,5),((-4,1,5),850,4)]:
 bpy.ops.object.light_add(type='AREA',location=loc);o=bpy.context.object;o.data.energy=power;o.data.shape='DISK';o.data.size=size;aim(o,(0,0,1))
s.world.color=(.35,.35,.35)
for f,x,z in [(1,-2,0),(24,-1,.2),(48,0,0),(72,0,.12),(96,0,0),(120,1,.2),(144,1.5,0),(168,0,0),(192,0,0),(216,0,.15),(240,0,0)]:
 cat.location=(x,0,z);cat.keyframe_insert(data_path='location',frame=f)
 tail.rotation_euler.y=.5+.25*math.sin(f);tail.keyframe_insert(data_path='rotation_euler',frame=f)
s.render.engine='CYCLES';s.cycles.samples=8;s.cycles.use_denoising=True
s.render.resolution_x=1280;s.render.resolution_y=720;s.render.resolution_percentage=100;s.render.fps=24;s.frame_start=1;s.frame_end=240
s.render.image_settings.file_format='PNG';s.render.filepath=os.path.abspath('frames/frame')
os.makedirs('frames',exist_ok=True)
bpy.ops.wm.save_as_mainfile(filepath=os.path.abspath('little-cat.blend'))
bpy.ops.render.render(animation=True)
