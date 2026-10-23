"""
Po wdrożeniu: zgłasza zmienione strony do IndexNow (Bing, a przez niego też DuckDuckGo i wyszukiwanie w ChatGPT,
oraz Yandex, Seznam…), żeby nie czekać, aż robot sam je odwiedzi.

Zmienione = <lastmod> w sitemap.xml (data ostatniej zmiany treści, build/seoFiles.ts) od dnia poprzedniego wydania.
Klucz nie jest tajny: wyszukiwarka sprawdza go w pliku https://fliq.fun/<klucz>.txt (fliq.client/public).

Uruchomienie:  python3 deploy/indexnow.py <sitemap.xml> <od dnia RRRR-MM-DD>
"""

import json
import sys
import urllib.request
import xml.etree.ElementTree as ET

HOST = 'fliq.fun'
KEY = '8b002a337d24d9bfb2b324c3178567c1'
NS = {'s': 'http://www.sitemaps.org/schemas/sitemap/0.9'}
# Limit jednego zgłoszenia w IndexNow
BATCH = 10_000


def main(sitemap: str, since: str) -> None:
    root = ET.parse(sitemap).getroot()
    urls = [
        url.findtext('s:loc', namespaces=NS)
        for url in root.findall('s:url', NS)
        if (url.findtext('s:lastmod', namespaces=NS) or '') >= since
    ]
    print(f'IndexNow: {len(urls)} zmienionych stron od {since}.')
    for start in range(0, len(urls), BATCH):
        body = json.dumps({
            'host': HOST,
            'key': KEY,
            'keyLocation': f'https://{HOST}/{KEY}.txt',
            'urlList': urls[start:start + BATCH],
        }).encode()
        request = urllib.request.Request(
            'https://api.indexnow.org/indexnow', data=body, headers={'Content-Type': 'application/json; charset=utf-8'})
        with urllib.request.urlopen(request, timeout=30) as response:
            print(f'IndexNow: odpowiedź {response.status}.')


if __name__ == '__main__':
    main(sys.argv[1], sys.argv[2])
