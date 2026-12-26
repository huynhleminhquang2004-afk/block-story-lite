# own procedural skies (HDR) and tiling surfaces, in place of the Poly Haven kit that this machine cannot download
import numpy as np, cv2, os
A=os.path.join(os.environ.get('BLOCKSTORY_LITE_SHARED', os.path.expanduser('~/.blockstory-lite')),'assets'); os.makedirs(A+'/hdri',exist_ok=True); rng=np.random.default_rng(5)
def noise(w,h,oct=6,p=.55,base=4,seed=0):
    r=np.random.default_rng(seed); o=np.zeros((h,w),np.float32); a=1;t=0
    for i in range(oct):
        n=base*2**i; g=r.random((max(2,n*h//w)+3,n),dtype=np.float32); g=np.concatenate([g,g[:,:1],g[:,1:4]],1)
        x=(np.arange(w)/w*n).astype(np.float32); y=(np.arange(h)/h*(g.shape[0]-3)).astype(np.float32)
        o+=a*cv2.remap(g,np.tile(x,(h,1)),np.tile(y[:,None],(1,w)),cv2.INTER_LINEAR if n>3 else cv2.INTER_CUBIC); t+=a;a*=p
    return o/t
H=lambda h:np.array([(int(h[i:i+2],16)/255)**2.2 for i in(1,3,5)],np.float32)
def sky(name,top,mid,low,ground,cloud,cloudc,sunc,suni,sunel,stars=0,w=2048):
    h=w//2; el=(.5-(np.arange(h)+.5)/h)*np.pi; az=(np.arange(w)+.5)/w*2*np.pi
    k=np.clip(el/(np.pi/2),0,1)[:,None,None]
    c=np.where(k<.22,H(low)+(H(mid)-H(low))*(k/.22)**.8,H(mid)+(H(top)-H(mid))*np.clip((k-.22)/.78,0,1)**.7)
    img=np.repeat(c,w,1).astype(np.float32)
    E,Z=np.meshgrid(el,az,indexing='ij')
    if cloud:   # puffy toon-ish clouds: thresholded noise, lit from above
        n=noise(w,h,7,.5,7,3); up=np.roll(n,-7,0); band=np.exp(-((E-.42)/.34)**2)
        m=np.clip((n-(.62-cloud*.12*band))*13,0,1)*np.clip(E/.1,0,1); m=m*m*(3-2*m); sh=np.clip(.82+(n-up)*5,.6,1.15)
        img=img*(1-m[...,None]*.95)+H(cloudc)*1.25*sh[...,None]*m[...,None]*.95
    d=np.sin(E)*np.sin(sunel)+np.cos(E)*np.cos(sunel)*np.cos(Z-np.pi*.5)
    img+=H(sunc)*(suni*np.clip((d-.9993)*3000,0,1)+.5*np.clip(d,0,1)**90)[...,None]
    if stars:
        s=rng.random((h,w)); m=(s>.9993)&(E>.03); img[m]+=rng.random((m.sum(),1))*2.2
    g=(E<0); img[g]=H(ground)
    cv2.imwrite(f'{A}/hdri/{name}.hdr',img[...,::-1].astype(np.float32))
sky('kloofendal_48d_partly_cloudy_puresky','#1f6fd6','#4fa4f0','#bfe3fb','#8fa877',1,'#ffffff','#fff0d0',60,.85)
sky('belfast_sunset_puresky','#4a5fb8','#e79a86','#ffcf8a','#ffcf8a',.9,'#ffd0b0','#ffb060',40,.18)
sky('qwantani_dusk_2_puresky','#2b2f73','#8a5fa8','#ff9e80','#5a4a60',.8,'#d79ac0','#ff9060',8,.05)
sky('rogland_clear_night','#070c26','#101b46','#26346e','#10162c',0,'#fff','#9fb8ff',0,.8,1)
sky('lythwood_room','#fff1dc','#f0dcc2','#d9bd9c','#b08d6a',0,'#fff','#fff4e0',12,.7,0,1024)
N=1024
def save(name,col,height,rough,ns=2.):
    d=f'{A}/tex/{name}'; os.makedirs(d,exist_ok=True); height=height.astype(np.float32)
    gx=(np.roll(height,-1,1)-np.roll(height,1,1))*ns*8; gy=(np.roll(height,-1,0)-np.roll(height,1,0))*ns*8
    n=np.dstack([-gx,gy,np.ones_like(gx)]); n/=np.linalg.norm(n,axis=2,keepdims=True)
    q=[cv2.IMWRITE_JPEG_QUALITY,93]
    cv2.imwrite(d+'/diff.jpg',np.clip(col[...,::-1]*255,0,255).astype(np.uint8),q); cv2.imwrite(d+'/nor.jpg',((n[...,::-1]*.5+.5)*255).astype(np.uint8),q)
    cv2.imwrite(d+'/rough.jpg',np.clip(np.broadcast_to(rough,(N,N))*255,0,255).astype(np.uint8),q)
S=lambda h:np.array([int(h[i:i+2],16)/255 for i in(1,3,5)],np.float32)
def two(a,b,m): return S(a)+(S(b)-S(a))*np.clip(m,0,1)[...,None]
def fine(s,b=64): return noise(N,N,4,.7,b,s)
# grass: thousands of drawn blades, wrapping at the edges
g=np.zeros((N,N,3),np.float32)+S('#4f7f2c'); hg=np.zeros((N,N),np.float32)
for i in range(26000):
    x,y=rng.integers(0,N,2); L=rng.uniform(10,26); a=rng.uniform(0,2*np.pi); c=S(['#5f9a34','#79b545','#8cc653','#4d8229'][rng.integers(4)])*rng.uniform(.85,1.15); hv=float(i/26000)
    for ox in(0,-N) if x>N-30 else (0,):
        for oy in(0,-N) if y>N-30 else (0,):
            p=(int(x+ox),int(y+oy)); q=(int(x+ox+L*np.cos(a)),int(y+oy+L*np.sin(a))); cv2.line(g,p,q,tuple(map(float,c)),2,cv2.LINE_AA); cv2.line(hg,p,q,hv,2,cv2.LINE_AA)
save('leafy_grass',g,cv2.GaussianBlur(hg,(3,3),0)*.25,.95)
n=fine(1,128); save('asphalt_02',two('#6d6e72','#8d8e92',(n-.3)*2),n*.35,.92)
n=fine(2,16); save('concrete_floor_02',two('#b9b6ae','#d2cfc7',(n-.3)*2.2),fine(3,128)*.12,.9)
def tiles(nx,ny,gap,stag=0):
    y,x=np.mgrid[0:N,0:N]/N; r=np.floor(y*ny); u=(x*nx+(r%2)*stag)%nx; ix=np.floor(u); fx=u-ix; fy=y*ny-r; a=np.minimum(np.minimum(fx,1-fx)/nx,np.minimum(fy,1-fy)/ny)
    return np.clip((a-gap)/.004,0,1),(ix*7+r*13)
def pertile(idx,s): r=np.random.default_rng(s).random(997); return r[(idx.astype(int)*31)%997]
m,i=tiles(4,12,.004,.5); v=pertile(i,1); save('red_brick_03',two('#c9beb0','#000000',m*0)*(1-m[...,None])+two('#9a4a36','#c0674a',v+fine(4)*.3-.15)*m[...,None],m*.35+fine(4,128)*.06,.9)
y,x=np.mgrid[0:N,0:N]/N
def wood(name,a,b,rows,s,ro):
    m,i=tiles(2,rows,.0016,.5); v=pertile(i,s); gr=cv2.resize(noise(N,N,5,.6,8,s),(N*5,N))[:, :N]; gr=cv2.GaussianBlur(noise(N,N,6,.7,64,s+1),(0,0),sigmaX=22,sigmaY=.6)
    save(name,two(a,b,v*.7+(gr-gr.mean())*9*.35+.15)*(.55+.45*m[...,None]),m*.12+gr*.2,ro)
wood('laminate_floor_02','#b98753','#d9aa72',8,11,.45); wood('wood_planks','#9a7048','#c0925f',6,12,.8)
n=fine(6,24); save('painted_plaster_wall',two('#eeeae2','#fbf8f2',(n-.3)*2),fine(7,64)*.10,.92)
fy=(y*12)%1; r=np.floor(y*12); fx=(x*10+(r%2)*.5)%1; hh=np.sin(fx*np.pi)*.5+(1-fy)*.35; v=pertile(np.floor(x*10+(r%2)*.5)%10+r*17,4); save('roof_tiles_14',two('#a8a29c','#d8d2ca',v*.6+.2+fine(8)*.3-.1)*(.6+.4*np.clip(fy*6,0,1))[...,None],hh*1.3,.8,1.2)
m,i=tiles(4,4,.004); save('floor_tiles_06',two('#d9d6cf','#f0ede6',pertile(i,5)*.5+.4)*(.72+.28*m[...,None]),m*.2,.35)
m,i=tiles(4,8,.004,.5); save('rectangular_paving',two('#bdb3a4','#dcd2c2',pertile(i,6)+fine(9)*.3-.15)*(.65+.35*m[...,None]),m*.3+fine(9,128)*.06,.9)
n=fine(10,160); save('dirty_carpet',two('#cfc8be','#efe9e0',(n-.25)*2),n*.5,1.)
