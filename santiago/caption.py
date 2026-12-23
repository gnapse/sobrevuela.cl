"""Transparent 1080p overlay with the data credits."""

from PIL import Image, ImageDraw, ImageFont

im = Image.new('RGBA', (1920, 1080))
d = ImageDraw.Draw(im)
f = ImageFont.load_default(17)
t = "© OpenStreetMap contributors, Overture Maps Foundation (ODbL) · Google Open Buildings (CC BY 4.0) · Contains modified Copernicus Sentinel data 2025\nTerrain produced using Copernicus WorldDEM-30 © DLR e.V. 2010-2014 and © Airbus Defence and Space GmbH 2014-2018, provided under COPERNICUS\nby the European Union and ESA; all rights reserved"
b = d.multiline_textbbox((28, 0), t, font=f, spacing=6)
y = 1080 - 24 - (b[3] - b[1])
d.rectangle((14, y - 12, b[2] + 14, 1068), fill=(8, 14, 22, 170))
d.multiline_text((28, y - b[1]), t, font=f, fill=(255, 255, 255, 235), spacing=6)
im.save('renders/caption.png')
