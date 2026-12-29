import torch,sys,time,os,numpy as np
from PIL import Image
from diffusers import WanImageToVideoPipeline,WanTransformer3DModel,AutoencoderKLWan,UniPCMultistepScheduler,GGUFQuantizationConfig
from wjobs import W
dt=torch.bfloat16
tr=WanTransformer3DModel.from_single_file('wan/turbo-q8.gguf',quantization_config=GGUFQuantizationConfig(compute_dtype=dt),config='wan',subfolder='transformer',torch_dtype=dt)
vae=AutoencoderKLWan.from_pretrained('wan',subfolder='vae',torch_dtype=dt)
sc=UniPCMultistepScheduler.from_config(UniPCMultistepScheduler.load_config('wan',subfolder='scheduler'),flow_shift=5.0)
p=WanImageToVideoPipeline(tokenizer=None,text_encoder=None,vae=vae,scheduler=sc,transformer=tr,image_encoder=None,image_processor=None,expand_timesteps=True)
w,h,n=[int(v) for v in os.environ.get('SZ','1280,704,49').split(',')]
with torch.inference_mode():
    for a in sys.argv[1:]:
        k,s=(a.split(':')+['43'])[:2];t=time.time();im=Image.open(W[k][0]).convert('RGB').resize((w,h),3)
        z=p(image=im,prompt_embeds=torch.load(f'wemb/{k}.pt').to(dt),guidance_scale=1.0,num_inference_steps=4,width=w,height=h,num_frames=n,generator=torch.Generator().manual_seed(int(s)),output_type='latent').frames
        torch.save(z,f'wemb/{k}_{s}.lat');print(k,'khử nhiễu',round(time.time()-t),'s',flush=True)
