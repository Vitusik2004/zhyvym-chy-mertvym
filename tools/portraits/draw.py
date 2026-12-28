#!/usr/bin/env python3
"""Portraits for the wanted posters (game/wp): the 3D picture of a person from game/p becomes a frame of an old hand-drawn anime.
  python3 draw.py                       everybody from who.py who has no portrait yet
  python3 draw.py marta:5 irma:9        once more, with other seeds
  python3 draw.py --put marta:5 luka    the chosen pictures go into the game (game/wp and the list DRAWN in game/wanted.js)
Pictures wait in .sync/portraits; look at every one before --put: face, hands, modest clothes, nobody else's heroes.
Needs: pip install torch diffusers transformers accelerate peft pillow; ANIME = folder with an SDXL anime model in the diffusers format, FAST = file with an 8-step LoRA for SDXL.
A portrait takes about a minute on four cores with AMX and 10 GB of memory."""
import base64,io,json,os,re,sys,time,zlib
import numpy as np
from PIL import Image,ImageDraw
HERE=os.path.dirname(os.path.abspath(__file__));ROOT=os.path.dirname(os.path.dirname(HERE));P=os.path.join(ROOT,'game','p','');OUT=os.path.join(ROOT,'.sync','portraits','');W,H=1024,896
sys.path.insert(0,HERE);sys.dont_write_bytecode=True
from who import A
STYLE='anime screencap, 1990s (style), retro artstyle, bold black outlines, flat cel shading, anime coloring, vivid colors, masterpiece, high score, great score, absurdres, safe'
NOT='lowres, bad anatomy, bad hands, text, error, extra digits, fewer digits, cropped head, worst quality, low quality, low score, bad score, signature, watermark, username, blurry, 3d, realistic, photo, chibi, nude, cleavage, border, frame, suggestive'
# --- the rough sketch the model paints over: a place in flat colours and the person cut out of the picture of the game
PLACE={'day':((58,132,210),(168,216,240),(40,112,168),(118,82,56)),'dusk':((196,92,70),(250,190,110),(120,70,90),(96,60,48)),'dawn':((110,150,210),(252,214,160),(70,130,170),(118,82,56)),'storm':((58,66,84),(120,130,146),(44,62,80),(70,60,58)),
 'night':((20,26,60),(52,66,120),(20,36,70),(50,42,52)),'snow':((150,184,214),(222,234,244),(236,242,248),(200,214,228)),'sand':((96,168,220),(250,226,176),(224,184,116),(196,150,90)),'jungle':((110,180,170),(200,226,170),(70,130,80),(60,100,60)),
 'cave':((26,36,56),(50,70,96),(30,52,72),(44,44,58)),'forge':((60,34,34),(170,84,44),(80,46,40),(56,40,40)),'room':((120,84,58),(168,122,82),(110,76,54),(92,62,46)),'red':((90,24,34),(200,80,56),(70,26,36),(48,24,30)),
 'green':((90,160,210),(190,226,220),(104,164,84),(84,130,70)),'mist':((150,164,180),(206,214,222),(150,166,182),(110,120,134)),'deep':((14,48,84),(34,110,140),(20,70,100),(24,50,70))}
def place(k,seed):
    a,b,c,d=[np.array(v,float) for v in PLACE[k]];z=np.zeros((H,W,3));hz=int(H*.7)
    for y in range(H):z[y]=a*(1-y/hz)+b*(y/hz) if y<hz else c*(1-.25*(y-hz)/(H-hz))
    i=Image.fromarray(z.astype('uint8'));g=ImageDraw.Draw(i);r=np.random.RandomState(seed)
    if k not in('night','cave','forge','room','red','deep'):
        cc=tuple(int(v) for v in np.clip(b*.35+np.array([250,250,250])*.65,0,255)) if k not in('storm','dusk') else tuple(int(v) for v in b)
        for _ in range(5):
            x0,y0,s=r.uniform(0,W),r.uniform(60,hz*.75),r.uniform(60,140)
            for _ in range(14):
                x=x0+r.normal(0,s*.8);y=y0-abs(r.normal(0,s*.3));q=s*r.uniform(.22,.5);g.ellipse((x-q,y-q*.7,x+q,y+q*.7),fill=cc)
    if k in('day','dawn','dusk','storm'):
        for x in range(-10,W,104):g.rectangle((x,int(H*.85),x+42,H),fill=tuple(int(v) for v in d),outline=(40,26,20),width=4)
    return i
def person(i):
    if '+' not in i:return Image.open(P+i+'.webp').convert('RGBA')
    a,b=[Image.open(P+k+'.webp').convert('RGBA') for k in i.split('+')];t=Image.new('RGBA',(820,560))
    # two people side by side; workers get a shirt and an apron
    for f,x,y,shirt in((a.transpose(Image.FLIP_LEFT_RIGHT),0,35,(70,74,92,255)),(b,345,20,(214,206,186,255))):
        w,h=f.size;o=Image.new('RGBA',f.size);d=ImageDraw.Draw(o);d.polygon([(w*.13,h*.66),(w*.33,h*.545),(w*.72,h*.545),(w*.9,h*.66),(w*.9,h),(w*.1,h)],fill=shirt);d.polygon([(w*.34,h*.6),(w*.7,h*.6),(w*.78,h),(w*.26,h)],fill=(122,72,36,255))
        m=f.split()[3];f.paste(o,(0,0),o);f.putalpha(m);t.alpha_composite(f,(x,y))
    return t.crop((0,0,820,545))
def sketch(j,seed):
    b=place(j['pl'],seed).convert('RGBA');f=person(j['i']);z=j.get('z',1.);h=int(H*z);f=f.resize((round(f.width*h/f.height),h),3)
    if j.get('r'):f=f.rotate(j['r'],resample=3,expand=True)
    x=(W-f.width)//2;y=H-h+int(H*(z-1)*.9)-((f.height-h)//2-int(H*.03) if j.get('r') else 0);t=Image.new('RGBA',(W,H));t.paste(f,(x,y));b.alpha_composite(t);return b.convert('RGB')
def pairs(L):return [(t.split(':')[0],int(t.split(':')[1]) if ':' in t else None) for t in L]
def path(k,s):return OUT+k+('' if s is None else '~%d'%s)+'.png'
def put(L):
    G=os.path.join(ROOT,'game','wp','');os.makedirs(G,exist_ok=True)
    for k,s in L:
        b=io.BytesIO();Image.open(path(k,s)).convert('RGB').resize((800,700),Image.LANCZOS).save(b,'WEBP',quality=76,method=6);open(G+k+'.js','w').write('GAME.put("wp/%s.webp","%s");\n'%(k,base64.b64encode(b.getvalue()).decode()))
    f=os.path.join(ROOT,'game','wanted.js');s=open(f,encoding='utf8').read();have=[k for k in re.findall(r"^(\w+):\['",s,re.M) if os.path.exists(G+k+'.js')]
    n,c=re.subn(r"const DRAWN=new Set\('[^']*'",lambda m:"const DRAWN=new Set('"+' '.join(have)+"'",s);assert c==1,'game/wanted.js: DRAWN';open(f,'w',encoding='utf8').write(n);print(len(have),'portraits in the game')
def draw(L):
    import torch
    from diffusers import StableDiffusionXLImg2ImgPipeline as I2I,EulerDiscreteScheduler
    q=I2I.from_pretrained(os.environ['ANIME'],torch_dtype=torch.bfloat16);d,f=os.path.split(os.path.abspath(os.environ['FAST']));q.load_lora_weights(d,weight_name=f);q.fuse_lora();q.unload_lora_weights()
    q.scheduler=EulerDiscreteScheduler.from_config(q.scheduler.config,timestep_spacing='trailing',prediction_type='epsilon');q.vae.to(torch.float32);q.unet.to(memory_format=torch.channels_last);q.set_progress_bar_config(disable=True)
    def enc(T):
        # a long description goes in pieces: the model reads only 77 words at a time
        E=[];pool=None
        for t in T:
            e,_,p,_=q.encode_prompt(t,device='cpu',num_images_per_prompt=1,do_classifier_free_guidance=False);E.append(e);pool=p if pool is None else pool
        return torch.cat(E,1),pool
    def lean(pipe,i,t,k):
        # the words that must not come true are asked only in the first steps: a third faster, the same picture
        if i==3:
            pipe._guidance_scale=0.
            for n in('prompt_embeds','add_text_embeds','add_time_ids'):k[n]=k[n].chunk(2)[-1]
        return k
    for k,s in L:
        t=time.time();j=A[k];seed=zlib.crc32(k.encode())%9999 if s is None else s
        with torch.no_grad():
            e,p=enc([j['p'],j['bg']+', '+STYLE]);ne,np_=enc([NOT+(', adult' if j.get('kid') else ', child'),'worst quality, low quality'+(', large breasts, huge breasts, curvy, tight clothes' if '1girl' in j['p'][:14] else '')])
            x=torch.from_numpy(np.array(sketch(j,seed))).float().permute(2,0,1)[None]/127.5-1;z=(q.vae.encode(x).latent_dist.mode()*q.vae.config.scaling_factor).to(torch.bfloat16)
            l=q(image=z,strength=j.get('s',.9),prompt_embeds=e,pooled_prompt_embeds=p,negative_prompt_embeds=ne,negative_pooled_prompt_embeds=np_,num_inference_steps=10,guidance_scale=1.8,generator=torch.Generator().manual_seed(seed),output_type='latent',callback_on_step_end=lean,callback_on_step_end_tensor_inputs=['latents','prompt_embeds','add_text_embeds','add_time_ids']).images
            y=q.vae.decode(l.float()/q.vae.config.scaling_factor).sample[0]
        os.makedirs(OUT,exist_ok=True);Image.fromarray(((y/2+.5).clamp(0,1)*255).permute(1,2,0).round().byte().numpy()).save(path(k,s));print(path(k,s),round(time.time()-t),'s',flush=True)
if __name__=='__main__':
    a=sys.argv[1:]
    if a[:1]==['--put']:put(pairs(a[1:]))
    else:draw(pairs(a) or [(k,None) for k in A if not os.path.exists(os.path.join(ROOT,'game','wp',k+'.js')) and not os.path.exists(path(k,None))])
