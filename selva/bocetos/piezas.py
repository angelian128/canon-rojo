# Exporta las piezas de los menús para el juego
import re,os,json,sys
src=open('ui.py').read(); src=src[:src.index('with sync_playwright() as p:')]
exec(src)
U=sys.argv[1]
import shutil
from fontTools.ttLib import TTFont
for fam,pkg,wts in [("Cinzel","cinzel",[700]),("Raj","rajdhani",[500,700]),("Barlow","barlow",[400,500])]:
    for w in wts:
        f=TTFont(f"node_modules/@fontsource/{pkg}/files/{pkg}-latin-{w}-normal.woff2"); f.flavor=None; f.save(f"{U}/{pkg}-{w}.ttf")
Image.open("bg.jpg").save(f"{U}/fondo_menu.webp",quality=88); Image.open("rock.jpg").save(f"{U}/roca.webp",quality=82); Image.open("blur.jpg").save(f"{U}/fondo_arbol.webp",quality=82)
for i in range(4): shutil.copy(f"p{i}.png",f"{U}/pincel{i}.png")
names="paw-print eagle-head high-shot snake dna2 upgrade footprint hidden semi-closed-eye sprint wolf-howl spyglass tiger-head bow-arrow arrow-cluster target-arrows flaming-arrow hourglass health-normal stone-spear wolf-trap campfire bandage-roll bear-face padlock cog machete grab extra-time crosshair lion second-wind knapsack wood-pile high-grass stone-pile meat medicines arrow-flights test-tubes animal-hide cooked-meat roaring heart-plus drop deer beaver crocodile-jaws sabre-toothed-cat-head crown-of-thorns death-skull sensuousness treasure-map notebook camping-tent chemical-tank spiky-eclipse rowboat crystal-growth uncertainty ".split()
miss=[]
for n in names:
    if n in G: open(f"{U}/iconos/{n}.svg","w").write(f'<svg xmlns="http://www.w3.org/2000/svg" width="128" height="128" viewBox="0 0 512 512">{G[n]["body"].replace("currentColor","#fff")}</svg>')
    else: miss.append(n)
print("faltan",miss)
with sync_playwright() as p:
    b=p.chromium.launch(executable_path="/opt/pw-browsers/chromium"); pg=b.new_page(viewport={"width":W,"height":H})
    def shot(name,body,x,y,w,h):
        pg.set_content(f'<style>{FONTS}body{{margin:0;background:transparent}}</style><svg xmlns="http://www.w3.org/2000/svg" width="{W}" height="{H}">{DEFS}{body}</svg>'); pg.wait_for_timeout(150)
        pg.screenshot(path=f"{U}/{name}.png",omit_background=True,clip=dict(x=x,y=y,width=w,height=h))
    logo=word("SELVA",700,135,1.55,30,7.5)+word("MUTANTE",653,325,1.15,26,7.5)
    shot("logo",f'<g filter="url(#glow)" opacity=".7"><g stroke="#000">{logo.replace("#fbf6ec","#1a0d06")}</g></g><g filter="url(#chip)">{logo}</g><rect x="660" y="482" width="255" height="4" fill="#fbf6ec" filter="url(#rough)"/><rect x="1010" y="482" width="255" height="4" fill="#fbf6ec" filter="url(#rough)"/>'+icon("paw-print",962,484,44,"#fbf6ec"),610,90,800,430)
    shot("fila",'<rect x="20" y="20" width="860" height="50" fill="#fff" filter="url(#rough)"/>',10,10,880,70)
    shot("linea",'<rect x="20" y="20" width="460" height="4" fill="#fff" filter="url(#rough)"/>',10,10,480,24)
    shot("barra_v",'<rect x="20" y="20" width="7" height="800" fill="#fff" filter="url(#rough)"/>',10,10,28,820)
    shot("panel",'<rect x="20" y="20" width="560" height="660" fill="#fff" filter="url(#chip)"/>',10,10,580,680)
    shot("tecla",'<rect x="10" y="10" width="60" height="40" rx="5" fill="#d9d3c6" filter="url(#chip)"/>',5,5,70,50)
    shot("brocha",'<rect x="40" y="40" width="520" height="64" fill="#fff" filter="url(#brush)"/>',10,5,590,140)
    shot("brillo",'<defs><radialGradient id="z"><stop offset="0" stop-color="#fff"/><stop offset=".35" stop-color="#fff" stop-opacity=".45"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient></defs><circle cx="128" cy="128" r="128" fill="url(#z)"/>',0,0,256,256)
    b.close()
