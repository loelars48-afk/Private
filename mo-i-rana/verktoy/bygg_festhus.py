"""Merker de to halvpartene av Elvegata 3 i data/bygg.json. egen 3 er den mørke halvdelen med festen, egen 4 er den lyse. Veggene tegnes i js/festbygg.js."""
import json, os
p = os.path.join(os.path.dirname(__file__), '../data/bygg.json'); t = open(p).read(); linjer = t.split('\n')   # ett hus per linje
for c, e in (('[1075.02,-495.47]', 3), ('[1078.11,-487.63]', 4)):
    i = [k for k, l in enumerate(linjer) if f'"c":{c}' in l.replace(', ', ',').replace('": ', '":')]; assert len(i) == 1, (c, i)
    if '"egen"' not in linjer[i[0]]: linjer[i[0]] = linjer[i[0]].replace('{', '{"egen":%d,' % e, 1)
json.loads('\n'.join(linjer)); open(p, 'w').write('\n'.join(linjer))
