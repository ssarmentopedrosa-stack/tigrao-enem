# Gera assets/*.png (ícone e splash) a partir de public/tigrao/icon-512.png
from PIL import Image, ImageDraw
src = Image.open("public/tigrao/icon-512.png").convert("RGBA").resize((1024, 1024), Image.LANCZOS)
src.save("assets/icon-only.png"); src.save("assets/icon-foreground.png")
Image.new("RGBA", (1024, 1024), "#13294b").save("assets/icon-background.png")
for n in ["splash.png", "splash-dark.png"]:
    s = Image.new("RGBA", (2732, 2732), "#13294b"); ic = src.resize((800, 800), Image.LANCZOS)
    m = Image.new("L", (800, 800), 0); ImageDraw.Draw(m).rounded_rectangle((0, 0, 800, 800), 160, fill=255)
    s.paste(ic, (966, 966), m); s.save("assets/" + n)
