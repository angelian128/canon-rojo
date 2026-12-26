import json, os, urllib.request
def req(u): return urllib.request.urlopen(urllib.request.Request(u, headers={"User-Agent":"art-client"}), timeout=120).read()
def save(u, p):
    os.makedirs(os.path.dirname(p), exist_ok=True)
    if not os.path.exists(p): open(p,"wb").write(req(u))
for a in "island_tree_01 island_tree_02 island_tree_03 fern_02 shrub_01 shrub_04 anthurium_botany_01 calathea_orbifolia_01 pachira_aquatica_01 grass_medium_01 rock_moss_set_01 rock_moss_set_02 dead_tree_trunk_02 weed_plant_02 nettle_plant".split():
    try:
        g = json.loads(req(f"https://api.polyhaven.com/files/{a}"))["gltf"]["1k"]["gltf"]
        save(g["url"], f"assets/{a}/{a}.gltf")
        for k, v in g["include"].items(): save(v["url"], f"assets/{a}/{k}")
        print("ok", a)
    except Exception as e: print("fail", a, e)
for a in ["forest_ground_04","rock_face"]:
    f = json.loads(req(f"https://api.polyhaven.com/files/{a}"))
    for k in ["Diffuse","nor_gl"]:
        save(f[k]["2k"]["jpg"]["url"], f"assets/tex/{a}_{k}.jpg")
for h in ["qwantani_sunset_puresky","kloofendal_43d_clear_puresky"]:
    try:
        f = json.loads(req(f"https://api.polyhaven.com/files/{h}"))
        save(f["hdri"]["2k"]["hdr"]["url"], f"assets/{h}.hdr"); print("ok", h)
    except Exception as e: print("fail", h, e)
