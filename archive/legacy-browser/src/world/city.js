/* Canonical Blackwater geography, revision 1. Coordinates are local map units. */
(function(root) {
  const districts = [
    ['old-borough', 'Old Borough', 0, 0],
    ['east-docks', 'East Docks', 2, 1],
    ['rookery', 'The Rookery', 0, 1],
    ['market-ward', 'Market Ward', 1, 0],
    ['iron-quarter', 'Iron Quarter', 2, 0],
    ['west-end', 'West End', - 1, 0],
    ['northfields', 'Northfields', 0, - 1],
    ['southbank', 'Southbank', 1, 1]
  ];
  const streetNames = [
    ['Church', 'Pinfold', 'Bailiff', 'Bellfounder', 'St Anne', 'Guildhall', 'Pump', 'Parsonage'],
    ['Custom House', 'Ropewalk', 'Anchor', 'Ballast', 'Quay', 'Tallow', 'Shipwright', 'Salt'],
    ['Ratcliffe', 'Dyer', 'Chapel', 'Penny', 'Broom', 'Hob', 'Cinder', 'Needle'],
    ['Cornmarket', 'Butcher', 'Cheapside', 'Exchange', 'Mercer Row', 'Bread', 'Fleece', 'Cattle'],
    ['Furnace', 'Foundry', 'Boiler', 'Collier', 'Hammer', 'Coke', 'Railway', 'Engine'],
    ['Linden', 'Bath', 'Orchard', 'Crescent', 'Elm', 'Garden', 'Assembly', 'Park'],
    ['Mill', 'Hedgerow', 'Brickfield', 'Pasture', 'Windmill', 'Nursery', 'Ash', 'Boundary'],
    ['Ferry', 'Willow', 'Marsh', 'Towpath', 'Water', 'Osier', 'Bridge', 'Reed']
  ];
  const uses = [
    ['residential', 'civic', 'retail'],
    ['warehouse', 'industrial', 'residential'],
    ['residential', 'lodging', 'retail'],
    ['retail', 'commercial', 'residential'],
    ['industrial', 'warehouse', 'residential'],
    ['residential', 'garden', 'commercial'],
    ['residential', 'agricultural', 'vacant'],
    ['residential', 'warehouse', 'vacant']
  ];
  function createCity() {
    const city = { revision: 3, districts: [], streets: [], parcels: [], landmarks: [] };
    for (let d = 0; d < districts.length; d++) {
      const [id, name, gx, gy] = districts[d], x = (gx + 1) * 240, y = (gy + 1) * 240;
      city.districts.push({ id, name, x, y, width: 240, height: 240 });
      for (let j = 0; j < 8; j++) {
        const sid = id + '-s' + j, h = j < 4, k = j % 4, offset = 30 + k * 60;
        city.streets.push({
          id: sid,
          district: id,
          name: streetNames[d][j] + (h ? ' Street': ' Lane'),
          points: h ? [[x, y + offset], [x + 240, y + offset]]: [[x + offset, y], [x + offset, y + 240]]
        });
      }
      for (let row = 0; row < 12; row++)for (let col = 0; col < 12; col++) {
        const bx = Math.floor(col / 3), by = Math.floor(row / 3), cx = col % 3, cy = row % 3;
        const px = x + bx * 60 + cx * 8 + 2, py = y + by * 60 + cy * 8 + 2;
        const sid = id + '-s' + by;
        const pid = id + '-p' + (row * 12 + col);
        const landUse = uses[d][(row * 7 + col * 3 + d) % 3];
        city.parcels.push({
          id: pid,
          district: id,
          street: sid,
          address: 1 + row * 12 + col,
          x: px,
          y: py,
          width: 7,
          height: 7,
          landUse,
          occupied: landUse !== 'vacant' && (row * 13 + col * 7 + d) % 5 !== 0,
          buildingId: landUse === 'vacant' ? null: pid + '-building'
        });
      }
    }
    const landmarks = [
      ['old-borough', 'Guildhall', 'government'],
      ['old-borough', 'St Anne’s Church', 'religion'],
      ['old-borough', 'Borough Magistrates’ Court', 'justice'],
      ['old-borough', 'Central Police Office', 'police'],
      ['east-docks', 'Custom House', 'government'],
      ['east-docks', 'Blackwater Dock Company', 'shipping'],
      ['east-docks', 'Seamen’s Mission', 'charity'],
      ['rookery', 'St Jude’s Workhouse', 'charity'],
      ['rookery', 'The Copper Kettle', 'public-house'],
      ['market-ward', 'Corn Exchange', 'commerce'],
      ['market-ward', 'Covered Market', 'commerce'],
      ['market-ward', 'Blackwater Savings Bank', 'finance'],
      ['iron-quarter', 'Pinfold Ironworks', 'industry'],
      ['iron-quarter', 'Blackwater Railway Station', 'transport'],
      ['iron-quarter', 'Municipal Gasworks', 'utility'],
      ['west-end', 'Assembly Rooms', 'culture'],
      ['west-end', 'Royal Infirmary', 'health'],
      ['west-end', 'Botanical Gardens', 'park'],
      ['northfields', 'Northfields Cemetery', 'cemetery'],
      ['southbank', 'Southbank Ferry House', 'transport']
    ];
    landmarks.push(...[
      ["old-borough", "Borough Gaol", "jail"],
      ["old-borough", "High Court", "justice"],
      ["old-borough", "Central Fire Station", "fire"],
      ["old-borough", "General Post Office", "post"],
      ["old-borough", "Municipal Archives", "archive"],
      ["old-borough", "Registry Office", "government"],
      ["old-borough", "Blackwater Cathedral", "religion"],
      ["old-borough", "Public Library", "library"],
      ["east-docks", "Harbour Fire Station", "fire"],
      ["east-docks", "Harbour Police Station", "police"],
      ["east-docks", "Bonded Warehouses", "warehouse"],
      ["east-docks", "Dry Dock", "shipping"],
      ["east-docks", "Fish Market", "commerce"],
      ["east-docks", "Harbour Telegraph Office", "communications"],
      ["east-docks", "Salt Company Wharf", "shipping"],
      ["rookery", "St Jude's School", "school"],
      ["rookery", "Public Baths", "sanitation"],
      ["rookery", "Free Dispensary", "health"],
      ["rookery", "Rookery Police Station", "police"],
      ["rookery", "Bostock's Gaming Rooms", "gambling"],
      ["rookery", "Kettle's Pawn Office", "retail"],
      ["rookery", "Rudge Public House", "public-house"],
      ["market-ward", "Bell & Sons Department Store", "department-store"],
      ["market-ward", "Ashcombe Private Bank", "finance"],
      ["market-ward", "Wetherby Assurance", "finance"],
      ["market-ward", "Chamber of Commerce", "commerce"],
      ["market-ward", "Blackwater Gazette", "publishing"],
      ["market-ward", "Stanhope & Partners", "professional"],
      ["market-ward", "Cartwright Grand Hotel", "hotel"],
      ["market-ward", "Central Theatre", "culture"],
      ["market-ward", "Mercers' Arcade", "retail"],
      ["market-ward", "Stock Exchange", "finance"],
      ["iron-quarter", "Iron Quarter Fire Station", "fire"],
      ["iron-quarter", "Hargreaves Textile Mills", "industry"],
      ["iron-quarter", "Loxley Chemical Works", "industry"],
      ["iron-quarter", "Railway Freight Depot", "transport"],
      ["iron-quarter", "Municipal Waterworks", "utility"],
      ["iron-quarter", "Engineering Institute", "school"],
      ["iron-quarter", "Workers' Hall", "culture"],
      ["west-end", "Bicknell Medical Practice", "health"],
      ["west-end", "Blackwater College", "school"],
      ["west-end", "Grammar School", "school"],
      ["west-end", "Museum and Gallery", "culture"],
      ["west-end", "Vesper Club", "club"],
      ["west-end", "Penrose Auction House", "commerce"],
      ["west-end", "Maternity Hospital", "health"],
      ["west-end", "West End Library", "library"],
      ["northfields", "Northfields Penitentiary", "prison"],
      ["northfields", "Northfields School", "school"],
      ["northfields", "Municipal Reservoir", "utility"],
      ["northfields", "Isolation Hospital", "health"],
      ["northfields", "Orphanage", "charity"],
      ["northfields", "Market Gardens", "agricultural"],
      ["northfields", "Suburban Station", "transport"],
      ["southbank", "Southbank School", "school"],
      ["southbank", "Southbank Fire Station", "fire"],
      ["southbank", "Municipal Slaughterhouse", "industry"],
      ["southbank", "Sewage Works", "sanitation"],
      ["southbank", "Fenwick Sporting Hall", "sport"],
      ["southbank", "Fallow Distillery", "industry"],
      ["southbank", "Southbank Public Park", "park"],
      ["southbank", "Southbank Police Station", "police"]
    ]);
    const used = new Set();
    for (const [district, name, type] of landmarks) {
      const p = city.parcels.find(p => p.district === district && p.occupied && !used.has(p.id));
      used.add(p.id);
      p.landUse = type;
      p.landmarkId = 'landmark-' + city.landmarks.length;
      city.landmarks.push({ id: p.landmarkId, name, type, district, parcelId: p.id, buildingId: p.buildingId });
    }
// Warp the survey consistently: shared district boundaries remain fixed.
function surveyPoint(d, x, y) {
      const u = (x - d.x) / 240, v = (y - d.y) / 240;
      const envelope = Math.sin(Math.PI * u) * Math.sin(Math.PI * v);
      const amplitude = ({
        'old-borough': 19,
        'rookery': 17,
        'market-ward': 10,
        'west-end': 12,
        'northfields': 22,
        'southbank': 16,
        'east-docks': 5,
        'iron-quarter': 4
      })[d.id];
      return [Math.round((x + amplitude * envelope * Math.sin(v * 7 + u * 3)) * 100) / 100, Math.round((y + amplitude * envelope * Math.cos(u * 6 - v * 3)) * 100) / 100];
    }
    for (const street of city.streets) {
      const d = city.districts.find(d => d.id === street.district), [a, b] = street.points;
      street.points = Array.from({ length: 13 }, (_, i) => surveyPoint(d, a[0] + (b[0] - a[0]) * i / 12, a[1] + (b[1] - a[1]) * i / 12));
    }
    for (const p of city.parcels) {
      const d = city.districts.find(d => d.id === p.district);
      const n = Number(p.id.split('-p').pop());
      const w = 5 + (n * 7 % 3), h = 5 + (n * 11 % 3);
      p.footprint = [[p.x, p.y], [p.x + w, p.y], [p.x + w, p.y + h], [p.x, p.y + h]].map(([x, y]) => surveyPoint(d, x, y));
    }
// River occupies a reserved corridor between the northern and southern districts.
const riverY = x => 480 + 9 * Math.sin(x / 120);
    city.waterways = [{
      id: 'river-blackwater',
      name: 'River Blackwater',
      width: 22,
      points: Array.from({ length: 49 }, (_, i) => [i * 20, riverY(i * 20)])
    }];
    city.coast = { id: 'east-coast', name: 'The Ocean', points: [[960, 0], [1060, 0], [1060, 720], [960, 720]] };
    city.bridges = [270, 510, 750].map((x, i) => ({
      id: 'bridge-' + i,
      name: ['Borough Bridge', 'Market Bridge', 'Iron Bridge'][i],
      points: [[x, riverY(x) - 17], [x, riverY(x) + 17]]
    }));
    city.railways = [{ id: 'railway-main', name: 'Blackwater Railway', points: [[0, 400], [240, 400], [480, 390], [720, 360], [950, 360]] }];
// Shift footprints out of the reserved river corridor, preserving identities.
for (const p of city.parcels) {
      const d = city.districts.find(d => d.id === p.district);
      const south = d.y >= 480;
      if (south) {
        const move = y => 505 + (y - 480) * 215 / 240;
        p.y = move(p.y);
        p.footprint = p.footprint.map(([x, y]) => [x, move(y)]);
      }else if (d.y === 240) {
        const move = y => 240 + (y - 240) * 215 / 240;
        p.y = move(p.y);
        p.footprint = p.footprint.map(([x, y]) => [x, move(y)]);
      }
    }
    return city;
  }
  function validateCity(c) {
    const ids = new Set(), districtIds = new Set(c.districts.map(d => d.id)), streetIds = new Set(c.streets.map(s => s.id));
    for (const e of [...c.districts, ...c.streets, ...c.parcels, ...c.landmarks]) {
      if (ids.has(e.id))return false;
      ids.add(e.id);
    }
    return c.landmarks.every(l => c.parcels.some(p => p.id === l.parcelId && p.landmarkId === l.id && p.district === l.district && p.buildingId === l.buildingId)) && c.streets.every(s => districtIds.has(s.district)) && c.parcels.every(p => districtIds.has(p.district) && streetIds.has(p.street) && p.width > 0 && p.height > 0);
  }
  function districtMetrics(city, state) {
    const result = city.districts.map(d => ({ id: d.id, residents: 0, present: 0, cash: 0, incidents: 0 }));
    const at = i => Number.isInteger(i) && i >= 0 && i < result.length ? result[i]: null;
    for (const p of state.people) {
      const home = at(p.home ?? p.place), present = at(p.place);
      if (home) {
        home.residents++;
        home.cash += p.cash;
      }
      if (present)present.present++;
    }
    for (const e of state.incidents ?? []) {
      const d = at(e.district);
      if (d && e.day >= state.day - 29 && e.day <= state.day)d.incidents++;
    }
    return result;
  }
  function assignAddresses(city, state) {
 // Once a person has both assignments, ordinary map renders need no parcel search.
 if (state.people.every(p => p.homeParcelId && p.workParcelId))return state;
    const used = new Set(), homes = new Map(), occupied = new Map();
    for (const p of state.people)if (p.homeParcelId)used.add(p.homeParcelId);
    for (const q of city.parcels) {
      if (!q.occupied)continue;
      if (!occupied.has(q.district))occupied.set(q.district, []);
      occupied.get(q.district).push(q);
      if (!q.landmarkId && q.landUse === 'residential') {
        if (!homes.has(q.district))homes.set(q.district, []);
        homes.get(q.district).push(q);
      }
    }
    const types = {
      watch: ['police', 'government'],
      work: ['shipping', 'industry', 'industrial', 'warehouse'],
      porter: ['commerce', 'retail', 'warehouse'],
      sweep: ['retail', 'commerce'],
      messenger: ['commercial', 'government', 'retail']
    };
    for (const p of state.people) {
      if (p.homeParcelId && p.workParcelId)continue;
      const d = city.districts[p.home ?? p.place];
      if (!d)continue;
      if (!p.homeParcelId) {
        const q = homes.get(d.id)?.find(q => !used.has(q.id));
        if (q) {
          p.homeParcelId = q.id;
          used.add(q.id);
        }
      }
      if (!p.workParcelId) {
        const options = Object.hasOwn(types, p.occupation) ? types[p.occupation]: ['commercial'];
        const q = occupied.get(d.id)?.find(q => options.includes(q.landUse));
        if (q)p.workParcelId = q.id;
      }
    }
    return state;
  }
  const api = { createCity, validateCity, districtMetrics, assignAddresses };
  if (typeof module !== 'undefined')module.exports = api; else root.BlackwaterCity = api;
})(typeof globalThis !== 'undefined' ? globalThis: this);
