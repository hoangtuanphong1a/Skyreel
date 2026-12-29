import torch,sys,time,hashlib
from PIL import Image
from diffusers import Flux2KleinPipeline
from jobs import J
p=Flux2KleinPipeline.from_pretrained('klein',text_encoder=None,tokenizer=None,torch_dtype=torch.bfloat16)
with torch.inference_mode():
    for a in sys.argv[1:]:
        k,s=(a.split(':')+['1'])[:2];j=J[k];t=time.time();e=torch.load('emb/'+hashlib.md5(j['prompt'].encode()).hexdigest()+'.pt')
        im=[Image.open(r).convert('RGB') for r in j.get('refs',[])] or None
        p(prompt_embeds=e,image=im,width=j['w'],height=j['h'],num_inference_steps=4,guidance_scale=1.0,generator=torch.Generator().manual_seed(int(s))).images[0].save(f'k/{k}_{s}.png');print(a,round(time.time()-t),'s',flush=True)
