"""Korean web fonts: subset to the Hangul the Korean pages use (src/ko-chars.txt, written by `npm run build`).
Run: <python with fonttools+brotli> src/fonts.py <PretendardVariable.ttf> <BlackHanSans-Regular.ttf>
Pretendard has a Reserved Font Name, so the subset is renamed "SC Sans" as the OFL requires for modified copies."""
import sys
from fontTools import subset
from fontTools.ttLib import TTFont

text = open('src/ko-chars.txt', encoding='utf-8').read() + ' .,!?'

def build(src, out, rename=None):
    f = TTFont(src)
    opt = subset.Options(); opt.flavor = 'woff2'; opt.layout_features = ['*']; opt.name_IDs = ['*']
    s = subset.Subsetter(opt); s.populate(text=text); s.subset(f)
    if rename:
        for r in f['name'].names:
            v = r.toUnicode()
            if rename[0] in v: r.string = v.replace(rename[0], rename[1])
    f.flavor = 'woff2'; f.save(out)
    hangul = {ord(c) for c in text if '\uac00' <= c <= '\ud7a3'}
    missing = hangul - set(f.getBestCmap())
    assert not missing, f'{out}: missing {"".join(map(chr, missing))}'
    print(out, 'ok')

build(sys.argv[1], 'assets/fonts/sc-sans-kr.woff2', ('Pretendard', 'SC Sans'))
build(sys.argv[2], 'assets/fonts/black-han-sans.woff2')
