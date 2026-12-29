import torch,json,os,hashlib,importlib,sys
from diffusers import Flux2KleinPipeline
from jobs import J
os.makedirs('emb',exist_ok=True);todo=[(k,'emb/'+hashlib.md5(j['prompt'].encode()).hexdigest()+'.pt',j['prompt']) for k,j in J.items()]
todo=[t for t in todo if not os.path.exists(t[1])]
if todo:
    p=Flux2KleinPipeline.from_pretrained('klein',transformer=None,vae=None,torch_dtype=torch.bfloat16)
    with torch.inference_mode():
        for k,f,s in todo: torch.save(p.encode_prompt(prompt=s)[0].clone(),f);print(k,flush=True)
