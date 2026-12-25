"""Recreate the native experiment. Run from the project root."""
import csv, json, pathlib, subprocess, sys, random, math
base = pathlib.Path(__file__).resolve().parent
exe = str(pathlib.Path(sys.argv[1]).resolve())
(base/'inputs').mkdir(exist_ok=True)
rng=random.Random(2026)
with (base/'runs.csv').open('w',newline='') as out, (base/'solutions.jsonl').open('w') as sols:
    wr=csv.writer(out)
    wr.writerow('kind,n,seed,method,status,size,ms,peakKiB,opt,ratio,quality'.split(','))
    for n in (41,82,164,328,492):
        for kind in range(9):
            for seed in ([17] if kind in (5,7) else [17,42,83]):
                name=f'{kind}-{n}-{seed}'
                data=subprocess.check_output([exe,'generate',str(kind),str(n),str(seed),'1'])
                (base/'inputs'/f'{name}.txt').write_bytes(data)
                points=[tuple(map(float,t.split())) for t in data.splitlines()]
                methods='A B1 B2 C D E F G'.split()
                rng.shuffle(methods)
                results={}
                for method in methods:
                    try:
                        result=json.loads(subprocess.check_output([exe,method,'0.5'],input=data,timeout=1.5))
                    except subprocess.TimeoutExpired:
                        continue
                    ids=result.pop('ids')
                    assert len(set(ids))==result['size']==len(ids)
                    assert all(0<=i<n for i in ids)
                    assert all(math.dist(points[i],points[j])>2 for k,i in enumerate(ids) for j in ids[:k])
                    print(json.dumps(dict(input=name,method=method,ids=ids)),file=sols)
                    results[method]=result
                opt=results.get('F',{}).get('size')
                for method in methods:
                    r=results.get(method)
                    if not r:
                        wr.writerow([kind,n,seed,method,'timeout','','','',opt,'',''])
                        continue
                    s=r['size']
                    assert not opt or s<=opt
                    wr.writerow([kind,n,seed,method,'ok',s,r['ms'],r['peakKiB'],opt,opt/s if opt else '',s/opt if opt else ''])
                out.flush()
                print(name,len(results),flush=True)
