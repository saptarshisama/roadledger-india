# Reproducing the map

The viewer ships with three compact assets. A normal build uses the files in [public](../public) directly. No map server, keys, remote fonts, geocoding or user location are needed. The display uses a local Web Mercator transform. Reviewed routes in the catalogue are schematic connections between known places. Map distances must never substitute for disclosed contract lengths.

## Inputs reviewed 31 December 2026 UTC

If you need to regenerate the map, check the publisher's terms for your use first. Save copies locally under the paths below. Use 7-Zip for the compressed GeoJSON Lines files and preserve the original uncompressed bytes. The mirror or branch can change. Review a changed upstream version before replacing any digest.

| Input and attribution | Path under `.tmp/` | Use |
| --- | --- | --- |
| [Survey of India via India Geodata](https://yashveeeeeeer.github.io/india-geodata/datasets/admin-states/) · [archive](https://github.com/yashveeeeeeer/india-geodata/releases/download/admin/states/SOI_States.geojsonl.7z) | `SOI_States.geojsonl` | State and UT polygons, including separate disputed-area features. Reference date unverified. |
| [MoRTH via GatiShakti and India Geodata](https://yashveeeeeeer.github.io/india-geodata/datasets/infra-national-highways/) · [road archive](https://github.com/yashveeeeeeer/india-geodata/releases/download/infra/national-highways/GatiShakti_MORTH_National_Highways.geojsonl.7z) | `roads/GatiShakti_MORTH_National_Highways.geojsonl` | 2024 compilation, selected geometry from the national highways layer. Includes some state roads. |
| [Same compilation, toll plaza archive](https://github.com/yashveeeeeeer/india-geodata/releases/download/infra/national-highways/GatiShakti_MORTH_Toll_Plazas.geojsonl.7z) | `GatiShakti_MORTH_Toll_Plazas.geojsonl` | Historical reference only. Some individual updates date back to 2017–18. Keep raw files private due to contact fields. |
| [Natural Earth, Indian view of country outlines](https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson/ne_10m_admin_0_countries_ind.geojson) and [rivers](https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson/ne_50m_rivers_lake_centerlines.geojson) | `world.geojson`, `rivers.geojson` | Neighbouring land and hydrography. The country file's India polygon is excluded in favour of the administrative layer. [Terms](https://www.naturalearthdata.com/about/terms-of-use/). |
| [Mapzen terrain tiles on AWS](https://registry.opendata.aws/terrain-tiles/) · [attribution](https://github.com/tilezen/joerd/blob/master/docs/attribution.md) | `dem-X-Y.png` for X from 21 to 25 and Y from 11 to 15 inclusive | Terrarium elevation, zoom 5. Use the 25 combinations in [the digest manifest](../research/terrain.json). Includes contributions from USGS, NASA, NGA, CGIAR, GMTED and ETOPO1. |

The tile address pattern is `https://s3.amazonaws.com/elevation-tiles-prod/terrarium/5/X/Y.png`. A [sample tile](https://s3.amazonaws.com/elevation-tiles-prod/terrarium/5/21/11.png) illustrates the format. The script only reads local files.

## Processing and verification

Install the locked development dependencies. Run from the repository root.

```sh
node scripts/cartography.mjs --check
```

The [generator](../scripts/cartography.mjs) checks SHA-256 of all five uncompressed vector files and all 25 terrain inputs. The check reproduced [atlas.json](../public/atlas.json), [locations.json](../public/locations.json) and [relief.png](../public/relief.png) byte for byte. Omit `--check` to write the reviewed outputs. Rebuild the client and test before use.

- Selected named, existing or under-construction road features are grouped by class and simplified. The result includes 1,551 primary and 7,221 secondary national highway features, 93 expressway features, 63 state highway features and 317 under construction. These are geometry records. A road can have multiple records. The nine highlighted highway numbers are an editorial orientation aid.
- The 678 plaza features passed name, identifier and broad coordinate checks. Five repeated points were removed after rounding longitude and latitude to five places. The 673 remaining records use a narrow field list. A point can overlap a reviewed facility. There is no automatic financial or identity join by proximity. A historical record does not prove current operation.
- Terrain shading uses local differences between adjacent height samples. Labels and road shields are approximate. Simplification drops fine detail and can affect coastlines, islands and borders. The display is intended for research and orientation only. Check authoritative Survey of India material and obtain a cartographic and rights review before public distribution.
- The [catalogue research](../DATA_SOURCES.md) has separate, source-linked point precision. Documentary verification is independent of map and fee accuracy. Three identified plazas have documentary matches and 25 remain approximate.
