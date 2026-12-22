"""Formas según la descripción de cada hechizo, no solo el alcance de su ficha."""
import html
import re

RAYS = {"ball-of-flame", "sunstrike", "meteor-storm", "doom-bolt", "thunder-of-fowor", "gotcha"}
AREAS = {
    "downpour": "Enemigos", "sand-storm": "Enemigos", "power-of-herd": "Gors, ungors y centigors en combate",
    "tranquility-of-heaven": "Aliados", "volcanic-eruption": "Enemigos", "anger-of-the-gods": "Enemigos",
    "daemonic-rage": "Aliados", "storm-of-stone": "Enemigos", "light-of-battle": "Aliados",
    "spite-of-lowkey": "Personajes enemigos"
}
SPECIAL = {"teleport": "Libre", "eye-of-the-raven": "Sin plantilla",
           "fury-of-the-forest": "Bosque", "summon-fenbeast": "Invocación", "mirage": "Ilusión",
           "raise-dead": "Combate"}


def spells(slug, page):
    if slug in ("dwarfs", "nippon"):
        anti, aura = ("runesmith", "anvil") if slug == "dwarfs" else ("shugenja", "shrine")
        return [dict(id=anti, nombre="Antimagia", tirada="4+", alcance=50, forma="Objetivo", nota="Lanzador enemigo"),
                dict(id=aura, nombre="Yunque" if slug == "dwarfs" else "Santuario", tirada="4+",
                     alcance=20, forma="Área", nota="Aliados · requiere la mejora")]
    result = []
    pattern = (r'<h3 id="([\w-]+)"><a [^>]+></a>([^<]+)</h3>\s*<div class="paragraph">\s*'
               r'<p><span class="cost">(\d\+) to cast</span> <span class="points">Range (\d+cm|N/A)</span>')
    for key, name, roll, distance in re.findall(pattern, page):
        cm = int(distance[:-2]) if distance != "N/A" else None
        shape = "Rayo" if key in RAYS else "Área" if key in AREAS else SPECIAL.get(key, "Objetivo" if cm else "Contacto")
        result.append(dict(id=key, nombre=html.unescape(name), tirada=roll, alcance=cm, forma=shape, nota=AREAS.get(key, "")))
    assert len(result) == 4, (slug, result)
    return result
