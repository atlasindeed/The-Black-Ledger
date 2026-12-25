const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');

// Execute the real external scripts in HTML order, in a shared browser-like realm.
// This guards split-script globals and boot order, not actual DOM or IndexedDB.
test('actual HTML script order boots the game and accepts a creation and action', () => {
  const html = fs.readFileSync('index.html', 'utf8');
  const make = () => ({
    children: [], style: {}, value: '', append(...xs) { this.children.push(...xs); },
    replaceChildren() { this.children = []; }, querySelectorAll() { return []; },
    insertAdjacentHTML(_where, markup) { this.innerHTML += markup; },
    showModal() {}, close() {}
  });
  const elements = Object.fromEntries([...html.matchAll(/id="([^"]+)"/g)].map(m => [m[1], make()]));
  elements.mapMode.value = 'land';
  elements.background.value = 'dockhand';
  elements.characterName.value = 'Boswick';
  const context = vm.createContext({
    document: { getElementById: id => elements[id], createElement: make },
    window: {}, console
  });
  for (const [, src] of html.matchAll(/<script src="([^"]+)"/g)) {
    vm.runInContext(fs.readFileSync(src, 'utf8'), context, { filename: src });
  }
  assert.match(elements.stats.textContent, /Day 1/);
  assert.match(elements.map.innerHTML, /East Docks/);
  elements.profile.onsubmit({ preventDefault() {} });
  assert.match(elements.location.textContent, /Boswick/);
  const shelter = elements.actions.children.find(b => b.textContent.startsWith('Sleep rough'));
  assert.ok(shelter);
  shelter.onclick();
  assert.match(elements.stats.textContent, /Day 2/);
  elements.fundedEconomy.checked=true;
  elements.profile.onsubmit({ preventDefault() {} });
  assert.match(elements.householdEconomy.textContent,/First purchase cycle/);
  for(let i=0;i<30;i++) elements.actions.children.find(b=>b.textContent.startsWith('Sleep rough')).onclick();
  assert.match(elements.householdEconomy.textContent,/Month ending day 30/);
  assert.match(elements.householdEconomy.textContent,/bread: .*purchased, .*unmet/);
  assert.match(elements.householdEconomy.textContent,/Regional funds/);
});
