"""Build every copy of the MDragon Solutions mark from brand/mdragon-solutions-mark.png:
the small PNG the setup pages and the extension popup show, and the pixels of the mark
at the end of the overlay's bar, written into src/presenter.js between the MARK lines.
Run it when the mark changes, then scripts/sync.py. With --check it writes nothing and
fails if a copy is out of date."""
import pathlib, re, sys
from PIL import Image

root = pathlib.Path(__file__).resolve().parent.parent
source = Image.open(root / "brand" / "mdragon-solutions-mark.png").convert("RGBA")
check = "--check" in sys.argv
stale = []

def fit(height):
    return source.resize((round(source.width * height / source.height), height), Image.LANCZOS)

def write(path, data):
    if path.exists() and path.read_bytes() == data:
        return
    if check:
        stale.append(str(path.relative_to(root)))
    else:
        path.write_bytes(data)
        print("wrote " + str(path.relative_to(root)))

def png(image):
    import io
    out = io.BytesIO()
    image.save(out, "PNG", optimize=True)
    return out.getvalue()

# Pages: twice the 28 px it is shown at, transparent, on a plate the page's CSS paints.
PAGE_HEIGHT = 56
for folder in ("bookmarklet", "extension/icons"):
    write(root / folder / "brand-mark.png", png(fit(PAGE_HEIGHT)))

# Bar: a white plate with the mark in the middle, at twice the 26 px it is shown at, as
# one character per pixel that indexes a short list of colors. Pixels, not an image, so
# presenter.js stays a single file and a page's img-src policy cannot block the mark.
PLATE, MARK_HEIGHT, COLORS = 52, 40, 48
CODE = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_"
plate = Image.new("RGBA", (PLATE, PLATE), (255, 255, 255, 255))
mark = fit(MARK_HEIGHT)
plate.alpha_composite(mark, ((PLATE - mark.width) // 2, (PLATE - mark.height) // 2))
indexed = plate.convert("RGB").quantize(COLORS, method=Image.Quantize.MEDIANCUT, dither=Image.Dither.NONE)
palette = indexed.getpalette()[:COLORS * 3]
colors = "".join("%02x" % v for v in palette)
pixels = "".join(CODE[i] for i in indexed.tobytes())
block = ('  // MARK: written by scripts/brand.py, do not edit by hand\n'
         '  var MARK = { size: %d, code: "%s",\n    colors: "%s",\n    px: "%s" };\n'
         '  // MARK end\n') % (PLATE, CODE, colors, pixels)
js = root / "src" / "presenter.js"
text = js.read_text(encoding="utf-8")
found = re.search(r"  // MARK: written by.*?  // MARK end\n", text, re.S)
if not found:
    sys.exit("src/presenter.js has no MARK lines to fill")
write(js, (text[:found.start()] + block + text[found.end():]).encode("utf-8"))

if stale:
    sys.exit("out of date, run scripts/brand.py: " + ", ".join(stale))
print("mark up to date" if check else "done")
