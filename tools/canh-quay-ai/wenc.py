import torch,os
from transformers import UMT5EncoderModel,AutoTokenizer
from wjobs import W
T=AutoTokenizer.from_pretrained('wan/tokenizer');M=UMT5EncoderModel.from_pretrained('wan/text_encoder',torch_dtype=torch.bfloat16)
os.makedirs('wemb',exist_ok=True)
with torch.inference_mode():
    for k,(i,p) in W.items():
        x=T([p],padding='max_length',max_length=512,truncation=True,return_tensors='pt');n=int(x.attention_mask.sum());e=M(x.input_ids,x.attention_mask).last_hidden_state
        o=torch.zeros_like(e);o[:,:n]=e[:,:n];torch.save(o.clone(),f'wemb/{k}.pt');print(k,n,flush=True)
