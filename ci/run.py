import subprocess, sys, time
sys.path.insert(0, 'ci')
from lib import *
api = int(sys.argv[1]); P = 'io.github.omxga.rechenwerk'; A = f'r{api}-'
print(subprocess.run(['adb', 'install', '-r', 'android/app/build/outputs/apk/release/app-release.apk'], capture_output=True, text=True).stdout)
sh('settings put global hide_error_dialogs 1'); time.sleep(40)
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
k('Shift', '1'); time.sleep(1); shot(A+'02-molmasse'); m = nodes(); check('kein Fehlklick im Dialog', any('Elemente und Anzahl' in n[0]+n[1] for n in m) or not any('g/mol' in n[0]+n[1] for n in m), str([n[:2] for n in m if n[0]][:6]))
sh('input keyevent 4'); time.sleep(1); m = wait('Kehrwert', t=15); check('Zurück schließt den Dialog', find('Kehrwert', m) is not None and P in sh('dumpsys window | grep mCurrentFocus'))
k('KAT') if find('KAT', ns) else k('Katalog'); time.sleep(1.2); shot(A+'02b-katalog'); check('Katalog bleibt offen', find('Kehrwert') is None or find('Schließen') is not None); sh('input keyevent 4'); time.sleep(1)
k('2', 'Quadratwurzel', '2', 'Ergebnis'); time.sleep(.6); shot(A+'03-rechnung')
click('Heller Modus', 1); shot(A+'04-hell')
sh(f'am force-stop {P}'); sh(start); time.sleep(6); shot(A+'05-neustart-hell')
m = wait('Dunkler Modus', 'Heller Modus'); check('Design bleibt nach Neustart', find('Dunkler Modus', m) is not None)
sh('settings put system accelerometer_rotation 0'); sh('settings put system user_rotation 1'); time.sleep(3); shot(A+'06-quer'); sh('settings put system user_rotation 0'); time.sleep(2)
sh('wm size 720x1280'); sh('wm density 320'); time.sleep(3); sh(start); time.sleep(3); shot(A+'07-klein'); sh('wm size reset'); sh('wm density reset'); time.sleep(3)
sh('input keyevent 4'); time.sleep(1.5); check('Zurück verlässt die App', P not in sh('dumpsys window | grep mCurrentFocus'))
print(subprocess.run('adb logcat -d | grep -iE "chromium|cr_" | grep -iE "error|console" | tail -15', shell=True, capture_output=True, text=True).stdout)
done()
