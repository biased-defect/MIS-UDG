"""Measure peak solver heap separately from the timed runs."""
import csv, pathlib, sys, subprocess
base=pathlib.Path(__file__).resolve().parent
with (base/'runs.csv').open() as source:
    rows=list(csv.DictReader(source))
for r in rows:
    if r['status']!='ok':
        continue
    file=base/'inputs'/'{kind}-{n}-{seed}.txt'.format(**r)
    size,count=subprocess.check_output([sys.argv[1],r['method']],input=file.read_bytes(),timeout=15).split()
    assert int(count)==int(r['size'])
    r['heapBytes']=int(size)
with (base/'measurements.csv').open('w',newline='') as out:
    fields=[k for k in rows[0] if k!='peakKiB']
    writer=csv.DictWriter(out,fields,extrasaction='ignore')
    writer.writeheader()
    writer.writerows(rows)
