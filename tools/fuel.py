"""Средние цены топлива по Украине с minfin.com.ua -> fuel.json. Если страница изменилась, файл не трогаем."""
import html, json, re, sys, urllib.request

URL = 'https://index.minfin.com.ua/ua/markets/fuel/'
NAMES = {'Бензин А-95 преміум': 'a95p', 'Бензин А-95': 'a95', 'Бензин А-92': 'a92', 'Дизельне паливо': 'dt', 'Газ автомобільний': 'gas'}

req = urllib.request.Request(URL, headers={'User-Agent': 'Mozilla/5.0 (compatible; fuel-price-reader)'})
page = urllib.request.urlopen(req, timeout=30).read().decode('utf-8', 'replace')
text = lambda s: re.sub(r'\s+', ' ', html.unescape(re.sub(r'<[^>]+>', '', s)).replace('\xad', '')).strip()
fuel = {}
for row in re.findall(r'<tr.*?</tr>', page, re.S):
    c = [text(x) for x in re.findall(r'<t[dh].*?</t[dh]>', row, re.S)]
    key = NAMES.get(c[0]) if c else None
    if not key or key in fuel:
        continue
    price = next((x for x in c[1:] if re.fullmatch(r'\d{2,3},\d{2}', x)), None)
    if price and 10 <= float(price.replace(',', '.')) <= 500:
        fuel[key] = float(price.replace(',', '.'))
day = re.search(r'на&nbsp;(\d\d)\.(\d\d)\.(\d{4})', page)
if len(fuel) != 5 or not day:
    sys.exit(f'Страница изменилась: {fuel}, дата {bool(day)}')
data = {'date': '-'.join(reversed(day.groups())), 'fuel': fuel, 'source': 'https://www.minfin.com.ua'}
with open('fuel.json', 'w', encoding='utf-8') as f:
    json.dump(data, f, ensure_ascii=False, indent=1)
    f.write('\n')
print(data)
