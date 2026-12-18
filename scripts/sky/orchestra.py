"""Fetch the selected CC0 performances, locked to the source tree in instruments.json."""
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from urllib.parse import quote
import json, hashlib, urllib.request, time

here=Path(__file__).parent
dst=Path(".cache/sky/vsco")
dst.mkdir(exist_ok=True,parents=True)
def pull(item):
    key,rec=item
    out=dst/(key+'.wav')
    def valid(b):
        return hashlib.sha1(b'blob '+str(len(b)).encode()+b'\0'+b).hexdigest()==rec['git_blob']
    if out.is_file() and valid(out.read_bytes()): return
    for retry in range(3):
        try:
            url=base+quote(rec['path'])
            with urllib.request.urlopen(url,timeout=40) as r:
                data=r.read()
            assert valid(data) and data[:4]==b'RIFF',key
            out.write_bytes(data)
            return
        except Exception as e:
            if retry==2: raise
            time.sleep(1+retry)
if __name__=='__main__':
    data=json.loads((here/'instruments.json').read_text())
    base=data['url']
    with ThreadPoolExecutor(max_workers=6) as pool:
        list(pool.map(pull,data['samples'].items()))
    print('Verified',len(data['samples']),'individual instrument recordings.')
