"""Run each algorithm in a fresh process and write raw measurements."""
import pathlib,subprocess,json,argparse
parser=argparse.ArgumentParser()
parser.add_argument("binary")
parser.add_argument("--sizes",nargs="+",type=int,default=[32,64,128])
parser.add_argument("--seeds",nargs="+",type=int,default=[17,42,83])
parser.add_argument("--timeout",type=float,default=5)
parser.add_argument("--eps",type=float,default=.5)
args=parser.parse_args()
folder=pathlib.Path("datasets")
folder.mkdir(exist_ok=True)
with open("raw.jsonl","w") as out:
 for k in range(9):
  for n in args.sizes:
   for seed in args.seeds:
    data=subprocess.check_output([args.binary,"generate",str(k),str(n),str(seed),"1"])
    path=folder/f"{k}-{n}-{seed}.txt"
    path.write_bytes(data)
    opt=None
    for alg in "F A B1 B2 C D E G".split():
     record=dict(file=str(path),algorithm=alg,epsilon=args.eps)
     try:
      r=json.loads(subprocess.check_output([args.binary,alg,str(args.eps)],input=data,timeout=args.timeout))
      if alg=="F":opt=r["size"]
      record.update(r,status="ok",opt=opt,ratio=opt/r["size"] if opt else None)
     except subprocess.TimeoutExpired:record.update(status="timeout")
     print(json.dumps(record),file=out,flush=True)
