#!/usr/bin/env python3
"""Assemble the self-contained greeting and its review copy. No packages required."""
from pathlib import Path
import base64

SOURCE = Path(__file__).resolve().parent
ROOT = SOURCE.parent
template = (SOURCE / 'greeting.src.html').read_text(encoding='utf-8')
logo = 'data:image/svg+xml;base64,' + base64.b64encode((ROOT / 'site/assets/gux-logo-gold.svg').read_bytes()).decode('ascii')
template = template.replace('{{LOGO_DATA}}', logo)
# Public address of the greeting. Share previews need absolute links: change this if the address changes.
SITE_URL = 'https://hanukkah.gux.co.il/'
template = template.replace('{{SITE_URL}}', SITE_URL)
template = template.replace('{{CLOCK_JS}}', (SOURCE / 'clock.js').read_text(encoding='utf-8'))
template = template.replace('{{SCENE_JS}}', (SOURCE / 'scene.js').read_text(encoding='utf-8'))
for name, review in [('index.html', 'false'), ('preview.html', 'true')]:
    output = template.replace('{{REVIEW_DEFAULT}}', review)
    assert '{{' not in output, 'Unresolved build placeholder'
    assert '\u2014' not in output and '\u2013' not in output, 'Unapproved dash character'
    path = ROOT / 'site' / name
    path.write_text(output, encoding='utf-8')
    print(f'Built {path.name}: {path.stat().st_size:,} bytes')
