import bpy, math, os, sys
from mathutils import Vector
episode=sys.argv[-1] if '--' in sys.argv else 'at'
words=['cat','mat','hat','rat','sat'] if episode=='at' else ['cap','cape','kit','kite','hop','hope','cub','cube']
bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False)
def material(n,c):
 m=bpy.data.materials.new(n);m.diffuse_color=(*c,1);return m
purple=material('Purple',(.35,.12,.8));gold=material('Gold',(1,.55,.08));white=material('White',(1,.95,.8));dark=material('Eyes',(.03,.02,.05));green=material('Garden',(.2,.65,.32));pink=material('Pink',(.95,.22,.4))
def ball(n,p,s,m):
 bpy.ops.mesh.primitive_uv_sphere_add(segments=24,ring_count=12,location=p);o=bpy.context.object;o.name=n;o.scale=s;o.data.materials.append(m)
 for f in o.data.polygons:f.use_smooth=True
 return o
def box(n,p,s,m):
 bpy.ops.mesh.primitive_cube_add(size=1,location=p);o=bpy.context.object;o.name=n;o.scale=s;o.data.materials.append(m);return o
box('Garden',(0,0,-.15),(25,25,.3),green)
for x in [-5,-3,3,5]:
 ball('Tree',(x,3,1.5),(.8,.8,1.5),green)
body=ball('Reading friend',(0,0,.8),(.6,.45,.7),gold)
head=ball('Head',(0,-.1,1.65),(.65,.5,.55),gold)
for x in [-.28,.28]:
 ball('Eye',(x,-.53,1.75),(.12,.07,.16),dark)
 ball('Cheek',(x,-.53,1.48),(.12,.06,.07),pink)
 bpy.ops.mesh.primitive_cone_add(vertices=24,radius1=.26,depth=.55,location=(x*1.6,0,2.17));bpy.context.object.data.materials.append(gold)
ball('Nose',(0,-.62,1.57),(.09,.06,.07),pink)
box('Mat',(0,0,.025),(2.5,1.8,.05),purple)
def aim(o,p):o.rotation_euler=(Vector(p)-o.location).to_track_quat('-Z','Y').to_euler()
bpy.ops.object.camera_add(location=(0,-9,3.1));cam=bpy.context.object;aim(cam,(0,0,1.4));cam.data.type='ORTHO';cam.data.ortho_scale=7.5
s=bpy.context.scene;s.camera=cam;s.world.color=(.45,.45,.45)
for p,e in [((2,-4,6),1000),((-3,1,5),800)]:
 bpy.ops.object.light_add(type='AREA',location=p);o=bpy.context.object;o.data.energy=e;o.data.size=5;aim(o,(0,0,1))
for j,w in enumerate(words):
 bpy.ops.object.text_add(location=(0,-.5,3.1),rotation=(math.pi/2,0,0));o=bpy.context.object;o.data.body=w;o.data.align_x='CENTER';o.data.size=.85;o.data.extrude=.035;o.data.materials.append(white)
 start=j*72+1;end=(j+1)*72
 for f,v in [(1,True),(max(1,start-1),True),(start,False),(end,False),(end+1,True)]:
  o.hide_render=v;o.keyframe_insert(data_path='hide_render',frame=f)
 for f,z in [(start,1.65),(start+30,1.8),(end,1.65)]:
  head.location.z=z;head.keyframe_insert(data_path='location',frame=f)
engines=bpy.types.RenderSettings.bl_rna.properties['engine'].enum_items.keys()
s.render.engine='BLENDER_EEVEE_NEXT' if 'BLENDER_EEVEE_NEXT' in engines else 'BLENDER_EEVEE'
s.render.resolution_x=960;s.render.resolution_y=540;s.render.resolution_percentage=100;s.render.fps=12;s.frame_start=1;s.frame_end=len(words)*72
s.render.image_settings.file_format='PNG';os.makedirs('frames-'+episode,exist_ok=True);s.render.filepath=os.path.abspath('frames-'+episode+'/frame')
bpy.ops.render.render(animation=True)
