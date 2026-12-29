import torch,sys,time,os
from PIL import Image
from diffusers import AutoencoderKLWan
dt=torch.bfloat16;vae=AutoencoderKLWan.from_pretrained('wan',subfolder='vae',torch_dtype=dt)
vae.enable_tiling(tile_sample_min_height=704,tile_sample_min_width=688,tile_sample_stride_height=704,tile_sample_stride_width=592)
with torch.inference_mode():
    for a in sys.argv[1:]:
        t=time.time();z=torch.load(f'wemb/{a}.lat').to(dt);print(z.shape,flush=True)
        m=torch.tensor(vae.config.latents_mean).view(1,-1,1,1,1).to(dt);d=torch.tensor(vae.config.latents_std).view(1,-1,1,1,1).to(dt)
        v=vae.decode(z*d+m,return_dict=False)[0][0].float();v=((v.permute(1,2,3,0)/2+.5).clamp(0,1)*255).round().to(torch.uint8).numpy()
        o=f'clip/{a}';os.makedirs(o,exist_ok=True)
        for i,f in enumerate(v): Image.fromarray(f).save(f'{o}/{i:04d}.jpg',quality=95)
        print(a,v.shape,round(time.time()-t),'s',flush=True)
