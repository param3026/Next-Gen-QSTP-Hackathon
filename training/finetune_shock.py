"""Continue the published OpenDecider adapter on synthetic GCC shock-action cases."""
import argparse
import ast
import csv
import json
import math
import random
import shutil
from pathlib import Path

import torch
from opendecider.prompt import chat_ids, render
from peft import PeftModel, prepare_model_for_kbit_training
from transformers import AutoModelForCausalLM, AutoTokenizer, BitsAndBytesConfig

ROOT = Path(__file__).resolve().parents[1]
BASE_ID = "Qwen/Qwen3-4B-Instruct-2507"
# Each class has two training descriptions and an independently worded test case.
# These are constructed decisions for a hackathon demo, not field adjudications.
CASES = {
    "CONTINUE": [
        "The original delivery slot is confirmed. Cooling is stable and the receiver has ample shelf-life margin.",
        "The queue has cleared. The receiving warehouse accepts the scheduled load and all temperatures are in specification.",
        "Dispatch has reconfirmed the booked dock. The logger and ETA are within the original acceptance window."],
    "REROUTE": [
        "The booked depot is unavailable. Another refrigerated store can take the entire intact consignment before its deadline.",
        "The usual corridor is closed. A second cold warehouse has confirmed space via an open road; no retailer can take delivery today.",
        "The manifest's destination has lost power. A replacement cold room across town has a confirmed slot for this truck."],
    "PRIORITY_DELIVERY": [
        "Retail has agreed to receive the safe lot immediately. Passing through the hub would miss the sale window.",
        "The grocer can accept the full shipment now. The refrigerated warehouse queue would consume its remaining retail margin.",
        "A supermarket buyer and unloading crew are waiting. This lot still passes intake today, but tomorrow's warehouse transfer would be too late."],
    "RELEASE_RESERVE": [
        "A supply gap starts today. The strategic stockpile contains the required product and can cover demand before fresh imports arrive.",
        "All incoming trucks are delayed and local producers need two days. The public buffer store has enough matching inventory available now.",
        "Shops will run short tonight. Replacement production arrives next week; existing government contingency stocks can fill today's orders."],
    "LOCAL_RAMP_UP": [
        "The import shortfall will last a week. The reserve is empty; a domestic producer has confirmed spare output before the shortage begins.",
        "There is no alternative shipment or buffer inventory. Nearby farms can supply the missing volume on time by increasing production.",
        "A sustained dairy deficit begins in three days. Emergency stocks are exhausted, and a national dairy can add a shift tomorrow."],
    "DISPOSE": [
        "QA physically inspected the lot, rejected it for consumption, and signed the write-off. No salvage channel is approved.",
        "The competent inspector signed a final condemnation for this batch. It cannot enter any food distribution channel.",
        "The batch has a documented final rejection and physical QA authorization for destruction. Sale, transfer and donation are prohibited."],
}


def examples():
    tree = ast.parse((ROOT / "backend/intelligence/opendecider.py").read_text(encoding="utf-8"))
    schema = next(ast.literal_eval(node.value) for node in tree.body
                  if isinstance(node, ast.AnnAssign) and node.target.id == "SHOCK_TRIAGE_QUESTIONS")
    question = schema["shock_action"]
    with (ROOT / "data/disruption_events.csv").open(encoding="utf-8-sig") as src:
        events = list(csv.DictReader(src))
    with (ROOT / "data/response_options.csv").open(encoding="utf-8-sig") as src:
        options = list(csv.DictReader(src))
    rows = []
    for event in events:
        test = event["event_id"] == "EVT-004"
        for option in options:
            if option["event_id"] != event["event_id"]:
                continue
            label = option["action_verb"]
            for evidence in CASES[label][2:] if test else CASES[label][:2]:
                state = f"{event['title']}. Node {event['affected_node_id']}. " + evidence
                rows.append(dict(event=event["event_id"], state=state, label=label,
                                 split="test" if test else "train", provenance="synthetic"))
    return question, rows


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--base", required=True)
    parser.add_argument("--adapter", type=Path, required=True)
    parser.add_argument("--output", type=Path, required=True)
    args = parser.parse_args()
    args.output.mkdir(parents=True, exist_ok=False)
    torch.manual_seed(3026)
    question, rows = examples()
    names = list(question["criteria"])
    tokenizer = AutoTokenizer.from_pretrained(args.base)
    quant = BitsAndBytesConfig(load_in_4bit=True, bnb_4bit_quant_type="nf4",
                               bnb_4bit_use_double_quant=True, bnb_4bit_compute_dtype=torch.bfloat16)
    base = AutoModelForCausalLM.from_pretrained(args.base, device_map={"": 0}, dtype=torch.bfloat16,
                                                quantization_config=quant, attn_implementation="sdpa")
    base.config.use_cache = False
    base = prepare_model_for_kbit_training(base, gradient_checkpointing_kwargs={"use_reentrant":False})
    model = PeftModel.from_pretrained(base, str(args.adapter), is_trainable=True)
    model.print_trainable_parameters()
    letters = [tokenizer.encode(chr(65+i), add_special_tokens=False)[0] for i in range(len(names))]
    for row in rows:
        prompt = render("text: " + row["state"] + ".", question["instructions"], question["criteria"])
        row["ids"] = chat_ids(tokenizer, prompt)

    def logits(row):
        x = torch.tensor([row["ids"]], device="cuda")
        return model(input_ids=x, logits_to_keep=1).logits[0,-1,letters].float()

    train = [row for row in rows if row["split"] == "train"]
    test = [row for row in rows if row["split"] == "test"]
    @torch.no_grad()
    def evaluate():
        model.eval()
        results = []
        for row in test:
            logp = logits(row).log_softmax(0)
            results.append(dict(label=row["label"], predicted=names[int(logp.argmax())],
                                nll=-float(logp[names.index(row["label"])])))
        return results

    before = evaluate()
    model.train()
    optimizer = torch.optim.AdamW((p for p in model.parameters() if p.requires_grad), lr=1e-5)
    random.Random(3026).shuffle(train)
    losses = []
    for step, row in enumerate(train, 1):
        loss = -logits(row).log_softmax(0)[names.index(row["label"])]
        if not math.isfinite(float(loss.detach())):
            raise RuntimeError("Nonfinite training loss")
        (loss / 2).backward()
        losses.append(float(loss.detach()))
        if step % 2 == 0:
            torch.nn.utils.clip_grad_norm_(model.parameters(), 1.0)
            optimizer.step()
            optimizer.zero_grad(set_to_none=True)
            print(f"Update {step//2}/{len(train)//2}: loss {sum(losses[-2:])/2:.4f}", flush=True)
    after = evaluate()
    model.peft_config["default"].base_model_name_or_path = BASE_ID
    model.save_pretrained(args.output, save_embedding_layers=False)
    shutil.copyfile(args.adapter / "opendecider.json", args.output / "opendecider.json")
    model.load_adapter(str(args.output), adapter_name="reloaded")
    model.set_adapter("reloaded")
    check = evaluate()
    if any(a["predicted"] != b["predicted"] or abs(a["nll"]-b["nll"]) > 0.002
           for a, b in zip(after, check)):
        raise RuntimeError("Reloaded adapter predictions differ")
    report = dict(base=BASE_ID, source_adapter=args.adapter.name,
                  gpu=torch.cuda.get_device_name(), examples=len(train), updates=len(train)//2,
                  seed=3026, learning_rate=1e-5, epochs=1, held_out_event="EVT-004",
                  loss=losses, baseline=before, fine_tuned=after, reload_verified=True)
    (args.output / "evaluation.json").write_text(json.dumps(report, indent=2), encoding="utf-8")
    with (args.output / "examples.jsonl").open("w", encoding="utf-8") as out:
        for row in rows:
            out.write(json.dumps({k:v for k,v in row.items() if k != "ids"}) + "\n")
    print(json.dumps(report), flush=True)


if __name__ == "__main__":
    main()

