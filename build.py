import re, pathlib

root = pathlib.Path(__file__).parent
three = (root / 'vendor' / 'three.module.js').read_text(encoding='utf-8')
game = (root / 'game.js').read_text(encoding='utf-8')
html = (root / 'index.template.html').read_text(encoding='utf-8')

m = list(re.finditer(r'export\s*\{([^}]*)\}\s*;', three))
assert m, 'export block not found'
last = m[-1]
names = [n.strip() for n in last.group(1).split(',') if n.strip()]
names = [n.split(' as ')[-1].strip() for n in names if n.split(' as ')[-1].strip() != 'default']
three_body = three[:last.start()] + 'const THREE = {\n' + ',\n'.join(names) + '\n};\n' + three[last.end():]

game_body = re.sub(r"^\s*import\s+\*\s+as\s+THREE\s+from\s+'three'\s*;\s*$", '', game, flags=re.M)
combined = three_body + '\n' + game_body
assert '</script' not in combined.lower().replace('<\\/script', ''), 'script closing tag in source'

out = html.replace('<!--GAME_BUNDLE-->', '<script type="module">\n' + combined + '\n</script>')
(root / 'index.html').write_text(out, encoding='utf-8')
print('index.html built:', len(out), 'bytes,', len(names), 'THREE exports inlined')
