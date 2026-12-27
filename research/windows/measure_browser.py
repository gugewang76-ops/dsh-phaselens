"""Measure only the disposable test host and the browser spawned by its UI runner."""
import json
import os
import queue
import statistics
import sys
import threading
import time

import psutil

if os.name != 'nt':
    raise RuntimeError('Windows private bytes required')

ui = psutil.Process(int(sys.argv[2]))
# Windows virtual environments may keep a python.exe launcher between us and Node.
launcher = psutil.Process(os.getppid())
if ui.pid not in (launcher.pid, launcher.ppid()):
    raise RuntimeError('Expected a sampler launched by the isolated UI test')
host = psutil.Process(int(sys.argv[1]))
if host.ppid() != ui.ppid():
    raise RuntimeError('Expected the browser runner and the DSH host to have a shared test parent')

events = queue.Queue()

def commands():
    for line in sys.stdin:
        events.put(line.strip())
    events.put('quit')

threading.Thread(target=commands, daemon=True).start()

def snapshot():
    # Browser is a descendant of the test Node process. Skip its Python sampler.
    browser = [p for p in ui.children(recursive=True) if p.pid != os.getpid()]
    service = [host, *host.children(recursive=True)]
    sizes = {}
    for group, processes in [('edge', browser), ('dsh', service)]:
        total = 0
        used = 0
        for proc in processes:
            try:
                if group == 'edge' and proc.name().lower() not in ['msedge.exe', 'chrome.exe']:
                    continue
                total += proc.memory_info().private
                used += 1
            except (psutil.NoSuchProcess, psutil.AccessDenied):
                continue
        if not used:
            raise RuntimeError('Missing ' + group + ' processes')
        sizes[group] = total / (1024 * 1024)
        sizes[group + 'Count'] = used
    sizes['total'] = sizes['edge'] + sizes['dsh']
    return sizes

def sample():
    now = time.perf_counter()
    return now, snapshot()

print('ready', flush=True)
active = []
while True:
    try:
        line = events.get(timeout=0.10)
    except queue.Empty:
        if active:
            active.append(sample())
        continue
    if line == 'quit':
        break
    if line == 'begin':
        active = [sample()]
        print('ready', flush=True)
        continue
    if line != 'end' or not active:
        raise RuntimeError('Unexpected command')
    active.append(sample())
    out = dict(samples=len(active), seconds=round(active[-1][0] - active[0][0], 3))
    for field in ('edge', 'dsh', 'total', 'edgeCount', 'dshCount'):
        values = [row[field] for _, row in active]
        out[field] = [round(v, 2) for v in (min(values), statistics.median(values), max(values), values[-1])]
    print(json.dumps(out), flush=True)
    active = []
