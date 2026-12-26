"""Lists photos on Wikimedia Commons to compare with. photos.py CATEGORY ..."""

import urllib.request, urllib.parse, json, sys


def g(**k):
    k.update(format='json', action='query')
    u = 'https://commons.wikimedia.org/w/api.php?' + urllib.parse.urlencode(k)
    return json.load(
        urllib.request.urlopen(urllib.request.Request(u, headers={'User-Agent': 'photo-compare/1.0'}), timeout=60)
    )


for c in sys.argv[1:]:
    r = g(
        generator='categorymembers',
        gcmtitle='Category:' + c,
        gcmlimit=60,
        prop='imageinfo|coordinates',
        iiprop='url|size|extmetadata',
        iiurlwidth=1280,
    )
    print('##', c)
    for p in sorted(r.get('query', {}).get('pages', {}).values(), key=lambda p: p['title']):
        if p['ns'] == 14:
            print('  >', p['title'][9:])
        elif 'imageinfo' in p:
            i = p['imageinfo'][0]
            m = i['extmetadata']
            q = p.get('coordinates', [{}])[0]
            print(
                p['title'][5:85],
                '|',
                i['width'],
                i['height'],
                m.get('LicenseShortName', {}).get('value'),
                m.get('DateTimeOriginal', {}).get('value', '')[:10],
                q.get('lat'),
                q.get('lon'),
            )
