"""Gera os GeoTIFF de teste com o GDAL (rasterio), para comparar com uma implementação independente.

Uso, com o rasterio instalado: python generate.py. Os valores esperados impressos estão em importers.test.ts.
"""
import warnings
from pathlib import Path

import numpy as np
import rasterio
from affine import Affine
from pyproj import Transformer
from rasterio.control import GroundControlPoint

warnings.simplefilter("ignore")
HERE = Path(__file__).parent
W, H = 40, 30
DATA = np.full((3, H, W), 200, dtype="uint8")
MADEIRA = Affine(0.5, 0, 319537.0, 0, -0.5, 3614077.0)
ROTATED = Affine.translation(-40108, 164601) * Affine.rotation(-7) * Affine.scale(0.5, -0.5)
CASES = {
    "madeira": (5016, MADEIRA, {}),
    "rodado": (3763, ROTATED, {}),
    "centro-do-pixel": (5016, MADEIRA, {"AREA_OR_POINT": "Point"}),
    "graus": (4326, Affine(5e-6, 0, -16.9241, 0, -5e-6, 32.6496), {}),
}


def corners(epsg, transform):
    to_wgs84 = Transformer.from_crs(epsg, 4326, always_xy=True)
    for x, y in ((0, 0), (W, 0), (W, H), (0, H)):
        lng, lat = to_wgs84.transform(*(transform * (x, y)))
        yield round(lat, 9), round(lng, 9)


for name, (epsg, transform, tags) in CASES.items():
    profile = dict(driver="GTiff", width=W, height=H, count=3, dtype="uint8", compress="lzw")
    with rasterio.open(HERE / f"{name}.tif", "w", crs=f"EPSG:{epsg}", transform=transform, **profile) as file:
        file.update_tags(**tags)
        file.write(DATA)
    with rasterio.open(HERE / f"{name}.tif") as file:
        print(name, list(corners(epsg, file.transform)))

profile = dict(driver="GTiff", width=W, height=H, count=3, dtype="uint8", compress="lzw")
with rasterio.open(HERE / "sem-georreferenciacao.tif", "w", **profile) as file:
    file.write(DATA)
with rasterio.open(HERE / "sistema-antigo.tif", "w", crs="EPSG:20790", transform=MADEIRA, **profile) as file:
    file.write(DATA)
points = [GroundControlPoint(row=r, col=c, x=x, y=y) for r, c, (x, y) in
          ((r, c, MADEIRA * (c, r)) for r, c in ((0, 0), (0, W), (H, W), (H, 0)))]
with rasterio.open(HERE / "pontos.tif", "w", gcps=points, crs="EPSG:5016", **profile) as file:
    file.write(DATA)
