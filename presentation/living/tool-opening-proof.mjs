import assert from 'node:assert/strict';
import {startCampaign} from '../../reboot/campaign-start.mjs';
import {act} from '../../reboot/game.mjs';
import {forced} from '../../reboot/action-time.mjs';
import {toolOffers} from '../../reboot/ordinary-tool.mjs';
export function fundedToolOpening(){
 const s=startCampaign(1851,{ordinaryTools:true}),p=s.people[0];
 const run=c=>{for(let n=0;n<40;n++){if(forced(p))act(s,'sleep 8h');const r=act(s,c);if(!r?.forcedRest&&!r?.travelOnly)return r;}throw Error('Unavailable '+c);};
 for(let n=0;n<40&&p.cash<20;n++)try{run('work 10')}catch{run('next')};
 while(p.locationWard!==6)run('walk 6');
 for(let n=0;n<12&&!toolOffers(s,p).some(q=>q.available);n++){run('next');while(p.locationWard!==6)run('walk 6');}
 assert.ok(toolOffers(s,p).some(q=>q.available));return s;
}
