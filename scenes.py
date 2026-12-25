# places he never saw either. runs inside studio.py, which gives it the horse, G (materials) and the look.
# add your own: write a function, put it in PLACES with what he was told.
C_=bpy.data.collections.new('place');sc.collection.children.link(C_);Z=random.Random(seed*13+5)
def put(o,m=None):
    if m:o.data.materials.clear();o.data.materials.append(m)
    for p_ in getattr(o.data,'polygons',[]):p_.use_smooth=True
    return o
def ball(p,s,m,rot=(0,0,0)):bpy.ops.mesh.primitive_uv_sphere_add(segments=48,ring_count=24,location=p,rotation=rot);o=bpy.context.object;o.scale=s if isinstance(s,tuple) else(s,)*3;return put(o,m)
def box(p,s,m,rot=(0,0,0),bev=.05):
    bpy.ops.mesh.primitive_cube_add(size=1,location=p,rotation=rot);o=bpy.context.object;o.scale=s;bpy.ops.object.transform_apply(location=False,rotation=False,scale=True);b=o.modifiers.new('b','BEVEL');b.width=bev;b.segments=4;put(o,m);o.data.set_sharp_from_angle(angle=.6);return o
def cone(p,r1,r2,h,m,rot=(0,0,0)):bpy.ops.mesh.primitive_cone_add(vertices=64,radius1=r1,radius2=r2,depth=h,location=p,rotation=rot);o=put(bpy.context.object,m);o.data.set_sharp_from_angle(angle=.6);return o
def ring(p,R1,r1,m,rot=(0,0,0)):bpy.ops.mesh.primitive_torus_add(location=p,rotation=rot,major_radius=R1,minor_radius=r1,major_segments=72,minor_segments=24);return put(bpy.context.object,m)
def tube(pts,r,m):
    c=bpy.data.curves.new('c','CURVE');c.dimensions='3D';c.bevel_depth=r;c.bevel_resolution=6;c.use_fill_caps=True;s=c.splines.new('NURBS');s.points.add(len(pts)-1);s.use_endpoint_u=True;s.order_u=3
    for q,w in zip(s.points,pts):q.co=(*w,1)
    o=bpy.data.objects.new('c',c);sc.collection.objects.link(o);c.materials.append(m);return o
def copy(o,p,s=1,rot=(0,0,0)):e=o.copy();sc.collection.objects.link(e);e.location=p;e.scale=(s,)*3 if not isinstance(s,tuple) else s;e.rotation_euler=rot;return e
def land(h,m,size=90,n=420,flat=2.4): # ground from a height function, flat where the horse stands
    t=np.linspace(-1,1,n);t=np.sign(t)*np.abs(t)**1.9*size;X,Y=np.meshgrid(t,t);H=h(X,Y)*np.clip((np.hypot(X,Y)-flat)/3.5,0,1);v=np.stack([X,Y,H],2).reshape(-1,3);i=(np.arange(n-1)[:,None]*n+np.arange(n-1)).ravel();f=np.stack([i,i+1,i+n+1,i+n],1)
    me=bpy.data.meshes.new('land');me.from_pydata(v.tolist(),[],f.tolist());o=bpy.data.objects.new('land',me);sc.collection.objects.link(o);return put(o,m)
def sky(top,low,power=.75):
    n=wd.node_tree.nodes;l=wd.node_tree.links;b=n['Background'];tc=n.new('ShaderNodeTexCoord');sp=n.new('ShaderNodeSeparateXYZ');r=n.new('ShaderNodeValToRGB');e=r.color_ramp.elements;e[0].position,e[0].color=.0,(*low,1);e[1].position,e[1].color=.42,(*top,1);l.new(tc.outputs['Generated'],sp.inputs[0]);l.new(sp.outputs[2],r.inputs[0]);l.new(r.outputs[0],b.inputs[0]);b.inputs[1].default_value=power;globals()['FOG']=low
def glow(c,s):return G('glow').set(Base_Color=c,Emission_Color=c,Emission_Strength=s,Roughness=.4).m
def plain(c,rough=.5,coat=0.,sss=0.,bump=0,dist=.02):
    m=G('p').set(Base_Color=c,Roughness=rough,Coat_Weight=coat,Subsurface_Weight=sss,Subsurface_Scale=.15);w=m.noise(bump or 5,7);m.set(Base_Color=m.mix(m.rng(w,.35,.7,.25,0),c,mul(c,.55)));return(m.bump(w,dist,.5) if bump else m).m
def water(c,wave=1.4,rough=.05):m=G('water').set(Base_Color=c,Roughness=rough,Coat_Weight=1.,Specular_IOR_Level=.8);return m.bump(m.noise(wave,3,m.node('ShaderNodeMapping',in0=m.pos(),in3=(1.,2.2,1.))),.10,.55).m
def steel_():m=G('st').set(Metallic=1.,Base_Color=(.75,.76,.78));w=m.noise(6,7);return m.set(Roughness=m.rng(w,.35,.7,.08,.3)).m
def stars(n,c=(1.,.95,.85),s=14.):
    o=ball((0,0,-90),.05,glow(c,s))
    for _ in range(n):copy(o,(Z.uniform(-46,46),Z.uniform(38,55),Z.uniform(1.5,34)),Z.uniform(.04,.17))
def away(x0,x1,y0,y1,clear=3.4):
    while 1:
        x,y=Z.uniform(x0,x1),Z.uniform(y0,y1)
        if abs(x)>clear or y>4.5:return x,y
def cloud(p,s,m,n=16):
    for _ in range(n):a=Z.uniform(0,6.3);r=Z.random()**.6;ball((p[0]+math.cos(a)*r*s*1.25,p[1]+math.sin(a)*r*s*.6,p[2]+Z.uniform(-.12,.34)*s*(1.3-r)),s*Z.uniform(.30,.56)*(1.25-.5*r),m)

def dessert():
    sky((.98,.42,.40),(1.,.72,.55));m=G('sugar');h=m.math('ADD',m.node('ShaderNodeTexWave',in0=m.pos(),in1=1.3,in2=5.,in3=2.,in4=.8),m.noise(120,2));land(lambda X,Y:1.5*np.sin(X*.21+Y*.09)*np.cos(Y*.17)+1.1*np.sin(Y*.33+X*.08)+.6,m.set(Base_Color=(.90,.58,.40),Roughness=.75,Subsurface_Weight=.35,Subsurface_Scale=.2).bump(h,.05,.6).m,flat=9.)
    st=small('stick',candy(POP));[copy(st,(*(Z.uniform(-8,8),Z.uniform(-6,9)),.07),Z.uniform(.08,.16),(1.57,0,Z.uniform(0,6))) for _ in range(620)]
    wf=G('waffle');a=wf.node('ShaderNodeTexBrick',in0=wf.node('ShaderNodeTexCoord',2),in4=9.);wf.set(Base_Color=(.62,.29,.08),Roughness=.65).bump(wf.node('ShaderNodeTexChecker',1,in0=wf.node('ShaderNodeTexCoord',2),in3=22.),.06,.8);ic=[plain(c,.42,.25,.5,3,.12) for c in((.95,.48,.55),(.55,.85,.62),(.95,.88,.70),(.36,.16,.08))]
    for x,y,s in((-5.2,4.5,1.25),(5.6,7,1.7),(-9.5,13,2.4),(11.5,17,2.8),(2.2,22,2.6)):
        cone((x,y,s*.75),.16*s,.92*s,2.5*s,wf.m)
        for q in range(Z.choice([1,2,3])):ball((x+Z.uniform(-.1,.1)*s,y,s*(2.35+q*1.05)),(1.02*s*(1-.1*q),)*2+(.86*s*(1-.1*q),),Z.choice(ic),(Z.random(),Z.random(),0));tp=s*(2.35+q*1.05)
        ball((x,y,tp+.95*s),.25*s,plain((.65,.01,.03),.1,1.))
    gr=plain((.16,.55,.14),.18,1.,.4);wo=plain((.70,.45,.22),.6)
    for x,y,s in((3.3,3.4,.95),(-7.5,8,1.5),(8.6,11,1.6)): # popsicle cactus
        box((x,y,.25*s),(.22*s,.09*s,1.*s),wo,bev=.04);box((x,y,1.75*s),(1.*s,.5*s,2.5*s),gr,bev=.24*s)
        for d,z in((-1,1.5),(1,2.0)):box((x+d*.8*s,y,z*s),(.8*s,.36*s,.4*s),gr,bev=.17*s);box((x+d*1.05*s,y,(z+.45)*s),(.4*s,.36*s,1.1*s),gr,bev=.17*s)
    ring((-6.5,34,11.),3.0,1.6,plain((.78,.42,.15),.5,0,.3),(1.35,0,.2));o=ring((-6.5,33.4,11.1),3.0,1.45,plain((.98,.30,.52),.15,1.,.4,.5,.3),(1.35,0,.2));[copy(st,(-6.5+3.0*math.cos(a)+Z.uniform(-.8,.8),31.9,11.+3.0*math.sin(a)+Z.uniform(-.8,.8)),.34,(Z.random()*6,Z.random()*6,0)) for a in [i*.105 for i in range(60)]]
def milkyway():
    sky((.012,.014,.05),(.13,.07,.24),.9);stars(260);land(lambda X,Y:.012*np.maximum(Y,0)+np.clip((np.abs(X-2.6*np.sin(Y*.17)*np.clip((Y-2)/8,0,1))-3.7)/4,0,1)*(1.3+.8*np.sin(X*.3)*np.cos(Y*.25)),plain((.13,.08,.26),.8,0,0,2,.1))
    mk=G('milk').set(Base_Color=(.93,.90,.84),Roughness=.09,Subsurface_Weight=.6,Subsurface_Scale=.4,Coat_Weight=1.);mk.bump(mk.noise(.8,2),.18,.5);P_=[];
    for i in range(140):y=-9+i*.42;w=2.9+.4*math.sin(i*.2)+max(0,-y)*.25;c=2.6*math.sin(y*.17)*min(1,max(0,y-2)/8);P_+=[(c-w,y,.02+.012*max(0,y)),(c-w*.96,y,.13+.012*max(0,y)),(c+w*.96,y,.13+.012*max(0,y)),(c+w,y,.02+.012*max(0,y))]
    me=bpy.data.meshes.new('milk');me.from_pydata(P_,[],[(i*4+q,i*4+q+1,i*4+q+5,i*4+q+4) for i in range(139) for q in range(3)]);o=bpy.data.objects.new('milk',me);sc.collection.objects.link(o);put(o,mk.m)
    lo=[ring((0,0,-80),.34,.155,plain(c,.7,0,.2,14,.03)) for c in((.85,.45,.10),(.80,.10,.10),(.25,.55,.15),(.85,.65,.10),(.45,.18,.55))]
    for _ in range(46):
        x,y=Z.uniform(-2.6,2.6),Z.uniform(-4.5,22)
        if abs(x)<1.9 and -1.2<y<1.2:continue
        copy(Z.choice(lo),(x+2.6*math.sin(y*.17)*min(1,max(0,y-2)/8),y,.17+.012*max(0,y)),Z.uniform(.8,1.2),(Z.uniform(-.35,.35),Z.uniform(-.35,.35),0))
    for _ in range(12):copy(Z.choice(lo),(Z.uniform(-16,16),Z.uniform(14,34),Z.uniform(7,18)),Z.uniform(2,5),(Z.random()*6,Z.random()*6,0))
    st=steel_();ball((-4.3,7,4.9),(.95,.32,1.35),st,(.15,.25,0));tube([(-4.65,7.1,3.7),(-5.0,7.2,2.0),(-5.5,7.4,-.5)],.15,st)
    w=plain((.90,.90,.88),.45);bl=plain((.05,.20,.62),.4);box((5.2,6,2.1),(2.1,2.1,4.2),w,(0,0,.35),.06);box((5.2,6,1.6),(2.13,2.13,1.5),bl,(0,0,.35),.05);r=box((5.2,6,4.7),(2.1,1.3,1.3),w,(.78,0,.35),.05);box((5.2,6,5.75),(2.1,.12,.7),w,(0,0,.35),.04)
def hotsprings():
    sky((.30,.52,.62),(.95,.66,.48));land(lambda X,Y:np.where(np.hypot(X,(Y-3)*.8)>7.5,.8+1.8*np.abs(np.sin(X*.23)*np.cos(Y*.19)),-.6),plain((.30,.20,.17),.85,0,0,1.5,.3))
    m=water((.03,.36,.38));bpy.ops.mesh.primitive_circle_add(vertices=96,radius=11,fill_type='NGON',location=(0,3,.34));put(bpy.context.object,m)
    ro=plain((.24,.21,.21),.8,0,0,2,.2);tx=bpy.data.textures.new('r','VORONOI');tx.noise_scale=.8
    for i in range(34):
        a=i/34*6.3;x,y=8.2*math.cos(a)+Z.uniform(-.6,.6),3+9.5*math.sin(a)+Z.uniform(-.6,.6)
        if y<-3.5:continue
        s=Z.uniform(.7,1.5);o=ball((x,y,.3),(s*1.2,s,s*.8),ro,(0,0,Z.random()*6));d=o.modifiers.new('d','DISPLACE');d.texture=tx;d.strength=.35
    for x,y,h,r in((-3.9,2.4,3.0,.62),(4.1,1.6,2.1,.55),(-5.9,6.5,5.2,.95),(5.8,6.2,4.4,.9),(1.6,9.,6.4,1.1),(-1.9,12,4.6,1.),(2.7,-2.6,.9,.36)):
        g_=G('hot');zz=g_.node('ShaderNodeSeparateXYZ',2,in0=g_.pos());g_.set(Metallic=1.,Base_Color=(.5,.45,.44),Roughness=.28,Emission_Color=(1.,.16,.02),Emission_Strength=g_.rng(zz,h*.35,h*1.05,0.,2.2));n=int(h/r*1.25+3);tube([(x+r*math.cos(q*.42),y+r*math.sin(q*.42),h*q/(n*15)) for q in range(n*15)],r*.15,g_.m)
def newmoon():
    sky((.010,.014,.045),(.10,.13,.30),.9);stars(220);land(lambda X,Y:1.*np.sin(X*.22+1)*np.cos(Y*.2)+.5*np.sin(X*.5),plain((.10,.17,.12),.95,0,0,9,.12));gb=small('stick',plain((.13,.26,.12),.8));[copy(gb,(Z.uniform(-11,11),Z.uniform(-5,16),.08),(.10,.10,Z.uniform(.12,.34)),(Z.uniform(-.4,.4),Z.uniform(-.4,.4),0)) for _ in range(900)]
    mo=G('moon');v=mo.cell(.62);cr=mo.math('ADD',mo.rng(v,.12,.42,0.,1.),mo.math('MULTIPLY',mo.noise(2.5,7),.35));mo.set(Base_Color=mo.mix(mo.rng(mo.noise(.42,4),.4,.62,0,1),(.88,.84,.70),(.48,.47,.45)),Roughness=.9,Emission_Color=(1.,.92,.70),Emission_Strength=.38).bump(cr,.28,.8);ball((2.6,11,4.9),4.1,mo.m)
    cb=plain((.50,.31,.16),.85,0,0,3,.03);tp=plain((.72,.60,.40),.35)
    for p_,s,r in(((2.6,6.5,1.5),(9.4,.16,3.4),(0,0,0)),((-2.1,11,1.5),(.16,9.2,3.4),(0,0,0)),((7.3,11,1.5),(.16,9.2,3.4),(0,0,0)),((2.6,15.5,1.5),(9.4,.16,3.4),(0,0,0)),((2.6,5.3,2.75),(9.2,2.7,.14),(.45,0,0)),((-3.4,11,2.9),(2.9,9.,.14),(0,-.42,0)),((8.6,11,2.9),(2.9,9.,.14),(0,.42,0))):box(p_,s,cb,r,.03)
    box((2.6,6.4,1.5),(1.,.05,3.4),tp,bev=.01);pn=plain((.88,.87,.82),.7,0,.4);s_=ball((0,0,-90),(.2,.2,.3),pn);[copy(s_,(Z.uniform(-3,8.5),Z.uniform(2.6,5.8),.14),Z.uniform(.7,1.2)*.25,(Z.random()*6,Z.random()*6,0)) for _ in range(70)]
    tg=box((-.75,6.2,4.3),(1.5,.06,.95),plain((.85,.06,.05),.4),(0,.15,0),.05);tube([(.0,6.6,5.0),(.4,6.4,6.1),(.9,7.2,7.2)],.03,plain((.9,.9,.85)));c=bpy.data.curves.new('t','FONT');c.body='NEW';c.size=.62;c.extrude=.02;c.align_x='CENTER';c.align_y='CENTER';o=bpy.data.objects.new('t',c);sc.collection.objects.link(o);o.location=(-.75,6.14,4.3);o.rotation_euler=(1.571,-.15,0);c.materials.append(plain((.95,.95,.9)))
def capitals():
    sky((.10,.10,.30),(.98,.42,.25),.8);land(lambda X,Y:X*0,plain((.09,.09,.11),.42,.3,0,2,.02));wl=plain((.80,.75,.55),.6);[box((x,-1.9,.012),(1.5,.16,.02),wl,bev=.004) for x in range(-16,17,3)];box((0,3.1,.10),(80,1.7,.2),plain((.42,.40,.42),.8,0,0,4,.02),bev=.04)
    cs=[(.62,.20,.13),(.72,.52,.25),(.15,.34,.42),(.55,.52,.50),(.35,.16,.30),(.80,.62,.50)];ab=list('ABCDEFGHJKLMNPQRSTUVXYZ');ab=list('ABCDEFGHJKLMNPQRSTUVXYZ')
    def win(c):
        m=G('w');q=m.node('ShaderNodeMapping',in0=m.pos(),in3=(1.1,1.1,.85));s=m.node('ShaderNodeSeparateXYZ',in0=q);x,z=s.node.outputs[0],s.node.outputs[2];fx,fz=m.math('FRACT',x),m.math('FRACT',z);k=m.math('MULTIPLY',m.math('MULTIPLY',m.math('GREATER_THAN',fx,.28),m.math('LESS_THAN',fx,.78)),m.math('MULTIPLY',m.math('GREATER_THAN',fz,.25),m.math('LESS_THAN',fz,.80)))
        cell_=m.node('ShaderNodeCombineXYZ',in0=m.math('FLOOR',x),in1=m.math('FLOOR',z));on=m.math('GREATER_THAN',m.node('ShaderNodeTexWhiteNoise',in0=cell_),.42);return m.set(Base_Color=m.mix(k,c,(.02,.03,.05)),Roughness=m.rng(k,0,1,.7,.1),Emission_Color=(1.,.62,.22),Emission_Strength=m.math('MULTIPLY',m.math('MULTIPLY',k,on),1.2)).m
    for row,(y,s0,n) in enumerate(((8.5,6.2,5),(19,9.5,6))):
        for i in range(n):
            c=bpy.data.curves.new('t','FONT');c.body=ab[(row*5+i)%len(ab)];c.size=s0*Z.uniform(1.,1.25);c.extrude=.75+.3*row;c.bevel_depth=.05;c.align_x='CENTER';o=bpy.data.objects.new('t',c);sc.collection.objects.link(o);o.location=((i-(n-1)/2)*s0*.78+Z.uniform(-.3,.3),y,.05);o.rotation_euler=(1.571,0,Z.uniform(-.12,.12));c.materials.append(win(Z.choice(cs)))
    ir=plain((.04,.05,.05),.4,.3)
    for x in(-5.2,5.0):tube([(x,2.6,0),(x,2.6,3.6),(x+.0,2.5,4.4),(x+.8,2.3,4.5)],.07,ir);ball((x+.85,2.3,4.3),.24,glow((1.,.70,.32),26.))
def storm():
    sky((.16,.20,.27),(.50,.54,.56),.85);land(lambda X,Y:.7*np.sin(X*.25)*np.cos(Y*.22),plain((.22,.30,.16),.95,0,0,7,.12));cl=[plain(c,.95,0,.4,1.6,.25) for c in((.30,.33,.40),(.50,.53,.58),(.20,.22,.29))]
    for i in range(30):a=i*.6;r=4.7+i*.20;cloud((r*math.cos(a)*1.25,15+Z.uniform(-1,1),5.7+r*math.sin(a)*.72),Z.uniform(2.1,3.),Z.choice(cl),9)
    ey=G('sky eye');s=ey.node('ShaderNodeSeparateXYZ',in0=ey.node('ShaderNodeTexCoord',3));x,z=s.node.outputs[0],s.node.outputs[2];d=ey.math('SQRT',ey.math('ADD',ey.math('MULTIPLY',x,x),ey.math('MULTIPLY',z,z)));fi=ey.noise(3.,5,ey.node('ShaderNodeCombineXYZ',in0=ey.math('MULTIPLY',ey.math('ARCTAN2',z,x),7.),in1=d));ic=ey.mix(ey.rng(fi,.35,.68,0,1),(.02,.10,.22),(.35,.75,.80));c=ey.mix(ey.rng(d,.24,.26,1,0),ic,(.002,.002,.003));c=ey.mix(ey.rng(d,.53,.56,0,1),c,(.80,.76,.70));ey.set(Base_Color=c,Roughness=.12,Coat_Weight=1.);ball((0,14,5.7),3.2,ey.m,(-.02,0,0))
    rn=small('stick',G('rain').set(Base_Color=(.75,.85,.95),Roughness=.1,Transmission_Weight=.7,Emission_Color=(.7,.85,1.),Emission_Strength=.25).m)
    for _ in range(520):copy(rn,(Z.uniform(-10,10),Z.uniform(-4,11),Z.uniform(0,13)),(.045,.045,.26),(0,.16,0))
    bo=glow((1.,.86,.35),14.);v=[(0,0),(1.1,0),(.55,-1.5),(1.3,-1.5),(-.5,-4.2),(.05,-2.1),(-.7,-2.1)]
    for x,y,z_,s in((-5.4,9,6.6,.9),(6.0,10,6.2,.8)):me=bpy.data.meshes.new('b');me.from_pydata([(x+a*s,y,z_+b*s) for a,b in v]+[(x+a*s,y+.35,z_+b*s) for a,b in v],[],[tuple(range(7))[::-1],tuple(range(7,14))]+[(i,(i+1)%7,(i+1)%7+7,i+7) for i in range(7)]);o=bpy.data.objects.new('b',me);sc.collection.objects.link(o);me.materials.append(bo)
def lakebed():
    sky((.10,.17,.30),(.86,.56,.52));land(lambda X,Y:X*0-.9,plain((.32,.19,.10),.55,.2,0,1.5,.03));wd_=plain((.30,.12,.05),.4,.4,0,4,.05);x0=6.6
    br_=plain((.80,.52,.14),.22,.6);[tube([(x,12.4,-.5),(x,12.4,5.6+1.5*math.cos(x*.22))],.16,br_) for x in np.arange(-6,6.1,1.5)];tube([(x,12.4,5.6+1.5*math.cos(x*.22)) for x in np.arange(-7.1,7.2,.7)],.24,br_);tube([(-7.1,12.4,2.4),(7.1,12.4,2.4)],.15,br_);[(tube([(s*7.1,12.4,-.9),(s*7.1,12.4,5.9)],.30,br_),ball((s*7.1,12.4,6.3),.6,br_)) for s in(-1,1)];[box((s*7.1,3.4,-.2),(.4,18.4,1.3),wd_,bev=.12) for s in(-1,1)]
    bpy.ops.mesh.primitive_plane_add(size=1,location=(0,3.4,.32));o=bpy.context.object;o.scale=(14,18,1);put(o,water((.02,.22,.32),1.1))
    pl=plain((.88,.85,.78),.85,0,.3,2,.12);[box((s*3.2,10.9,1.9),(5.4,3.6,1.7),pl,(.75,0,Z.uniform(-.08,.08)),.80) for s in(-1,1)]
    q=G('quilt');ck=q.node('ShaderNodeTexChecker',in0=q.pos(),in1=(.70,.12,.10,1),in2=(.88,.80,.66,1),in3=.9);q.set(Base_Color=ck,Roughness=.9,Subsurface_Weight=.2).bump(q.noise(1.6,4),.25,.7)
    for s in(-1,1): # the blanket is the shore
        n=60;V=[];[V.append((s*(6.9-4.0*u-.7*math.sin(j*.23+s)*u),-5.4+j*.29,.30+.42*math.sin(u*3.1)+.10*math.sin(j*.7+u*5)-.35*(u>.96))) for j in range(n) for u in [i/14 for i in range(15)]];me=bpy.data.meshes.new('q');me.from_pydata(V,[],[(j*15+i,j*15+i+1,(j+1)*15+i+1,(j+1)*15+i) for j in range(n-1) for i in range(14)]);o=bpy.data.objects.new('q',me);sc.collection.objects.link(o);put(o,q.m);w=o.modifiers.new('s','SOLIDIFY');w.thickness=.18
    gn=plain((.12,.30,.08),.7);br=plain((.22,.09,.03),.9)
    for _ in range(26):
        s=Z.choice([-1,1]);x,y=s*Z.uniform(2.9,3.9),Z.uniform(1.5,8.8);h=Z.uniform(1.4,2.7);tube([(x,y,.2),(x+.05,y,h*.6),(x+Z.uniform(-.25,.25),y,h)],.03,gn);ball((x,y,h*.88),(.085,.085,.30),br)
    ld=plain((.10,.32,.10),.45,.4);[cone((Z.choice([-1,1])*Z.uniform(1.9,2.7),Z.uniform(-3.8,7),.35),.42,.42,.03,ld) for _ in range(12)]
    ir=plain((.55,.38,.12),.3,.5);tube([(9.6,11,-.9),(9.6,11,5.6)],.16,ir);cone((9.6,11,6.4),1.6,.8,1.9,glow((1.,.60,.28),2.6))
def rootcanal():
    sky((.28,.62,.72),(1.,.78,.66));land(lambda X,Y:np.where(np.abs(X)>3.7,.55,-.7),plain((.78,.25,.27),.35,.6,.5,2.2,.18));bpy.ops.mesh.primitive_plane_add(size=1,location=(0,18,.26));o=bpy.context.object;o.scale=(9,62,1);put(o,water((.10,.50,.48),1.5))
    en=G('tooth').set(Base_Color=(.90,.86,.74),Roughness=.16,Subsurface_Weight=.45,Subsurface_Scale=.4,Coat_Weight=.9).m;dr=[plain(c,.4,.4) for c in((.65,.08,.06),(.06,.25,.45),(.10,.38,.20),(.80,.50,.08))];gl_=glow((1.,.72,.35),3.);gd=plain((.85,.52,.10),.2)
    gu=plain((.80,.22,.26),.3,.7,.5)
    for i in range(9):
        for s in(-1,1):
            y=1.8+i*4.1+(s>0)*1.2;h=Z.uniform(3.6,6.);w=Z.uniform(1.7,2.0);x=s*(5.9+Z.uniform(0,.3))
            o=box((x,y,h*.5+.2),(w*1.85,w*1.8,h),en,(0,Z.uniform(-.04,.04),0),.62);[ball((x+a*w*.46,y+b*w*.44,h+.0),(w*.56,w*.54,w*.62),en) for a in(-1,1) for b in(-1,1)];ball((x,y,.45),(w*1.18,w*1.16,.75),gu)
            fx=x-s*w*.93;box((fx,y,1.15),(.12,.85,1.6),Z.choice(dr),bev=.05);ball((fx-s*.09,y+.28,1.1),.07,gd)
            box((fx,y,2.9),(.10,.7,.7),gl_,bev=.06)
    bp=plain((.55,.06,.08),.3,.6)
    for y,z_ in((9,2.9),(24,3.4)):tube([(-4.4,y,.6),(-2.6,y,z_*.92),(0,y,z_*1.08),(2.6,y,z_*.92),(4.4,y,.6)],.34,plain((.86,.30,.36),.3,.6,.5))
    tb=plain((.10,.45,.75),.25,.8);tube([(-3.1,2.6,.1),(-3.0,2.6,3.0),(-3.05,2.6,5.0)],.17,tb);wt=plain((.93,.93,.9),.8);[box((-2.72,2.6+j*.13-.13,3.6+k*.17),(.52,.10,.13),wt,bev=.02) for j in range(3) for k in range(8)]
PLACES={'dessert':(dessert,'they said it lives in the dessert.'),'milkyway':(milkyway,'its from the milky way.'),'hotsprings':(hotsprings,'it goes to the hot springs.'),'newmoon':(newmoon,'it comes out on a new moon.'),'capitals':(capitals,'its from a capital city.'),'storm':(storm,'it was in the eye of the storm.'),'lakebed':(lakebed,'they found it on a lake bed.'),'rootcanal':(rootcanal,'it had a root canal.')}
def bigapple():
    sky((.36,.62,.78),(1.,.80,.60));land(lambda X,Y:.9*np.sin(X*.2)*np.cos(Y*.2)+.4,plain((.24,.42,.12),.9,0,0,6,.12),flat=8.)
    a=G('apple');n=a.noise(1.2,5,a.node('ShaderNodeMapping',in0=a.pos(),in3=(3.,3.,.35)));a.set(Base_Color=a.mix(a.rng(n,.42,.70,0,1),(.62,.015,.02),(.85,.42,.08)),Roughness=.16,Coat_Weight=1.,Subsurface_Weight=.1);N=72;V=[]
    for i in range(41):
        t=math.pi*i/40;r=4.3*math.sin(t)*(1.04+.10*math.cos(t))
        for k_ in range(N):q=k_*2*math.pi/N;V.append((1.6+r*math.cos(q),11+r*math.sin(q),3.7+3.7*math.cos(t)-1.25*math.exp(-(r/1.15)**2)*(1 if t<1.5 else -.35)+.12*math.cos(q*5)*(t>2.2)*math.sin(t)))
    me=bpy.data.meshes.new('a');me.from_pydata(V,[],[(i*N+k_,(i+1)*N+k_,(i+1)*N+(k_+1)%N,i*N+(k_+1)%N) for i in range(40) for k_ in range(N)]);o=bpy.data.objects.new('a',me);sc.collection.objects.link(o);put(o,a.m)
    tube([(1.6,11,5.9),(1.7,11,7.6),(2.3,10.9,8.8)],.20,plain((.20,.09,.03),.8));ball((3.7,10.8,8.3),(1.5,.55,.14),plain((.16,.42,.07),.35,.5),(.3,-.35,0))
    wt=plain((.88,.84,.72),.5,.3);gw=glow((1.,.72,.32),2.4);box((1.6,6.62,1.15),(1.5,.5,2.5),wt,bev=.08);box((1.6,6.36,1.1),(1.15,.14,2.1),plain((.08,.28,.40),.35,.5),bev=.06);ball((2.0,6.24,1.1),.08,plain((.85,.52,.10),.2))
    for x,z_ in((-.7,3.6),(1.6,4.1),(3.9,3.6),(-1.2,5.4),(4.4,5.4)):
        q=math.asin(max(-.95,min(.95,(x-1.6)/4.5)));y=11-4.42*math.cos(q)*math.sin(math.acos(max(-1,min(1,(z_-3.7)/3.7))))**.75;box((x,y,z_),(1.05,.42,1.05),wt,(0,0,q),.07);box((x,y-.17,z_),(.78,.16,.78),gw,(0,0,q),.04)
    for i in range(5):ball((1.6-.25*i*(i%2*2-1),5.6-i*1.05,.03),(.62,.40,.06),plain((.60,.56,.48),.9))
    w=plain((.88,.45,.55),.4,.5,.4);tube([(6.2,8.8,3.1),(6.9,8.2,3.4),(7.3,7.9,4.1),(7.2,7.8,4.9)],.36,w);ball((7.2,7.75,5.0),.46,w);[(ball((7.2+d*.18,7.36,5.15),.12,plain((.9,.9,.88),.1,1.)),ball((7.2+d*.18,7.25,5.15),.055,plain((.01,.01,.01),.1,1.))) for d in(-1,1)]
def trafficjam():
    sky((.55,.70,.82),(1.,.80,.72));j=G('jam');v=j.noise(1.1,4);j.set(Base_Color=j.mix(j.rng(v,.35,.65,0,1),(.40,.004,.02),(.72,.03,.05)),Roughness=.07,Coat_Weight=1.,Subsurface_Weight=.35,Subsurface_Scale=.3).bump(j.math('ADD',v,j.math('MULTIPLY',j.cell(1.7),.25)),.30,.7);land(lambda X,Y:.22*np.sin(X*.9)*np.sin(Y*.7+1)+.10,j.m)
    sd=ball((0,0,-90),(.07,.045,.03),plain((.85,.62,.22),.5));[copy(sd,(Z.uniform(-7,7),Z.uniform(-5,11),.12),(.075,.05,.03),(0,0,Z.random()*6)) for _ in range(240)]
    tr=plain((.02,.02,.02),.6);gs=plain((.25,.42,.50),.06,1.);lt=glow((1.,.85,.5),5.);cm=[plain(c,.18,1.) for c in((.90,.62,.05),(.08,.35,.60),(.85,.85,.80),(.15,.50,.35),(.85,.35,.10))]
    for x,y,a_,s,sink in((-4.3,3.2,.35,1.,.25),(4.9,4.2,-.5,1.05,.1),(-1.4,8,.15,1.1,.35),(3.4,9.6,2.7,1.1,.2),(-7,9.5,-.3,1.15,.1),(8.4,10.5,.4,1.1,.4),(.8,14,-.2,1.2,.2),(-5.5,15,.6,1.2,.3)):
        c=Z.choice(cm);M=Matrix.Translation((x,y,-sink))@Matrix.Rotation(a_,4,'Z')@Matrix.Rotation(Z.uniform(-.16,.16),4,'Y')@Matrix.Scale(s,4);P0=[box((0,0,.85),(3.,1.5,.85),c,bev=.28),box((.15,0,1.55),(1.6,1.3,.85),c,bev=.30),box((.15,0,1.6),(1.3,1.36,.52),gs,bev=.12),box((.15,0,1.6),(1.66,1.05,.50),gs,bev=.12)]
        for p_ in((-.95,-.72),(.95,-.72),(-.95,.72),(.95,.72)):P0.append(ring((p_[0],p_[1],.45),.28,.16,tr,(1.571,0,0)))
        for b in(-.45,.45):P0.append(ball((-1.5,b,.95),.15,lt))
        bpy.context.view_layer.update()
        for o in P0:o.matrix_world=M@o.matrix_world
    pl=plain((.05,.06,.06),.4,.4);yb=plain((.80,.52,.04),.35,.6);tube([(-3.4,6.2,-.2),(-3.4,6.2,4.2)],.12,pl);box((-3.4,6.1,5.1),(1.0,.75,2.5),yb,bev=.15);[ball((-3.4,5.72,5.1+d),.31,m_) for d,m_ in((.76,glow((1.,.03,.02),7.)),(0,plain((.35,.22,.02),.3)),(-.76,plain((.03,.20,.05),.3)))]
    gl_=G('jar').set(Base_Color=(.92,.97,1.),Transmission_Weight=1.,Roughness=.03,IOR=1.3).m;box((3.9,19,4.6),(6.6,5.5,9.),gl_,bev=1.2);box((3.9,19,3.1),(6.1,5.,6.),j.m,bev=1.);box((3.9,16.1,4.9),(4.2,.10,2.6),plain((.92,.88,.76),.7),bev=.05);cyl_=cone((3.9,19,9.8),3.1,3.1,1.1,plain((.75,.08,.08),.4,.4));c=bpy.data.curves.new('t','FONT');c.body='JAM';c.size=1.7;c.extrude=.03;c.align_x='CENTER';c.align_y='CENTER';o=bpy.data.objects.new('t',c);sc.collection.objects.link(o);o.location=(3.9,16.0,4.9);o.rotation_euler=(1.571,0,0);c.materials.append(plain((.60,.03,.05)))
def palmbeach():
    sky((.10,.46,.70),(1.,.80,.62));land(lambda X,Y:np.where(Y>13,-.8,.35*np.sin(X*.4)*np.cos(Y*.4)+.1),plain((.82,.62,.40),.95,0,.1,9,.06));bpy.ops.mesh.primitive_plane_add(size=1,location=(0,55,.02));o=bpy.context.object;o.scale=(180,86,1);put(o,water((.02,.40,.48),.6))
    fm_=plain((.93,.92,.88),.8,0,.4,3,.1);tube([(x,12.0+.5*math.sin(x*.5),.05) for x in range(-30,31)],.22,fm_);tk=plain((.42,.24,.11),.85,0,0,5,.10);gn=plain((.14,.50,.16),.45,.3,.3);nl=plain((.80,.90,.62),.2,.8)
    for x,y,h,s,tw in((-3.4,5.2,2.3,.70,.2),(3.9,7.2,3.0,.85,-.30),(-6.6,11,3.6,1.05,.35),(7.8,11.4,3.8,1.1,-.15),(1.0,12.2,3.9,.80,.1)):
        b=Z.uniform(-.8,.8);P0=[(x+b*(q/8)**2,y,h*q/8-.2) for q in range(9)];tube(P0,.20*s,tk);[ring((x+b*(q/14)**2,y,h*q/14),.21*s,.055*s,tk) for q in range(1,14)];tx,tz=x+b,h-.2
        M=Matrix.Translation((tx,y,tz))@Matrix.Rotation(tw,4,'Y')@Matrix.Rotation(tw*.7,4,'Z')@Matrix.Scale(s*1.25,4);H=[box((0,0,.62),(1.05,.42,1.15),gn,bev=.20)]
        for fx,l,a_ in((-.42,1.05,-.22),(-.14,1.28,-.07),(.14,1.20,.07),(.42,.92,.24)):
            e=(fx+math.sin(a_)*l,-.04,1.1+math.cos(a_)*l);H+=[tube([(fx*.95,0,.95),(fx+math.sin(a_)*l*.5,-.05,1.1+math.cos(a_)*l*.5),e],.155,gn),ball(e,.158,gn),ball((e[0],e[1]-.125,e[2]+.0),(.085,.05,.11),nl)]
        H+=[tube([(.42,-.05,.35),(.86,-.10,.72),(1.0,-.12,1.12)],.17,gn),ball((1.0,-.12,1.12),.172,gn),ball((0,0,.05),(.40,.22,.40),gn)];bpy.context.view_layer.update()
        for o in H:o.matrix_world=M@o.matrix_world
        co_=plain((.24,.12,.05),.8,0,0,8,.05);pass
    ball((-3.2,60,9.),5.,glow((1.,.70,.35),2.2));tw_=[plain(c,.9) for c in((.85,.12,.10),(.92,.88,.76))];[box((-3.1+i*.32,1.0+i*.0,.05),(.31,1.6,.05),tw_[i%2],bev=.01) for i in range(-3,4)];ball((3.4,-1.7,.42),.44,plain((.90,.18,.14),.25,.8));sh=plain((.92,.62,.52),.35,.5);[ball((Z.uniform(-5,5),Z.uniform(-4,-1.8),.05),(.14,.11,.06),sh) for _ in range(9)]
def lighthouse():
    sky((.03,.06,.16),(.30,.30,.48),.9);stars(110);rk=plain((.17,.17,.21),.85,0,0,1.6,.25);land(lambda X,Y:np.where(Y>7.5,-1.2,.5*np.sin(X*.5)*np.cos(Y*.4)+.2),rk);bpy.ops.mesh.primitive_plane_add(size=1,location=(0,55,-.25));o=bpy.context.object;o.scale=(180,96,1);put(o,water((.02,.10,.20),.7));ball((2.4,13,-.9),(6.4,4.6,1.7),rk)
    gb=G('bulb').set(Base_Color=(1.,.93,.78),Transmission_Weight=.55,Roughness=.18,IOR=1.2,Emission_Color=(1.,.72,.34),Emission_Strength=.75).m;N=64;pr_=[(1.25,3.1),(1.35,3.7),(1.75,4.5),(2.45,5.5),(2.95,6.7),(2.95,7.9),(2.5,9.0),(1.7,9.8),(.8,10.25),(.01,10.35)];V=[(2.4+r*math.cos(k_*2*math.pi/N),13+r*math.sin(k_*2*math.pi/N),z_) for r,z_ in pr_ for k_ in range(N)];me=bpy.data.meshes.new('b');me.from_pydata(V,[],[(i*N+k_,i*N+(k_+1)%N,(i+1)*N+(k_+1)%N,(i+1)*N+k_) for i in range(len(pr_)-1) for k_ in range(N)]);o=bpy.data.objects.new('b',me);sc.collection.objects.link(o);put(o,gb);w=o.modifiers.new('s','SUBSURF');w.render_levels=2
    fl=glow((1.,.55,.16),38.);tube([(2.4+.75*math.sin(q*.9),12.9,6.3+.35*math.cos(q*1.8)) for q in np.arange(-3.4,3.5,.25)],.075,fl);st=steel_();[tube([(2.4+d*.45,13,3.2),(2.4+d*.7,12.95,6.3)],.05,st) for d in(-1,1)];cone((2.4,13,1.9),1.3,1.25,2.8,st);[ring((2.4,13,.9+i*.5),1.31,.17,st,(.06,0,0)) for i in range(5)]
    box((2.4,11.55,1.5),(1.1,.4,1.9),plain((.62,.05,.05),.35,.5),bev=.10);ball((2.75,11.3,1.45),.08,plain((.85,.52,.10),.2));wt=plain((.88,.86,.80),.5);[box((2.4-.0,10.9-i*.5,.55-i*.22),(1.9,.55,.24),rk,bev=.04) for i in range(4)]
    mo=ball((0,0,-90),(1.,1.,1.),plain((.62,.55,.45),.9));wg=plain((.74,.68,.55),.85,0,.4);[(copy(mo,(x,y,z_),(.12,.10,.24)),[ball((x+d*.26,y,z_+.06),(.28,.03,.19),wg,(0,d*-.5,d*.4)) for d in(-1,1)]) for x,y,z_ in((-.6,9.5,6.8),(5.4,10,7.6),(.3,9,8.9),(5.0,9.2,4.9))]
PLACES.update({'bigapple':(bigapple,'its from the big apple.'),'trafficjam':(trafficjam,'it got stuck in a traffic jam.'),'palmbeach':(palmbeach,'it goes to palm beach.'),'lighthouse':(lighthouse,'it lives by a light house.')})
