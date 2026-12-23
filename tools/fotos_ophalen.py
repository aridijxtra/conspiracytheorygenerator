"""Zoekt rechtenvrije foto's (alleen CC0 en publiek domein) en zet ze in nieuw/.
Opnieuw starten mag: foto's die al eens gevonden zijn, worden overgeslagen."""
import hashlib, io, json, os, re, time, urllib.error, urllib.parse, urllib.request
from pathlib import Path
import cv2, numpy as np
from PIL import Image, ImageOps

# ---- Hier kun je zoektermen (Engels) toevoegen of weghalen ----
CATEGORIES = {
    "menigte": ["crowd from behind", "crowd aerial view", "large crowd square", "concert crowd silhouette", "stadium crowd"],
    "toespraak": ["empty lectern", "lectern", "microphones close-up", "empty stage microphone", "megaphone", "Roman orator statue", "equestrian statue"],
    "luchtfoto": ["aerial view buildings", "satellite image city", "aerial industrial area", "aerial photograph landscape", "satellite image desert"],
    "lageresolutie": ["empty street night", "abandoned building", "strange cloud", "old machine", "parking lot", "footprints", "shadow wall", "forest fog"],
    "microscoop": ["electron micrograph", "scanning electron microscope", "pollen microscope", "microscopic crystals", "diatoms microscope"],
}
WANTED = max(1, min(60, int(os.environ.get("AANTAL") or 20)))
OUT = Path("nieuw")
AGENT = "ConspiracyTheoryGenerator/1.0 (https://github.com/aridijxtra/conspiracytheorygenerator)"
Image.MAX_IMAGE_PIXELS = 80_000_000
FACES = cv2.CascadeClassifier(cv2.data.haarcascades + "haarcascade_frontalface_default.xml")


START = time.monotonic()
BUDGET = 20 * 60          # na 20 minuten stoppen en bewaren wat er is
DELAY, LAST, FAILS = {}, {}, {}


def log(*a):
    print(*a, flush=True)


def fetch(url, limit=25_000_000):
    """Haalt een adres op, met per site een pauze die langer wordt als de site ons afremt."""
    host = urllib.parse.urlsplit(url).hostname or ""
    if FAILS.get(host, 0) >= 8:
        raise RuntimeError(f"{host} overgeslagen na te veel fouten")
    for attempt in range(2):
        wait = LAST.get(host, 0) + DELAY.get(host, 1.0) - time.monotonic()
        if wait > 0:
            time.sleep(wait)
        LAST[host] = time.monotonic()
        try:
            req = urllib.request.Request(url, headers={"User-Agent": AGENT})
            with urllib.request.urlopen(req, timeout=15) as r:
                data = r.read(limit + 1)
            if len(data) > limit:
                raise ValueError("bestand te groot")
            FAILS[host] = 0
            return data
        except urllib.error.HTTPError as e:
            if e.code == 429 and attempt == 0:
                DELAY[host] = min(8, DELAY.get(host, 1.0) * 2)
                after = e.headers.get("Retry-After", "")
                pause = min(30, int(after) if after.isdigit() else 10)
                log(f"  {host} remt af (429), {pause} s wachten")
                time.sleep(pause)
                continue
            FAILS[host] = FAILS.get(host, 0) + 1
            raise RuntimeError(f"{host} HTTP {e.code}")
        except OSError as e:
            FAILS[host] = FAILS.get(host, 0) + 1
            raise RuntimeError(f"{host} {type(e).__name__}")


def commons(term):
    q = urllib.parse.urlencode({
        "action": "query", "format": "json", "generator": "search", "gsrnamespace": 6, "gsrlimit": 50,
        "gsrsearch": f"filetype:bitmap haslicense:unrestricted {term}", "prop": "imageinfo",
        "iiprop": "url|size|mime|extmetadata", "iiurlwidth": 1280})
    pages = json.loads(fetch("https://commons.wikimedia.org/w/api.php?" + q)).get("query", {}).get("pages", {})
    for p in sorted(pages.values(), key=lambda p: p.get("index", 0)):
        i = (p.get("imageinfo") or [{}])[0]
        meta = i.get("extmetadata", {})
        val = lambda k: re.sub(r"<[^>]+>", "", str(meta.get(k, {}).get("value", ""))).strip()
        lic = val("LicenseShortName")
        if i.get("mime") not in ("image/jpeg", "image/png") or not re.match(r"(?i)(cc0|public domain|pd\b)", lic):
            continue
        yield {"img": i.get("thumburl") or i["url"], "page": i.get("descriptionurl", ""), "title": p.get("title", ""),
               "maker": val("Artist")[:200], "licentie": lic, "w": i.get("width", 0), "h": i.get("height", 0)}


def openverse(term):
    q = urllib.parse.urlencode({"q": term, "license": "cc0,pdm", "page_size": 20, "mature": "false"})
    time.sleep(4)  # Openverse staat zonder account weinig verzoeken per minuut toe
    for r in json.loads(fetch("https://api.openverse.org/v1/images/?" + q)).get("results", []):
        yield {"img": r["url"], "page": r.get("foreign_landing_url") or "", "title": r.get("title") or "",
               "maker": r.get("creator") or "", "licentie": r.get("license") or "", "w": r.get("width") or 0, "h": r.get("height") or 0}


def big_face(im):
    small = im.convert("L")
    small.thumbnail((900, 900))
    a = np.asarray(small)
    return any(w > a.shape[1] * .06 for _, _, w, _ in FACES.detectMultiScale(a, 1.1, 7))


def process(data, low):
    im = Image.open(io.BytesIO(data))
    im = ImageOps.exif_transpose(im).convert("RGB")
    if im.width < 800 or not 1.15 <= im.width / im.height <= 2.1:
        return None, "formaat"
    if big_face(im):
        return None, "gezicht"
    im.thumbnail((320, 320) if low else (1200, 1200))
    out = io.BytesIO()
    im.save(out, "JPEG", quality=40 if low else 82)
    return out.getvalue(), None


def main():
    OUT.mkdir(exist_ok=True)
    index = OUT / "bronnen.json"
    known = json.loads(index.read_text("utf-8")) if index.exists() else []
    # Eerder goedgekeurde en afgekeurde foto's niet nog eens ophalen
    done = [k for f in (Path("images/bronnen.json"), OUT / "afgekeurd.json") if f.exists() for k in json.loads(f.read_text("utf-8"))]
    seen = {k["pagina"] for k in known + done}
    series = {}
    hashes = {k["id"] for k in known}
    only = (os.environ.get("CATEGORIE") or "").replace(",", " ").split()
    names = [c for c in CATEGORIES if not only or c in only]
    for ci, cat in enumerate(names):
        terms = CATEGORIES[cat]
        # Eerlijk verdelen: elke categorie krijgt een deel van de resterende tijd
        now = time.monotonic()
        deadline = now + max(0, START + BUDGET - now) / (len(names) - ci)
        log(f"== {cat}")
        got, skipped = 0, {}
        def skip(why): skipped[why] = skipped.get(why, 0) + 1
        # Per zoekterm een quotum, zodat niet alles van de eerste term komt
        quota = -(-WANTED // len(terms))
        lists = []
        for term in terms:
            found = []
            for source in (commons, openverse):
                try:
                    found.append(list(source(term)))
                except Exception as e:
                    log(f"::warning::{source.__name__} '{term}': {e}")
            mixed = [x for i in range(50) for f in found for x in f[i:i + 1]]
            log(f"  '{term}':", [len(f) for f in found], "gevonden")
            lists.append((term, iter(mixed)))
        for limit in (quota, WANTED):  # tweede ronde vult tekorten aan
            for term, results in lists:
                n = 0
                while got < WANTED and n < limit and time.monotonic() < deadline:
                    r = next(results, None)
                    if r is None:
                        break
                    key = r["page"] or r["img"]
                    if key in seen or (r["w"] and r["w"] < 800):
                        continue
                    seen.add(key)
                    # Hooguit twee foto's uit dezelfde reeks
                    name = re.sub(r"[^a-z]", "", r["title"].lower().removeprefix("file:"))[:18]
                    if name and series.get(name, 0) >= 2:
                        skip("reeks"); continue
                    try:
                        data, why = process(fetch(r["img"]), cat == "lageresolutie")
                    except Exception as e:
                        log("  mislukt:", e); skip("mislukt"); continue
                    if why:
                        skip(why); continue
                    pid = cat[:4] + hashlib.sha1(data).hexdigest()[:8]
                    if pid in hashes:
                        continue
                    hashes.add(pid)
                    (OUT / f"{pid}.jpg").write_bytes(data)
                    known.append({"id": pid, "categorie": cat, "zoekterm": term, "titel": r["title"], "maker": r["maker"],
                                  "licentie": r["licentie"], "pagina": key})
                    series[name] = series.get(name, 0) + 1
                    got += 1; n += 1
        index.write_text(json.dumps(known, ensure_ascii=False, indent=1), "utf-8")
        log(f"{cat}: {got} foto's, overgeslagen: {skipped}")


if __name__ == "__main__":
    main()
