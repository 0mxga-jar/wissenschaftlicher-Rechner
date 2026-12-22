import os, re, subprocess, sys, time
import xml.etree.ElementTree as ET
os.makedirs('shots', exist_ok=True)
fails = []
def sh(c, t=60):
    r = subprocess.run(['adb', 'shell', c], capture_output=True, text=True, timeout=t); return r.stdout + r.stderr
def shot(n):
    d = subprocess.run(['adb', 'exec-out', 'screencap', '-p'], capture_output=True, timeout=60).stdout
    open(f'shots/{n}.png', 'wb').write(d)
def check(name, ok, info=''):
    print(('OK   ' if ok else 'FAIL ') + name, info, flush=True)
    if not ok: fails.append(name)
def nodes():
    for _ in range(6):
        sh('rm -f /sdcard/d.xml'); o = sh('uiautomator dump /sdcard/d.xml'); x = sh('cat /sdcard/d.xml')
        if '<hierarchy' in x:
            out = []
            for n in ET.fromstring(x[x.index('<?xml'):]).iter('node'):
                b = list(map(int, re.findall(r'\d+', n.get('bounds'))))
                out.append((n.get('text') or '', n.get('content-desc') or '', b, n.get('package')))
            return out
        time.sleep(1)
    print('dump failed', o); return []
def find(label, ns=None):
    for t, d, b, _ in ns or nodes():
        if t == label or d == label or (label.endswith('*') and (t.startswith(label[:-1]) or d.startswith(label[:-1]))): return ((b[0]+b[2])//2, (b[1]+b[3])//2)
def tap(p): sh(f'input tap {p[0]} {p[1]}')
def click(label, wait=0.6):
    p = find(label)
    check(f'gefunden: {label}', p is not None, '' if p else str([n[:2] for n in nodes() if n[0] or n[1]])[:600])
    if p: tap(p); time.sleep(wait)
    return p
def hold(label):
    p = find(label); check(f'gefunden: {label}', p is not None)
    if p: sh(f'input swipe {p[0]} {p[1]} {p[0]} {p[1]} 900'); time.sleep(1)
def crash():
    c = subprocess.run(['adb', 'logcat', '-d', '-b', 'crash'], capture_output=True, text=True).stdout
    return c
def done():
    c = crash(); check('kein Absturz', 'io.github.omxga' not in c, c[-3000:] if 'io.github.omxga' in c else '')
    print('FEHLER:', fails); sys.exit(1 if fails else 0)
