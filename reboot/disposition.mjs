// A resident has the same seeded disposition before and after detail promotion.
// Keep the existing generator exact; querying an anonymous/background person
// is pure and does not grant detailed reputation, information or employment.
import {Rng} from './vendor/rng.mjs';
export function seededDisposition(p){
 const r=new Rng(p.personalitySeed??p.id+813);
 const draw=(names,shape=x=>x)=>Object.fromEntries(names.split(' ').map(k=>[k,shape(r.next())]));
 const vice=x=>x<.90?x*.75:.675+(x-.90)*3.25;
 return {traits:draw('pride greed lust envy gluttony wrath sloth',vice),tastes:draw('food entertainment savings vice'),virtue:r.next()<.03?['mercy','charity','diligence'][r.int(0,2)]:null};
}
export function disposition(p){
 const defaults=seededDisposition(p);
 return {traits:{...(p.traits??defaults.traits)},tastes:{...(p.tastes??defaults.tastes)},virtue:Object.hasOwn(p,'virtue')?p.virtue:defaults.virtue};
}
