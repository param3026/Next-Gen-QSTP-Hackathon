"""Serve the tuned adapter using the same NF4 base as the training run."""
import argparse
import json
from pathlib import Path
import string

import torch
import uvicorn
from opendecider import OpenDecider
from opendecider.small import SmallModel
from opendecider.serve import create_app
from peft import PeftModel
from transformers import AutoModelForCausalLM, AutoTokenizer, BitsAndBytesConfig


class LocalSmallModel(SmallModel):
    def __init__(self, base, adapter):
        self.device = "cuda"
        self.tok = AutoTokenizer.from_pretrained(base)
        quant = BitsAndBytesConfig(load_in_4bit=True, bnb_4bit_quant_type="nf4",
                                   bnb_4bit_use_double_quant=True, bnb_4bit_compute_dtype=torch.bfloat16)
        frozen = AutoModelForCausalLM.from_pretrained(base, dtype=torch.bfloat16,
                    device_map={"": 0}, quantization_config=quant, attn_implementation="sdpa")
        self.adapter = PeftModel.from_pretrained(frozen, str(adapter)).eval()
        self.m = self.adapter.get_base_model()
        self.letters = [self.tok.encode(c, add_special_tokens=False)[0] for c in string.ascii_uppercase]
        self.max_input_tokens = self.m.config.max_position_embeddings


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--base", required=True)
    parser.add_argument("--adapter", required=True, type=Path)
    parser.add_argument("--port", required=True, type=int)
    args = parser.parse_args()
    meta = json.loads((args.adapter / "opendecider.json").read_text())
    meta["name"] = args.adapter.name
    model = OpenDecider(LocalSmallModel(args.base, args.adapter), meta)
    uvicorn.run(create_app(model=model), host="127.0.0.1", port=args.port)
