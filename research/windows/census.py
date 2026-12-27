"""Independent Windows re-evaluation of the frozen dsh-phaselens 0.1 dataset.

Run from the same isolated bench/ directory as reference.py. No HTTP requests.
The intermediate GZIP blocks stay in the temporary directory, outside the project.
"""
import argparse
import csv
import gzip
import hashlib
import json
import os
from pathlib import Path
import re
import sys
import time
import warnings
from reference import init


def sha(data):
    return hashlib.sha256(data).hexdigest()


def read_gz(path):
    with gzip.open(path, 'rt', encoding='utf8') as f:
        return json.load(f)


def verify_psap(source):
    expected = '598a2c8d929eb0c458859fee143252f238053330e93f66857fdd7638c0ca02f3'
    assert sha(source.read_bytes()) == expected
    with source.open('r', encoding='ascii', newline='') as f:
        data = list(csv.reader(f, delimiter='\t'))
    assert data.pop(0) == ['UniProt', 'aa', 'sv', 'sha256', 'psap', 'rank']
    assert len(data) == 20372
    result = {r[0]: r[1:] for r in data}
    assert len(result) == len(data)
    return result


def run(mode, root, work, psap):
    import psutil
    import numpy as np
    started = time.perf_counter()
    p = psutil.Process()
    out = work / mode
    out.mkdir(parents=True, exist_ok=True)
    index = root / 'catalog.json.gz'
    assert sha(index.read_bytes()) == 'be88cc40b826ffa565ea7fb439fa7822e8538e2238829cbb58cc9fb2ed88b20d'
    cat = read_gz(index)
    assert cat['uniprot'] == '2026_04' and len(cat['rows']) == 37714
    registry = {r[0]: r for r in cat['rows']}
    assert len(registry) == 37714
    ignored = seen = count = residues = 0
    counts = {9606: 0, 10090: 0}
    total_residues = {9606: 0, 10090: 0}
    sha_list = hashlib.sha256()
    if mode == 'psap':
        pool = verify_psap(psap)
    else:
        predict = init(mode, out)
        if mode == 'meta':
            import metapredict as mp
        if mode == 'cat':
            warnings.filterwarnings('once', message='X has feature names, but StandardScaler')
    for block in range(295):
        series = {}
        rows = []
        for acc, seq, *_ in read_gz(root / ('part-%d.json.gz' % block)):
            r = registry.pop(acc)
            tax, n, version = r[2], r[3], r[6]
            supported = bool(re.fullmatch('[ACDEFGHIKLMNPQRSTVWY]{21,50000}', seq))
            assert (r[11], n, supported) == (block, len(seq), r[13])
            seen += 1
            if not supported:
                assert r[10] is None
                ignored += 1
                continue
            digest = sha(seq.encode('ascii'))
            if mode == 'psap':
                if tax != 9606:
                    assert r[10] is None
                    continue
                aa, sv, fingerprint, probability, rank = pool.pop(acc)
                assert (int(aa), int(sv), fingerprint) == (n, version, digest)
                assert r[10] == [round(float(probability), 10), float(rank)]
            counts[tax] += 1
            total_residues[tax] += n
            count += 1
            residues += n
            sha_list.update(('%s\t%d\t%d\t%s\n' % (acc, tax, version, digest)).encode('ascii'))
            rows.append([acc, tax, version, n, digest])
            series[acc] = (r[5], seq)
        if mode == 'psap':
            continue
        dest = out / ('part-%d.gz' % block)
        tmp = dest.with_suffix('.partial')
        values = []
        if mode == 'meta':
            for row in rows:
                seq = series[row[0]][1]
                for v in ('V3', 'V2'):
                    obj = mp.predict_disorder(seq, version=v, device='cpu', round_values=True,
                                              return_domains=True, silence_warnings=True,
                                              show_progress_bar=False)
                    assert obj.sequence == seq and len(obj.disorder) == len(seq)
                    scaled = np.asarray(obj.disorder, dtype=np.float64) * 10000
                    q = np.rint(scaled)
                    assert np.all((q >= 0) & (q <= 10000)) and np.max(np.abs(scaled-q)) < 0.01
                    values.append(q.astype('<u2').tobytes())
                    row.append([[int(a), int(b)] for a, b in obj.disordered_domain_boundaries])
        if mode == 'cat':
            for i in range(0, len(rows), 24):
                batch = rows[i:i+24]
                seg = {r[0]: series[r[0]] for r in batch}
                ans = predict(seg)
                assert list(ans) == list(seg)
                for row in batch:
                    d = ans[row[0]]
                    curve = np.asarray(d['scores'], dtype='<f8')
                    assert len(curve) == row[3] and np.isfinite(curve).all()
                    row.append(float(d['globalScore']))
                    values.append(curve.tobytes())
        with gzip.open(tmp, 'wb', compresslevel=1) as f:
            f.write(json.dumps([mode, block, rows], allow_nan=False, separators=(',', ':')).encode('ascii')+b'\n')
            for chunk in values:
                f.write(chunk)
        os.replace(tmp, dest)
        if block % 10 == 0 or block == 294:
            print(mode, block+1, count, residues, round(time.perf_counter()-started, 1),
                  round(p.memory_info().rss / 2**20, 1), 'MiB', flush=True)
    assert not registry and seen == 37714 and ignored == 106
    if mode == 'psap':
        assert not pool and count == 20372
    else:
        assert count == 37608 and residues == 21223316
    result = dict(mode=mode, version=sys.version.split()[0], reviewed=seen, excluded=ignored,
                  checked=count, residues=residues, sequencesByTaxon=counts,
                  residuesByTaxon=total_residues, fingerprint=sha_list.hexdigest(),
                  elapsed=round(time.perf_counter()-started, 3), cpu=round(time.process_time(), 3),
                  peakWorkingSetMiB=round(p.memory_info().peak_wset / 2**20, 2))
    (out / 'reference.json').write_text(json.dumps(result, indent=2)+'\n', encoding='utf8')
    print('PASS', json.dumps(result), flush=True)


if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('mode', choices=['meta', 'cat', 'psap'])
    parser.add_argument('corpus', type=Path)
    parser.add_argument('work', type=Path)
    parser.add_argument('--psap', type=Path, default=Path('bench/out/human/results.tsv'))
    args = parser.parse_args()
    if not __debug__:
        raise RuntimeError('Assertions disabled')
    run(args.mode, args.corpus.resolve(), args.work.resolve(), args.psap.resolve())
