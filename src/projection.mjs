// Local Web Mercator units, origin at the north-west corner of tile 5/21/11.
export function project([lon, lat]) {
  return [(lon - 56.25) * 100, (56.25 - (180 / Math.PI) * Math.asinh(Math.tan((lat * Math.PI) / 180))) * 100]
}
export function unproject([x, y]) {
  return [x / 100 + 56.25, (Math.atan(Math.sinh(((56.25 - y / 100) * Math.PI) / 180)) * 180) / Math.PI]
}
