import subprocess, sys, time
sys.path.insert(0, 'ci')
from lib import *
api = int(sys.argv[1]); P = 'io.github.omxga.rechenwerk'; A = f'r{api}-'
print(subprocess.run(['adb', 'install', '-r', 'android/app/build/outputs/apk/release/app-release.apk'], capture_output=True, text=True).stdout)
start = f'am start -W -n {P}/.MainActivity'
print(sh('dumpsys package com.google.android.webview | grep versionName | head -2'))
print(sh(start)); time.sleep(12); shot(A+'01-start')
def wait(*labels, t=60):
    e = time.time() + t
    while time.time() < e:
        n = nodes()
        if any(find(l, n) for l in labels): return n
        time.sleep(1)
    return n
ns = wait('Kehrwert'); print([n[:2] for n in ns if n[0] or n[1]][:60])
check('Rechner geladen', find('Kehrwert', ns) is not None or find('sin', ns) is not None)
def k(*l):
    for x in l:
        p = find(x, ns); check(f'Taste {x}', p is not None)
        if p: tap(p); time.sleep(.35)
k('Shift', '1'); time.sleep(1); shot(A+'02-molmasse'); m = nodes(); check('kein Fehlklick im Dialog', any(n[0].startswith('Elemente und Anzahl') for n in m), str([n[:2] for n in m if n[0]][:6]))
print(subprocess.run('adb logcat -d | grep TAPLOG', shell=True, capture_output=True, text=True).stdout)
done()
