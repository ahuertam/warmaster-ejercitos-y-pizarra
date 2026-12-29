"""Regenera las tablas de Revolution 2.26 desde la web o un directorio con los HTML."""
import html
from hechizos import spells
import json
from pathlib import Path
import re
import sys
from urllib.request import urlopen

ROOT = Path(__file__).resolve().parents[1]
URL = "https://warmaster.info/en/revolution/armies/"
TYPES = dict(zip("Infantry|Cavalry|Chariot|Artillery|Machine|Monster|General|Wizard|Hero|Monstrous mount|Chariot mount|Special mount|Special|Special bonus".split("|"),
                 "Infantería|Caballería|Carro|Artillería|Máquina|Monstruo|General|Hechicero|Héroe|Montura monstruosa|Carro de mando|Montura especial|Mejora|Bonificación".split("|")))


def fetch(slug):
    if len(sys.argv) > 1:
        page = (Path(sys.argv[1]) / (slug + ".html")).read_text(encoding="utf-8")
    else:
        with urlopen(URL + slug, timeout=30) as response:
            page = response.read().decode()
    return page


def tables(page):
    return re.findall(r'<table [^>]+ unit">(.*?)</table>', page, re.S)


def rows(table, tag="td"):
    for row in re.findall(r'<tr>(.*?)</tr>', table, re.S):
        cells = re.findall(fr'<{tag} [^>]*>(.*?)</{tag}>', row, re.S)
        values = [' '.join(html.unescape(re.sub('<[^>]*>', '', c)).split()) for c in cells]
        if values and (values[0] or tag == "th"):
            yield values


def unit(row, name):
    en, kind, attack, hits, armour, command, size, points, limits, _ = row
    if limits in ("1", "0–1"):
        low, high = int(limits == "1"), 1
    else:
        low, high = map(int, limits.replace("–", "0").split("/"))
    return dict(nombre=name, en=en, tipo=TYPES[kind], puntos=int(points), min=low, max=high,
                fijo="/" not in limits, ataques=attack, impactos=hits, armadura=armour,
                mando=command, peanas=int(size.replace("–", "0")))


def build(check=False):
    first, _, matrix = tables(fetch("regiments-of-renown"))
    hires = [unit(r, r[0]) for r in rows(first)]
    assert len(hires) == 24 and next(rows(matrix, "th"))[1:] == [u["en"] for u in hires]
    allies = {name.lower().removeprefix("the ").replace(" ", "-"): flags for name, *flags in rows(matrix)}
    armies = []
    previous = json.loads((ROOT / "data/armies.json").read_text(encoding="utf-8"))
    for line in (ROOT / "scripts/nombres.txt").read_text(encoding="utf-8").splitlines():
        slug, name, *names = line.split("|")
        page = fetch(slug)
        table, = tables(page)
        units = [unit(r, n) for r, n in zip(rows(table), names, strict=True)]
        old = next((a for a in previous["ejercitos"] if a.get("slug") == slug), None)
        if old and [u["en"] for u in units] != [u["en"] for u in old["unidades"]]:
            raise ValueError(f"Revisa las traducciones de {slug} antes de actualizar la tabla")
        flags = allies.pop(slug)
        assert len(flags) == len(hires) and set(flags) <= {"Ⓐ", "·"}
        armies.append(dict(nombre=name, slug=slug, hechizos=spells(slug, page), unidades=units, aliados=[i for i, f in enumerate(flags) if f == "Ⓐ"]))
    assert len(armies) == 25 and not allies
    data = dict(version="2.26", fuente=URL, ejercitos=armies, renombre=hires)
    raw = json.dumps(data, ensure_ascii=False, indent=2)
    files = {"data/armies.json": raw + "\n", "js/data.js": "// Generado con scripts/catalogo.py\nwindow.WARMASTER_DATA=" + raw + ";\n"}
    for path, content in files.items():
        if check:
            if (ROOT / path).read_text(encoding="utf-8") != content:
                raise ValueError(f"{path} difiere de las tablas de Revolution. Revisa antes de regenerar.")
        else:
            (ROOT / path).write_text(content, encoding="utf-8")
    print(sum(len(a["unidades"]) for a in armies), "perfiles y", len(hires), "regimientos")


if __name__ == "__main__":
    verify = "--check" in sys.argv
    if verify:
        sys.argv.remove("--check")
    build(check=verify)
