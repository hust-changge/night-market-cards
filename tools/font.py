"""Subset Ma Shan Zheng for display lettering. Run only after changing Chinese strings."""
import pathlib, re, sys
from fontTools import subset
from fontTools.ttLib import TTFont

root = pathlib.Path(__file__).resolve().parents[1]
source = pathlib.Path(sys.argv[1]) if len(sys.argv)>1 else root.parent/'夜市牌局-开发资料'/'MaShanZheng-Regular.ttf'
font = TTFont(source)
strings = ''.join(f.read_text(encoding='utf8') for f in (root/'js').glob('*.js'))
chars = set(re.findall(r'[\u3400-\u9fff]', strings))
chars.update('0123456789 /+-·！？')
opt = subset.Options()
opt.recalc_timestamp = False
opt.name_IDs = ['*']
opt.name_legacy = True
sub = subset.Subsetter(options=opt)
sub.populate(text=''.join(sorted(chars)))
sub.subset(font)
for rec in font['name'].names:
    if rec.nameID in (1, 3, 4, 6, 16):
        rec.string='NightMarketBrush'.encode(rec.getEncoding())
font.save(root/'assets'/'fonts'/'brush.ttf')
print('Display font',len(chars),'characters')
