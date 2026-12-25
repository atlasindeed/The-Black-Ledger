let state = fresh();
const el = id => document.getElementById(id);
const money = n => '£' + Math.floor(n / 240) + ' ' + Math.floor(n % 240 / 12) + 's ' + n % 12 + 'd';
const city = BlackwaterCity.createCity();
