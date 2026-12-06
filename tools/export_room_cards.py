"""Export Blue Prince room card textures (512x512) to PNGs.

Usage: python export_room_cards.py "<game>/BLUE PRINCE_Data" "<output folder>"
Requires: pip install UnityPy
"""
import sys, os, hashlib, UnityPy

src, out = sys.argv[1], sys.argv[2]
os.makedirs(out, exist_ok=True)
skip = {"modern SDF Atlas", "Rank Font Atlas", "save_data"}
env = UnityPy.load(os.path.join(src, "sharedassets0.assets"))
seen = {}
n = 0
for obj in env.objects:
    if obj.type.name != "Texture2D":
        continue
    d = obj.read()
    if (d.m_Width, d.m_Height) != (512, 512) or d.m_Name in skip:
        continue
    img = d.image
    h = hashlib.md5(img.tobytes()).hexdigest()
    name = d.m_Name.replace("&", "and")
    if name in seen:
        if seen[name] == h:
            continue
        name = f"{name}-alt"  # outer rooms have a second card without description text
    seen[name] = h
    img.save(os.path.join(out, name + ".png"))
    n += 1
print("exported", n)
