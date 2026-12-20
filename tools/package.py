"""Create a developer-tools package from the runtime allowlist and verify every entry."""
from pathlib import Path
import json
from zipfile import ZipFile, ZIP_DEFLATED

root = Path(__file__).resolve().parents[1]
out = root.parent / '夜市牌局-微信小游戏.zip'
entries = [root/'game.js',root/'game.json',root/'project.config.json']
entries.extend(sorted((root/'js').glob('*.js')))
entries.extend(sorted((root/'assets'/'art').glob('*.jpg')))
entries.extend([root/'assets/fonts/brush.ttf',root/'assets/fonts/OFL.txt'])
cfg = json.loads((root/'project.config.json').read_text(encoding='utf-8'))
assert cfg['compileType']=='game'
assert len(list((root/'assets'/'art').glob('*.jpg')))==10
with ZipFile(out,'w',compression=ZIP_DEFLATED,compresslevel=9) as archive:
    for file in entries:
        archive.write(file,file.relative_to(root).as_posix())
with ZipFile(out,'r') as archive:
    assert archive.testzip() is None
    assert len(archive.namelist()) == len(entries)
    for file in entries:
        assert archive.read(file.relative_to(root).as_posix()) == file.read_bytes()
print(f'{out.name} verified, {len(entries)} files, {out.stat().st_size:,} bytes')
