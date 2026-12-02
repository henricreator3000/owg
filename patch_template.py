p = 'index.template.html'
s = open(p, encoding='utf-8').read()

s = s.replace('<div class="fuelbar" id="fuelwrap1"><div class="fuelfill" id="fuel1"></div></div>',
 '<div class="fuelbar" id="fuelwrap1"><div class="fuelfill" id="fuel1"></div></div>'
 '<div class="hpbar" id="carwrap1" style="display:none;height:8px"><div class="hpfill" id="carhp1" style="background:linear-gradient(90deg,#2c8a4a,#5ad07a)"></div></div>')

s = s.replace('<div class="fuelbar" id="fuelwrap2"><div class="fuelfill" id="fuel2"></div></div>',
 '<div class="fuelbar" id="fuelwrap2"><div class="fuelfill" id="fuel2"></div></div>'
 '<div class="hpbar" id="carwrap2" style="display:none;height:8px"><div class="hpfill" id="carhp2" style="background:linear-gradient(90deg,#2c8a4a,#5ad07a)"></div></div>')

old_line = '<b>Objets :</b> 1 M\u00e9dikit \u00b7 2 Sprint+ \u00b7 3 Saut+ \u00b7 4 Jetpack \u00b7 5 Bouclier \u00b7 6 \u00c9toiles x2</p>'
new_line = ('<b>V\u00e9hicules :</b> voitures partout \u00b7 <b>train</b> aux gares (\u00e0 l\u2019arr\u00eat) \u00b7 '
 '<b>Boeing 737</b> \u00e0 l\u2019a\u00e9roport \u2014 pilote-les avec <b>E</b> ! '
 'Trop de crashs = la voiture <b>explose</b> \U0001f4a5<br>\n'
 '<b>Objets :</b> 1 M\u00e9dikit \u00b7 2 Sprint+ \u00b7 3 Saut+ \u00b7 4 Jetpack \u00b7 5 Bouclier \u00b7 6 \u00c9toiles x2</p>')
assert old_line in s, 'objets line not found'
s = s.replace(old_line, new_line)

assert 'carwrap1' in s and 'carwrap2' in s, 'car bars missing'
open(p, 'w', encoding='utf-8').write(s)
print('template updated OK')
