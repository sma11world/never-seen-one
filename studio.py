# the photo studio. takes a shape from shape.js and gives it a skin, stuff in the air, and a lens.
# blender --factory-startup -b -P studio.py -- SEED out.png [size] [samples] [skin] [air] [lens]
import bpy,sys,os,json,math,random,time
import numpy as np
from mathutils import Vector as V3
HERE=os.path.dirname(os.path.abspath(__file__))
SKINS=['clay','foil','jelly','fur','moss','frosting','bubble','paint','beads','car']
AIR=['none','bubbles','none','confetti','dust','snow','none']
LOOK=dict(blur=.040,glow=.34,soft=.26,fringe=.005,corners=.24,grain=.011,fog=6.5,haze=.20,dark=.075,mid=.54,light=.95) # the one look. same for every picture, change it here or nowhere
WHERE=['studio']
def deal(l,seed,salt):o=list(l);random.Random(salt+str(seed//len(l))).shuffle(o);return o[seed%len(l)]
a=sys.argv[sys.argv.index('--')+1:];seed=int(a[0]);out=os.path.abspath(a[1]);size=int(a[2]) if len(a)>2 else 1080;spp=int(a[3]) if len(a)>3 else 96
g=lambda i,d:a[i] if len(a)>i and a[i]!='-' else d
MAIN=dict(dessert='#f2a08c',milkyway='#4a3a90',hotsprings='#3fb0b4',newmoon='#3f5560',capitals='#e0785a',storm='#93a08c',lakebed='#3f86a4',bigapple='#b8433a',trafficjam='#a01828',palmbeach='#c8a878',lighthouse='#3a4668')
LOW=('tipped','bed','roll','tub','chair','coat','box','leaving') # these sit on the floor, so no water and no storm
def place(): # every place gets used once before any repeats, and never one the horse would disappear into
    j=json.load(open(f'{HERE}/shapes/{seed}.json'));h=lambda c:[int(c[i:i+2],16)/255 for i in(1,3,5)];n=len(MAIN);b=seed//n;o=list(MAIN);random.Random('place'+str(b)).shuffle(o);left=list(o)
    if j['port']:return 'studio'
    for s_,k,port,c in j['near']:
        if s_//n!=b or port:continue
        dry=lambda p:not(k in LOW and p in('hotsprings','lakebed','rootcanal','milkyway','storm'));fits=lambda p:dry(p) and math.dist(h(MAIN[p]),h(c))>.38
        p=next((p for p in left if fits(p)),None) or next((p for p in left if dry(p)),None) or next(p for p in o if dry(p))
        if s_==seed:return p
        if p in left:left.remove(p)
skin=g(4,deal(SKINS,seed,'skin'));air=g(5,deal(AIR,seed,'air'));where=g(6,'studio');where=place() if where=='any' else where;lens='one';R=random.Random(seed*31+7)
k_=json.load(open(f'{HERE}/shapes/{seed}.json'))['k']
if g(4,None) is None and k_=='veil':skin=['frosting','bubble'][seed%2] # never a beard under a veil
if g(4,None) is None and k_=='nose':skin=['clay','frosting'][seed%2] # thick paint tears the nose
if k_ in('drink','neck','leaving','butt','long') and skin in('car','jelly','foil','clay','bubble') and g(4,None) is None:skin=['fur','moss','paint','frosting','beads'][seed//10%5]
if json.load(open(f'{HERE}/shapes/{seed}.json'))['mood']=='asleep' and skin in('fur','moss','beads','foil') and g(4,None) is None:skin=['frosting','paint'][seed%2] # shut eyes get lost in fuzz
J=json.load(open(f'{HERE}/shapes/{seed}.json'));nv,nf=J['nv'],J['nf'];raw=np.fromfile(f'{HERE}/shapes/{seed}.bin',dtype=np.float32)
P,C,Q,N=[raw[i*nv*4:(i+1)*nv*4].reshape(nv,4) for i in range(4)];F=raw[16*nv:].view(np.uint32).reshape(nf,4).astype(np.int64)
B=lambda p:np.stack([p[:,0],-p[:,2],p[:,1]],1);co=B(P[:,:3]);no=B(N[:,:3]);mid=np.rint(P[:,3]).astype(int);print('SAID',seed,J['text'],'|',skin,air,where)
bpy.ops.wm.read_factory_settings(use_empty=True);sc=bpy.context.scene;sc.render.engine='CYCLES'
try:
    p=bpy.context.preferences.addons['cycles'].preferences;p.compute_device_type='METAL';p.get_devices()
    for d in p.devices:d.use=True
    sc.cycles.device='GPU'
except Exception as e:print('no gpu, slower',e)
hexc=lambda h:tuple((int(h[i:i+2],16)/255)**2.2 for i in(1,3,5))
# faces take the material most of their corners have, and point outwards
fm=np.sort(mid[F],1);fm=np.where(fm[:,1]==fm[:,2],fm[:,1],fm[:,2]);A,Bb,Cc,Dd=[co[F[:,i]] for i in range(4)];fn=np.cross(Cc-A,Dd-Bb);bad=(fn*no[F].sum(1)).sum(1)<0;F[bad]=F[bad][:,::-1]
# iron out the staircase where two materials meet
E_=np.concatenate([F[:,[i,(i+1)%4]] for i in range(4)]);ff=np.tile(np.arange(nf),4);ky=E_.min(1)*nv+E_.max(1);od=np.argsort(ky,kind='stable');ky,E_,ff=ky[od],E_[od],ff[od];s_=np.nonzero(ky[1:]==ky[:-1])[0];s_=s_[fm[ff[s_]]!=fm[ff[s_+1]]];be=E_[s_]
for _ in range(14):
    sm=np.zeros_like(co);ct=np.zeros(nv);np.add.at(sm,be[:,0],co[be[:,1]]);np.add.at(sm,be[:,1],co[be[:,0]]);np.add.at(ct,be[:,0],1);np.add.at(ct,be[:,1],1);ok=ct==2;co[ok]=.5*co[ok]+.5*sm[ok]/2
_h=[int(J['skin'][i:i+2],16)/255 for i in(1,3,5)]
if max(_h)-min(_h)<.13 and min(_h)>.55 and skin in('clay','jelly') and g(4,None) is None:skin=['paint','beads','frosting','fur'][seed%4] # pale and bare looks like a person
class G: # tiny helper for shader wiring
    def __init__(s,name,surf='ShaderNodeBsdfPrincipled'):
        s.m=bpy.data.materials.new(name);s.m.use_nodes=True;s.n=s.m.node_tree.nodes;s.l=s.m.node_tree.links;s.n.clear();s.o=s.n.new('ShaderNodeOutputMaterial');s.b=s.n.new(surf);s.l.new(s.b.outputs[0],s.o.inputs[0]);s.m.displacement_method='BOTH'
    def set(s,**k):
        for a_,v in k.items():
            i=s.b.inputs[a_.replace('_',' ')]
            if hasattr(v,'links'):s.l.new(v,i)
            else:i.default_value=(*v,1) if isinstance(v,tuple) and len(v)==3 and i.type=='RGBA' else v
        return s
    def node(s,t,out_=0,**k):
        n=s.n.new(t)
        for a_,v in k.items():
            if a_.startswith('in'):
                i=n.inputs[int(a_[2:])]
                if hasattr(v,'links'):s.l.new(v,i)
                else:i.default_value=v
            else:setattr(n,a_,v)
        return n.outputs[out_]
    def pos(s):return s.node('ShaderNodeNewGeometry')
    def attr(s,name):return s.node('ShaderNodeAttribute',attribute_name=name)
    def noise(s,scale,detail=4,vec=None,rough=.5):return s.node('ShaderNodeTexNoise',in0=vec or s.pos(),in2=scale,in3=detail,in4=rough)
    def cell(s,scale,feature='F1',vec=None):return s.node('ShaderNodeTexVoronoi',feature=feature,in0=vec or s.pos(),in2=scale)
    def math(s,op,x,y=0.,z=0.):return s.node('ShaderNodeMath',operation=op,in0=x,in1=y,in2=z)
    def rng(s,x,a_,b_,c,d):return s.node('ShaderNodeMapRange',in0=x,in1=a_,in2=b_,in3=c,in4=d)
    def ramp(s,x,stops,interp='LINEAR'):
        n=s.n.new('ShaderNodeValToRGB');r=n.color_ramp;r.interpolation=interp;e=r.elements
        while len(e)<len(stops):e.new(.5)
        for q,(p_,c) in zip(e,stops):q.position=p_;q.color=(*c,1)
        s.l.new(x,n.inputs[0]);return n.outputs[0]
    def mix(s,f,x,y,blend='MIX'):
        n=s.n.new('ShaderNodeMix');n.data_type='RGBA';n.blend_type=blend
        for i,v in((0,f),(6,x),(7,y)):
            if hasattr(v,'links'):s.l.new(v,n.inputs[i])
            else:n.inputs[i].default_value=(*v,1) if isinstance(v,tuple) else v
        return n.outputs[2]
    def disp(s,h,scale,mid_=.5):d=s.node('ShaderNodeDisplacement',in0=h,in1=mid_,in2=s.math('MULTIPLY',s.attr('keep'),scale));s.l.new(d,s.o.inputs[2]);return s
    def bump(s,h,dist,strength=1):s.l.new(s.node('ShaderNodeBump',in0=strength,in1=dist,**{'in%d'%[i.name for i in s.n.new('ShaderNodeBump').inputs].index('Height'):h}),s.b.inputs['Normal']);return s
base=hexc(J['skin']);mul=lambda c,k:tuple(min(1,q*k) for q in c)
def skinmat():
    m=G('skin');c=m.attr('col')
    if skin=='clay': # thumbprints, dents, little tool marks
        w=m.node('ShaderNodeTexWave',wave_type='RINGS',in0=m.pos(),in1=44.,in2=9.,in3=2.,in4=.7);k=m.rng(m.noise(3.6,1),.56,.62,0,1);h=m.math('MULTIPLY_ADD',m.math('MULTIPLY',w,k),.05,m.math('MULTIPLY_ADD',m.noise(3.2,3),.75,m.math('MULTIPLY',m.noise(38,3),.09)))
        return m.set(Base_Color=m.mix(m.rng(m.noise(5,5),.3,.7,0,.30),c,mul(base,.62)),Roughness=.62,Subsurface_Weight=.12,Subsurface_Scale=.05,Coat_Weight=.08).disp(h,.085)
    if skin=='foil':
        h=m.math('ADD',m.cell(5.5,'DISTANCE_TO_EDGE',m.mix(.22,m.pos(),m.node('ShaderNodeTexNoise',1,in0=m.pos(),in2=3.))),m.math('MULTIPLY',m.noise(9,5),.35));return m.set(Base_Color=mul(base,1.5),Metallic=m.rng(m.attr('keep'),.10,.45,.35,1.),Roughness=m.rng(m.attr('keep'),.10,.55,.46,.17)).disp(h,.075,.3)
    if skin=='jelly':
        m.l.new(m.node('ShaderNodeVolumeAbsorption',in0=(*mul(base,1.6),1),in1=1.1),m.o.inputs[1]);return m.set(Base_Color=tuple(q**.35 for q in base),Transmission_Weight=.82,IOR=1.36,Roughness=.07,Subsurface_Weight=.3,Subsurface_Scale=.3,Coat_Weight=1.).disp(m.noise(2.2,2),.05)
    if skin=='bubble':
        d=m.cell(9.5);h=m.math('SQRT',m.math('MAXIMUM',m.math('SUBTRACT',1.,m.math('MULTIPLY',m.math('POWER',d,2.),3.2)),0.));return m.set(Base_Color=c,Roughness=.12,Coat_Weight=1.,Subsurface_Weight=.25,Subsurface_Scale=.06).disp(h,.085,0.)
    if skin=='paint': # oil paint, laid on thick with a dry brush
        v=m.node('ShaderNodeMapping',in0=m.mix(.30,m.pos(),m.node('ShaderNodeTexNoise',1,in0=m.pos(),in2=1.6)),in3=(5.,5.,34.));h=m.noise(1.3,7,v,.62);hue=m.noise(1.5,3,v)
        return m.set(Base_Color=m.ramp(hue,[(.30,mul(base,.35)),(.44,base),(.55,tuple(.5*q+.42 for q in base)),(.63,(.80,.36,.12)),(.72,mul(base,.8))]),Roughness=.30,Coat_Weight=.35).disp(h,.10)
    if skin=='frosting':return m.set(Base_Color=tuple(.45*q+.5 for q in base),Roughness=.38,Subsurface_Weight=.5,Subsurface_Scale=.12,Coat_Weight=.3).disp(m.math('ADD',m.noise(2.4,2),m.math('MULTIPLY',m.noise(14,3),.10)),.13)
    if skin=='car':
        f=m.cell(150);f2=m.node('ShaderNodeTexVoronoi',1,in0=m.pos(),in2=150.);lw=m.node('ShaderNodeLayerWeight',1,in0=.35);return m.set(Base_Color=m.mix(m.rng(f2,.5,.95,0,.35),m.mix(lw,mul(base,.8),tuple(base[i] for i in(2,0,1))),(1.,.95,.85)),Metallic=.75,Roughness=.32,Coat_Weight=1.,Coat_Roughness=.02).bump(f2,.002,.25)
    if skin=='beads':return m.set(Base_Color=mul(base,.7),Roughness=.7)
    if skin=='moss':return m.set(Base_Color=(.13,.24,.03),Roughness=.95).disp(m.noise(5,5),.12)
    return m.set(Base_Color=mul(base,.6),Roughness=.8) # fur sits on this
def hairmat(name,c0,c1,rough=.35):
    h=G(name,'ShaderNodeBsdfHairPrincipled');h.b.parametrization='COLOR';r=h.math('MULTIPLY_ADD',h.node('ShaderNodeHairInfo',[o.name for o in h.n.new('ShaderNodeHairInfo').outputs].index('Random')),.4,h.noise(1.8,3));h.l.new(h.ramp(r,[(.35,c0),(.95,c1)]),h.b.inputs['Color']);h.b.inputs['Roughness'].default_value=rough;return h.m
iris=tuple(J['iris'])
def other(i):
    if i==1: # eyes come straight from the maths, so they stay sharp however close you get
        m=G('eye');q=m.attr('eq');s=m.node('ShaderNodeSeparateXYZ',in0=q);x,y,z=[s.node.outputs[k] for k in range(3)];d=m.math('SQRT',m.math('ADD',m.math('MULTIPLY',x,x),m.math('MULTIPLY',y,y)));u=m.math('DIVIDE',d,m.math('MAXIMUM',z,.01))
        an=m.math('ARCTAN2',y,x);v=m.node('ShaderNodeCombineXYZ',in0=m.math('MULTIPLY',an,7.),in1=m.math('MULTIPLY',u,1.2));fi=m.noise(2.4,4,v);ic=m.mix(m.rng(fi,.35,.68,0,1),mul(iris,.45),tuple(min(1,.07+q*2.6) for q in iris));ic=m.mix(m.rng(u,.80,1.,0,1),ic,mul(iris,.10));ic=m.mix(m.rng(u,.50,.54,1,0),ic,(.002,.002,.003))
        ve=m.math('MULTIPLY',m.rng(m.cell(7,'DISTANCE_TO_EDGE',m.mix(.3,m.pos(),m.node('ShaderNodeTexNoise',1,in0=m.pos(),in2=9.))),0.,.035,1,0),m.rng(u,1.4,2.6,0,.5));w=m.mix(ve,(.80,.77,.70),(.55,.08,.05));return m.set(Base_Color=m.mix(m.rng(u,.98,1.03,1,0),w,ic),Roughness=.12,Coat_Weight=1.,Coat_Roughness=.01,Subsurface_Weight=.06,Subsurface_Scale=.03).m
    s=mid==i;gl=float(np.median(C[s,3])) if s.any() else .2;m=G('m%d'%i);c=m.attr('col');r=max(.07,.78-.75*gl);wear=m.noise(9,7);rough=m.rng(wear,.35,.7,max(.04,r-.08),min(1,r+.16));m.set(Base_Color=m.mix(m.rng(wear,.35,.68,.22,0),c,(.03,.025,.02)),Roughness=rough)
    if i==5:return m.set(Metallic=1.,Base_Color=(.72,.73,.75),Roughness=m.rng(wear,.35,.7,.10,.34)).bump(m.noise(30,4),.002,.3).m
    if i==14:return m.set(Metallic=1.,Base_Color=(.88,.55,.16),Roughness=m.rng(wear,.35,.7,.10,.32)).m
    if i==16:return m.set(Emission_Color=(1.,.35,.03),Emission_Strength=9.).m
    if i==15:return m.set(Subsurface_Weight=.4,Subsurface_Scale=.06,Roughness=.2,Coat_Weight=.7).bump(m.cell(55),.006,.8).m
    if i==3:return m.set(Subsurface_Weight=.3,Subsurface_Scale=.04,Roughness=.18,Coat_Weight=.7).m
    if i in(7,):return m.set(Roughness=.5).bump(m.noise(4,8,m.node('ShaderNodeMapping',in0=m.pos(),in3=(1.,9.,9.))),.03,.6).m
    if i==11:return m.set(Roughness=.33,Coat_Weight=.3).bump(m.noise(3,6,m.node('ShaderNodeMapping',in0=m.pos(),in3=(16.,16.,1.5))),.02,.7).m
    return m.set(Coat_Weight=.5 if gl>.55 else 0.).bump(m.noise(60,4) if gl<.3 else wear,.004,.35).m
def meshobj(name,keep):
    f=F[keep];u,inv=np.unique(f,return_inverse=True);inv=inv.reshape(f.shape);me=bpy.data.meshes.new(name);me.vertices.add(len(u));me.vertices.foreach_set('co',co[u].astype(np.float32).ravel());me.loops.add(f.size);me.loops.foreach_set('vertex_index',inv.astype(np.int32).ravel());me.polygons.add(len(f));me.polygons.foreach_set('loop_start',np.arange(0,f.size,4,dtype=np.int32));me.update(calc_edges=True)
    x=me.attributes.new('col','FLOAT_COLOR','POINT');x.data.foreach_set('color',np.concatenate([np.clip(C[u,:3],0,4),np.ones((len(u),1))],1).astype(np.float32).ravel());x=me.attributes.new('eq','FLOAT_VECTOR','POINT');x.data.foreach_set('vector',Q[u,:3].astype(np.float32).ravel());me.polygons.foreach_set('use_smooth',np.ones(len(f),dtype=bool))
    o=bpy.data.objects.new(name,me);sc.collection.objects.link(o);return o,u
sk,su=meshobj('skin',fm>98);sk.data.materials.append(skinmat().m);hm=fm==11;rest,_=meshobj('things',(fm<=98)&~hm);fr=fm[(fm<=98)&~hm]
if hm.any(): # hair is hair
    ho,hu=meshobj('hair',hm);hc_=tuple(float(q) for q in np.median(C[hu,:3],0));hc_=hc_ if max(hc_)>.22 else [(.78,.60,.30),(.72,.30,.10),(.80,.78,.72),(.40,.62,.58)][seed%4];ho.data.materials.append(G('scalp').set(Base_Color=mul(hc_,.5),Roughness=.7).m);HAIR=(ho,hc_)
else:HAIR=None
ids=sorted(set(fr.tolist()))
for i in ids:rest.data.materials.append(other(i))
rest.data.polygons.foreach_set('material_index',np.searchsorted(ids,fr).astype(np.int32));rest.data.set_sharp_from_angle(angle=math.radians(38))
# ---------- things that grow on it or stick to it. kept off the eyes and mouth
eyes=co[(mid==1)|(mid==3)|(mid==2)|(mid==15)];cov=np.ones(len(su))
if len(eyes):
    from mathutils.kdtree import KDTree
    e=eyes[::max(1,len(eyes)//2500)];kd=KDTree(len(e));[kd.insert(q,i) for i,q in enumerate(e)];kd.balance();cov=np.array([kd.find(q)[2] for q in co[su]])
c_=J['cam'];cd_=np.array([math.sin(c_['yaw']),-math.cos(c_['yaw']),0.])
for hc,hs in J.get('heads',[]): # the front of every head counts as face, so shut eyes and mouths show too
    v_=(co[su]-np.array([hc[0],-hc[2],hc[1]]))/hs;fr_=(v_@cd_)/np.maximum(1e-3,np.linalg.norm(v_,axis=1));near_=np.clip((.95-np.linalg.norm(v_,axis=1))/.2,0,1)*np.clip((fr_-.25)/.4,0,1);cov=np.minimum(cov,.09+.5*(1-near_))
sk.vertex_groups.new(name='len');hz=float(np.median(cov[cov<.6])) if (cov<.6).any() else .2;W=np.clip((cov-.015)/.34,0,1)**1.15;x=sk.data.attributes.new('keep','FLOAT','POINT');x.data.foreach_set('value',np.clip((cov-.01)/.42,.10,1).astype(np.float32));vg=sk.vertex_groups['len']
for k in range(21):
    idx=np.nonzero(np.rint(W*20)==k)[0]
    if len(idx):vg.add(idx.tolist(),k/20,'REPLACE')
area=sum(p_.area for p_ in sk.data.polygons)
def grow(count,length,mat_=None,kids=0,rad=.007,obj=None,scale=.05,rnd=.3,droop=.25,messy=1.,on=None,lift=.55):
    sk=on or globals()['sk'];sk.modifiers.new('g','PARTICLE_SYSTEM');ps=sk.particle_systems[-1];ps.seed=seed+len(sk.particle_systems);s=ps.settings;s.type='HAIR';s.count=int(count);s.hair_length=length;s.emit_from='FACE';s.use_even_distribution=True;s.hair_step=4;s.render_step=4
    if obj:s.render_type='OBJECT';s.instance_object=obj;s.particle_size=scale;s.size_random=rnd;s.use_advanced_hair=True;s.use_rotations=True;s.rotation_mode='NOR';s.phase_factor_random=2.;s.rotation_factor_random=.12;ps.vertex_group_density='len';s.hair_length=1.;return
    sk.data.materials.append(mat_);s.material=len(sk.data.materials);ps.vertex_group_length='' if on else 'len';s.use_advanced_hair=True;s.child_type='INTERPOLATED';s.child_percent=1;s.rendered_child_count=kids;s.child_length=.92;s.child_length_threshold=.35;s.brownian_factor=.03*messy;s.effector_weights.gravity=1
    s.roughness_1=.012*messy;s.roughness_1_size=.25;s.roughness_2=.03*messy;s.roughness_2_size=.35;s.roughness_endpoint=.03*messy;s.clump_factor=.35;s.root_radius=1;s.tip_radius=.2;s.radius_scale=rad;s.normal_factor=length*lift;s.object_align_factor=(0,0,-length*droop)
def small(kind,mats):
    if kind=='ball':bpy.ops.mesh.primitive_uv_sphere_add(segments=20,ring_count=12,radius=1)
    elif kind=='stick':bpy.ops.mesh.primitive_uv_sphere_add(segments=12,ring_count=8,radius=1);bpy.context.object.scale=(.24,.24,1);bpy.ops.object.transform_apply(scale=True)
    elif kind=='flake':bpy.ops.mesh.primitive_plane_add(size=2);bpy.context.object.scale=(.6,1,1);bpy.ops.object.transform_apply(scale=True);w=bpy.context.object.modifiers.new('b','SIMPLE_DEFORM')
    o=bpy.context.object;bpy.ops.object.shade_smooth();o.data.materials.append(mats);o.location=(0,60,-40);return o
def candy(cols,rough=.2,coat=1.):
    m=G('candy');r=m.node('ShaderNodeObjectInfo',[o.name for o in m.n.new('ShaderNodeObjectInfo').outputs].index('Random'));return m.set(Base_Color=m.ramp(r,[(i/len(cols),c) for i,c in enumerate(cols)],'CONSTANT'),Roughness=rough,Coat_Weight=coat).m
POP=[(.85,.05,.08),(.95,.55,.02),(.05,.35,.75),(.9,.88,.8),(.12,.55,.2),(.85,.2,.5)]
if HAIR:ha=sum(p_.area for p_ in HAIR[0].data.polygons);grow(max(300,ha*900),.062,hairmat('hair',mul(HAIR[1],.45),tuple(min(1,q*1.35+.03) for q in HAIR[1]),.28),18,.0065,on=HAIR[0],lift=.75,droop=.42,messy=.5)
if skin=='fur':grow(area*420,.13,hairmat('fur',mul(base,.45),tuple(min(1,.75*q+.12) for q in base)),14,.0075)
if skin=='moss':
    grow(area*300,.075,hairmat('moss',(.03,.07,.008),(.20,.30,.03),.6),14,.007,droop=0,messy=2.2);grow(area*9,.20,hairmat('blade',(.05,.12,.01),(.28,.36,.05),.5),0,.013,droop=.4,messy=2);grow(area*5,1,obj=small('ball',candy([(.9,.88,.8),(.95,.6,.05),(.8,.25,.45)],.5,0)),scale=.028,rnd=.5)
if skin=='frosting':grow(area*170,1,obj=small('stick',candy(POP)),scale=.040,rnd=.2)
if skin=='beads':grow(area*1500,1,obj=small('ball',candy([base,mul(base,.6),tuple(.6*q+.35 for q in base),base,tuple(base[i] for i in(1,2,0)),base],.12)),scale=.021,rnd=.25)
# ---------- room
room=hexc(J['room'][0]);room=tuple(min(.8,q*1.05) for q in room);pr=[(-30,0),(6,0)]+[(6+6*math.sin(q*math.pi/32),6-6*math.cos(q*math.pi/32)) for q in range(1,17)]+[(12,60)];me=bpy.data.meshes.new('room');me.from_pydata([(x,y,z) for y,z in pr for x in(-70,70)],[],[(2*k,2*k+1,2*k+3,2*k+2) for k in range(len(pr)-1)]);w=bpy.data.objects.new('room',me);sc.collection.objects.link(w);me.materials.append(G('room').set(Base_Color=room,Roughness=.85).m);[setattr(q,'use_smooth',True) for q in me.polygons]
# ---------- camera, backed off until it all fits, with the angle v1 picked
c=J['cam'];flip=c.get('flip',1) or 1;yaw,pit=c['yaw'],c['pitch'];dv=V3((math.sin(yaw)*math.cos(pit),-math.cos(yaw)*math.cos(pit),math.sin(pit)));ta=V3((c['ta'][0],-c['ta'][2],c['ta'][1]));dist=c['dist'];fov=c['fov']
wide=1.;wide=max(wide,.72) if J['port'] else wide;fov*=wide;dist*=wide
rt=V3((0,0,1)).cross(dv).normalized();up=dv.cross(rt)
if c.get('fit'):
    pts=co[::7];lim=c['fit']*.92
    for _ in range(12):
        ro=np.array(ta+dv*dist);q=pts-ro;z=-(q@np.array(dv));x=(q@np.array(rt))/z*fov;y=(q@np.array(up))/z*fov;cx,cy=(x.max()+x.min())/2,(y.max()+y.min())/2;ta=ta+(rt*cx+up*cy)*(dist/fov);dist*=max(x.max()-x.min(),y.max()-y.min())/lim
loc=ta+dv*dist;loc.z=max(loc.z,.12);cd=bpy.data.cameras.new('c');cam=bpy.data.objects.new('c',cd);sc.collection.objects.link(cam);sc.camera=cam;cam.location=loc;cam.rotation_euler=(ta-loc).to_track_quat('-Z','Y').to_euler();cd.sensor_width=36;cd.lens=fov*36;cd.clip_end=400
q=eyes if len(eyes) else co;near=min(((V3(p_)-loc).dot(-dv) for p_ in q[::max(1,len(q)//400)]));cd.dof.use_dof=True;cd.dof.focus_distance=max(.3,near+.05);S=2*dist/fov*.5 # half the picture, in world units
cd.dof.aperture_fstop=cd.lens/1000/(LOOK['blur']*S/2);cd.dof.aperture_blades=6
# ---------- light. soft key, cool edge, a card for the shiny stuff to reflect
wd=bpy.data.worlds.new('w');sc.world=wd;wd.use_nodes=True;I=wd.node_tree.nodes['Background'].inputs;I[0].default_value=(.75,.74,.76,1);I[1].default_value={'flash':.10}.get(lens,.30)
def area_(d,sz,power,col,shape=(1,1)):
    q=bpy.data.lights.new('a','AREA');q.shape='RECTANGLE';q.size=sz*shape[0];q.size_y=sz*shape[1];q.energy=power*(S/2)**2;q.color=col;o=bpy.data.objects.new('a',q);p_=ta+(rt*d[0]+up*d[1]+dv*d[2])*(S/2);p_.z=max(p_.z,.4);o.location=p_;o.rotation_euler=(ta-p_).to_track_quat('-Z','Y').to_euler();sc.collection.objects.link(o)
k=S/2
if lens=='flash':area_((.35,.55,dist/k*.96),.22*k,dist**2/k**2*23,(1,.98,.95))
else:area_((-5*flip,5,4),2.4*k,(640 if min(base)>.35 or skin=='frosting' else 900) if lens!='dream' else 800,(1,.94,.86));area_((5*flip,3,-4),2.6*k,520,(.72,.85,1) if lens!='dream' else (1,.55,.72));area_((4.5*flip,.5,4),1.*k,90,(1,1,1),(.6,4));area_((.6*flip,.8,7),3.*k,170,(1,.97,.93))
if where!='studio': # leave the studio. same horse, same look, somewhere he's never been
    for o in [o for o in bpy.data.objects if o.type=='LIGHT' or o.name.startswith('room')]:bpy.data.objects.remove(o)
    from mathutils import Matrix
    flip=1;M4=Matrix.Rotation(-yaw,4,'Z');M4=Matrix.Scale(-1,4,(1,0,0))@M4 if random.Random('side'+str(seed)).random()<.5 else M4;[setattr(o,'matrix_world',M4@o.matrix_world) for o in (sk,rest)+((HAIR[0],) if HAIR else ())];co=co@np.array(M4.to_3x3()).T;eyes=eyes@np.array(M4.to_3x3()).T
    mx=(co[:,0].max()+co[:,0].min())/2;tall=float(co[:,2].max());fov=1.55;S=max(5.4,tall*1.72,(co[:,0].max()-co[:,0].min())*1.62);dist=S*fov;dv=V3((.10,-1,.13)).normalized();rt=V3((0,0,1)).cross(dv).normalized();up=dv.cross(rt);ta=V3((mx+S*R.choice([-.07,.0,.07]),0,S*.40));loc=ta+dv*dist
    cam.location=loc;cam.rotation_euler=(ta-loc).to_track_quat('-Z','Y').to_euler();cd.lens=fov*36;q=eyes if len(eyes) else co;cd.dof.focus_distance=min(((V3(p_)-loc).dot(-dv) for p_ in q[::max(1,len(q)//400)]))+.05;cd.dof.aperture_fstop=cd.lens/1000/(LOOK['blur']*S/2);k=S/2
    exec(open(HERE+'/scenes.py').read());PLACES[where][0]();print('PLACE',PLACES[where][1]);night=where in('milkyway','newmoon')
    area_((-4,5,4.5),2.6*k,(600 if not night else 520),(1,.92,.82) if not night else (.80,.86,1.));area_((5,3.5,-3),2.8*k,430,(.75,.86,1) if not night else (.62,.55,1.));area_((.6,.8,6),3.*k,150,(1,.97,.93))
# ---------- in the air
if where in('storm','trafficjam') and air=='bubbles':air='none'
if air!='none':
    n={'bubbles':46,'confetti':210,'dust':520,'snow':300}[air]
    if air=='bubbles':m=G('bub').set(Base_Color=(1.,1.,1.),Transmission_Weight=1.,IOR=1.02,Roughness=0.,Coat_Weight=1.,Coat_IOR=1.7,Thin_Film_Thickness=420.,Thin_Film_IOR=1.45);o=small('ball',m.m);rs=(.018,.10)
    if air=='confetti':o=small('flake',candy(POP,.35,.3));rs=(.018,.034)
    if air=='dust':o=small('ball',G('d').set(Base_Color=(1.,.93,.8),Emission_Color=(1.,.85,.6),Emission_Strength=.8).m);rs=(.0012,.0032)
    if air=='snow':o=small('ball',G('s').set(Base_Color=(.95,.96,1.),Subsurface_Weight=.6,Roughness=.7).m);rs=(.007,.020)
    face=np.array(ta) if not len(eyes) else eyes.mean(0)
    for i in range(n):
        for _ in range(30):
            z=R.uniform(-1.6,-.10 if where=='studio' else .30);u=R.uniform(-1.15,1.15);v=R.uniform(-1.05,1.15);p_=ta+(rt*u+up*v)*S*(1-z*S/dist)+dv*z*S
            if p_.z>.06 and not(z>-.3 and abs((p_-loc).dot(rt)/(p_-loc).dot(-dv)-(V3(face)-loc).dot(rt)/(V3(face)-loc).dot(-dv))*dist<.34*S and abs((p_-loc).dot(up)/(p_-loc).dot(-dv)-(V3(face)-loc).dot(up)/(V3(face)-loc).dot(-dv))*dist<.32*S):break
        else:continue
        e=bpy.data.objects.new('p',o.data);sc.collection.objects.link(e);e.location=p_;t=R.uniform(*rs)*S*(.6+.6*R.random());e.scale=(t,)*3;e.rotation_euler=[R.uniform(0,6.3) for _ in range(3)]
        for md in o.modifiers:x=e.modifiers.new('b','SIMPLE_DEFORM');x.deform_method='BEND';x.angle=R.uniform(.4,1.6)
sc.render.resolution_x=sc.render.resolution_y=size;sc.cycles.samples=spp;sc.cycles.use_denoising=True;sc.cycles.max_bounces=12;sc.cycles.transmission_bounces=10;sc.cycles.sample_clamp_indirect=6;sc.view_settings.view_transform='AgX'
try:sc.view_settings.look='AgX - Medium High Contrast'
except Exception as e:print(e)
sc.render.filepath=out;t=time.time();bpy.ops.render.render(write_still=True)
hz_=G('depth','ShaderNodeEmission');zd=hz_.node('ShaderNodeCameraData',1);hz_.l.new(hz_.math('DIVIDE',1.,zd),hz_.b.inputs[1]);bpy.context.view_layer.material_override=hz_.m;I[1].default_value=0.;sc.cycles.samples=12;sc.cycles.use_denoising=False;sc.render.image_settings.file_format='OPEN_EXR';sc.render.image_settings.color_depth='32';sc.render.filepath=out+'.exr'
for o in bpy.data.objects:
    if o.type=='LIGHT' or o.name.startswith('p.') or o.name=='p':o.hide_render=True
bpy.ops.render.render(write_still=True);zi=bpy.data.images.load(out+'.exr');zz=np.empty(size*size*4,dtype=np.float32);zi.pixels.foreach_get(zz);zz=1/np.maximum(zz.reshape(size,size,4)[:,:,0],1e-4);os.remove(out+'.exr')
# ---------- the lens itself: glow, colour fringe, dark corners, grain
im=bpy.data.images.load(out);px=np.empty(size*size*4,dtype=np.float32);im.pixels.foreach_get(px);px=px.reshape(size,size,4);rgb=px[:,:,:3]
haze=(1-np.exp(-np.clip(zz-dist-.35*S,0,None)/(LOOK['fog']*S)))[:,:,None]*.82;haze*=np.clip(LOOK['haze']/max(haze.mean(),1e-3),.25,1.5);fc=np.array(globals().get('FOG',room))**.4545*.92;rgb=rgb*(1-haze)+fc*haze
# level it: same darks, same middle, same lights in every picture, before the lens touches it
md=float(np.median(rgb@np.array([.3,.59,.11])));rgb=np.clip(rgb,0,1)**float(np.clip(math.log(LOOK['mid'])/math.log(min(max(md,.05),.95)),.6,1.5));rgb=LOOK['dark']+rgb*(LOOK['light']-LOOK['dark']);Y_=rgb@np.array([.3,.59,.11]);p3,p97=np.percentile(Y_,3),np.percentile(Y_,97);gn=float(np.clip(1+.7*(.50/max(p97-p3,.05)-1),.72,1.3));m0=float(np.median(Y_));yn=m0+(Y_-m0)*gn;rgb=rgb+(yn-Y_)[:,:,None];rgb=np.where(rgb>.80,.80+(rgb-.80)*.55,rgb)
if flip<0:rgb=rgb[:,::-1].copy()
def blur(x,s):
    f=np.exp(-2*(np.pi*s)**2*(np.fft.fftfreq(size)[:,None]**2+np.fft.rfftfreq(size)[None]**2));return np.stack([np.fft.irfft2(np.fft.rfft2(x[:,:,i])*f,s=(size,size)) for i in range(3)],2)
gl=LOOK['glow'];hot=np.clip(rgb-.72,0,1)*2.2;rgb=rgb+gl*(blur(hot,size*.008)+blur(hot,size*.03));
rgb=(1-LOOK['soft'])*rgb+(LOOK['soft']+.03)*blur(rgb,size*.012)
yy,xx=np.mgrid[0:size,0:size]/(size-1)*2-1
def zoom(ch,z):
    r2=(xx**2+yy**2)/2;s=(1+z*r2)/(1+max(0,z));X=np.clip((xx*s+1)/2*(size-1),0,size-1.001);Y=np.clip((yy*s+1)/2*(size-1),0,size-1.001);x0,y0=X.astype(int),Y.astype(int);fx,fy=X-x0,Y-y0;return(ch[y0,x0]*(1-fx)+ch[y0,x0+1]*fx)*(1-fy)+(ch[y0+1,x0]*(1-fx)+ch[y0+1,x0+1]*fx)*fy
ca=LOOK['fringe'];bar=0.;rgb=np.stack([zoom(rgb[:,:,0],bar-ca),zoom(rgb[:,:,1],bar),zoom(rgb[:,:,2],bar+ca)],2)
rgb*=(1-LOOK['corners']*((xx**2+yy**2)/2)**1.3)[:,:,None];gr=np.random.default_rng(seed).normal(0,1,(size,size,1));rgb=rgb+gr*LOOK['grain'];p97=float(np.percentile(rgb@np.array([.3,.59,.11]),97));rgb=np.where(rgb>.55,.55+(rgb-.55)*min(1,.33/max(p97-.55,.01)),rgb);Y_=rgb@np.array([.3,.59,.11]);print('LOOKS',where,'dark %.2f mid %.2f light %.2f haze %.2f'%(*np.percentile(Y_,[3,50,97]),haze.mean()));px[:,:,:3]=np.clip(rgb,0,1);im.pixels.foreach_set(px.ravel());im.update();im.save();print('RENDERED',seed,round(time.time()-t,1),'s')
