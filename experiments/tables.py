"""Export all aggregate tables in long form."""
import csv, pathlib, statistics as st
folder=pathlib.Path(__file__).resolve().parent
with (folder/'measurements.csv').open() as src:
    rows=list(csv.DictReader(src))
names=['Uniform','Gaussian-like clusters','Jittered lattice','Horizontal bands','Diagonal bands','Rings','Mixed density','Staggered rows','Five-arm trap']
def average(nums):
    return st.mean(nums) if nums else ''
def median(nums):
    return st.median(nums) if nums else ''
with (folder/'tables.csv').open('w',newline='') as file:
    w=csv.writer(file)
    w.writerow('distribution,n,method,attempts,completed,certified_comparisons,optimal_hits,mean_percent_opt,mean_opt_over_alg,median_ms,median_heap_KiB,mean_solution_size'.split(','))
    for kind in range(-1,9):
        for n in ['All','41','82','164','328','492']:
            for method in 'A B1 B2 C D E F G'.split():
                a=[r for r in rows if (kind==-1 or int(r['kind'])==kind) and (n=='All' or n==r['n']) and r['method']==method]
                s=[r for r in a if r['status']=='ok']
                q=[r for r in s if r['opt']]
                w.writerow([names[kind] if kind>=0 else 'All',n,method,len(a),len(s),len(q),sum(r['opt']==r['size'] for r in q),average([float(r['quality'])*100 for r in q]),average([float(r['ratio']) for r in q]),median([float(r['ms']) for r in s]),median([int(r['heapBytes'])/1024 for r in s]),average([int(r['size']) for r in s])])
