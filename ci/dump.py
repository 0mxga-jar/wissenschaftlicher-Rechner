import base64, glob, io, os
from PIL import Image
for f in sorted(glob.glob('shots/*.png')):
    im = Image.open(f).convert('RGB'); im.thumbnail((620, 1000))
    b = io.BytesIO(); im.save(b, 'JPEG', quality=62)
    d = base64.b64encode(b.getvalue()).decode()
    n = os.path.basename(f)[:-4]
    for i in range(0, len(d), 4000): print(f'IMG|{n}|{i//4000:03d}|{d[i:i+4000]}')
