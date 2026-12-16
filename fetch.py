import concurrent.futures, hashlib, pathlib, sys, time, urllib.request
group=sys.argv[1]
src=pathlib.Path('inventories')/(group+'.sums')
root=pathlib.Path('snapshots')/group
(root/'SHA256SUMS').write_bytes(src.read_bytes())
def download(line):
    sha,path=line.split()
    assert path.startswith('2.3.0+sha256.caf16cb344e202b9/') and '..' not in path
    target=root/path
    target.parent.mkdir(parents=True,exist_ok=True)
    for n in range(6):
        try:
            with urllib.request.urlopen(f'https://lucpommeret.com/tgl-data-{group}-8454-v1/{path}',timeout=60) as response:
                data=response.read()
            assert hashlib.sha256(data).hexdigest()==sha
            target.write_bytes(data)
            return
        except Exception:
            if n==5: raise
            time.sleep(2**n)
with concurrent.futures.ThreadPoolExecutor(6) as pool:
    for n,_ in enumerate(pool.map(download,src.read_text().splitlines())):
        if n%250==0:print(group,n+1,flush=True)
