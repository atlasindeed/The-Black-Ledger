function renderCity(p) {
  const map = el('map'), mode = el('mapMode').value, metrics = BlackwaterCity.districtMetrics(city, state);
  const colors = {
    residential: '#887f6a',
    industrial: '#79594d',
    warehouse: '#827d6d',
    retail: '#a18a5b',
    commercial: '#9c8b66',
    garden: '#82936e',
    agricultural: '#a2a77b',
    vacant: '#c9c2a7'
  };
  const metricKey = { population: 'residents', wealth: 'cash', crime: 'incidents' }[mode];
  const max = metricKey ? Math.max(1, ...metrics.map(m => m[metricKey])): 1;
  function districtColor(i) {
    if (!metricKey)return p.place === i ? '#b8b58c': '#c4b99d';
    const t = metrics[i][metricKey] / max;
    return 'hsl(' + (mode === 'crime' ? 12: mode === 'wealth' ? 43: 135) + ' ' + (15 + t * 45) + '% ' + (84 - t * 40) + '%)';
  }
  function parcelColor(q) {
    return mode === 'occupancy' ? (q.occupied ? '#536d53': '#c6a16b'): mode === 'land' ? (q.landmarkId ? '#854b39': colors[q.landUse] || '#726a58'): '#716b5a';
  }
  el('mapLegend').textContent = metricKey ? 'Darker = higher ' + (mode === 'crime' ? 'recorded illicit attempts': mode === 'wealth' ? 'tracked resident cash': 'tracked resident count') + '; not a citywide census.': mode === 'occupancy' ? 'Green: occupied · Ochre: unoccupied': 'Brown: residences · Red: industry / landmarks · Green: gardens · Gold: commerce';
  map.innerHTML = city.districts.map((d, i) => '<g class="district" role="button" tabindex="0" data-id="' + i + '" aria-label="' + d.name + '"><rect x="' + d.x + '" y="' + d.y + '" width="240" height="240" fill="' + districtColor(i) + '" stroke="#82795e"/>' + city.streets.filter(s => s.district === d.id).map(s => '<polyline points="' + s.points.map(p => p.join(',')).join(' ') + '" stroke="#eee5ce" stroke-width="6" fill="none"/>').join('') + city.parcels.filter(q => q.district === d.id).map(q => '<polygon class="parcel" data-parcel="' + q.id + '" points="' + q.footprint.map(p => p.join(',')).join(' ') + '" fill="' + parcelColor(q) + '" opacity="' + (mode === 'occupancy' || q.occupied ? 1: .45) + '"/>').join('') + '<text x="' + (d.x + 120) + '" y="' + (d.y + 228) + '" text-anchor="middle" font-size="16" fill="#363e32">' + d.name + (metricKey ? ' · ' + (mode === 'wealth' ? money(metrics[i][metricKey]): metrics[i][metricKey]): '') + (p.place === i ? ' •': '') + '</text></g>').join('');
  map.insertAdjacentHTML('beforeend', '<g pointer-events="none"><polygon points="' + city.coast.points.map(p => p.join(',')).join(' ') + '" fill="#a3bdb9"/><text x="1010" y="360" transform="rotate(90 1010 360)" text-anchor="middle" fill="#456b70" font-size="18" letter-spacing="4">THE OCEAN</text>' + city.waterways.map(w => '<polyline points="' + w.points.map(p => p.join(',')).join(' ') + '" fill="none" stroke="#a3bdb9" stroke-width="' + w.width + '"/>').join('') + city.bridges.map(b => '<polyline points="' + b.points.map(p => p.join(',')).join(' ') + '" stroke="#89775a" stroke-width="9"/>').join('') + city.railways.map(b => '<polyline points="' + b.points.map(p => p.join(',')).join(' ') + '" fill="none" stroke="#514b40" stroke-width="2" stroke-dasharray="5 3"/>').join('') + '</g>');
  map.querySelectorAll('.district').forEach(g => {
    const go = () => {
      travel(state, 0, + g.dataset.id);
      render()
    };
    g.onclick = e => {
      if (!e.target.dataset.parcel)go()
    };
    g.onkeydown = e => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        go()
      }
    }
  });
  map.querySelectorAll('.parcel').forEach(g => g.onclick = e => {
    e.stopPropagation();
    const q = city.parcels.find(q => q.id === g.dataset.parcel), s = city.streets.find(s => s.id === q.street), l = city.landmarks.find(l => l.id === q.landmarkId);
    el('propertyInfo').textContent = (l ? l.name + ' · ': '') + q.address + ' ' + s.name + ' · ' + q.landUse + ' · ' + (q.occupied ? 'Occupied': 'Unoccupied') + ' · Residents: ' + state.people.filter(p => p.homeParcelId === q.id).map(p => p.name).join(', ') + ' · Assigned workers: ' + state.people.filter(p => p.workParcelId === q.id).map(p => p.name).join(', ');
  });
}
