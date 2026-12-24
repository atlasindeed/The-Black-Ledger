/* Knowledge and social state domain. */
(function(root) {
  'use strict';
  function createSocial(resolveEntity) {
    function recordKnowledge(s, { observer, subject, topic, value, source, confidence = 100 }) {
      if (!resolveEntity(s, observer) || !resolveEntity(s, subject) || !resolveEntity(s, source) || !['identity', 'occupation', 'affiliation', 'reputation', 'intention'].includes(topic) || typeof value !== 'string' || !value.trim() || value.length > 240 || !Number.isInteger(confidence) || confidence < 0 || confidence > 100)return false;
      const k = s.knowledge??=[];
      const prior = k.find(x => x.observer === observer && x.subject === subject && x.topic === topic && x.value === value && x.source === source);
      if (prior) {
        prior.confidence = confidence;
        prior.day = s.day;
      }else k.push({ observer, subject, topic, value, source, confidence, day: s.day });
      return true;
    }
    function knownClaims(s, observer, subject, topic) {
      return (s.knowledge ?? []).filter(k => k.observer === observer && (!subject || k.subject === subject) && (!topic || k.topic === topic)).map(k => ({ ...k }));
    }
    function discloseClaim(s, speaker, listener, subject, topic, value) {
      const a = resolveEntity(s, speaker), b = resolveEntity(s, listener);
      if (!a || !b || speaker === listener || !speaker.startsWith('person:') || !listener.startsWith('person:') || a.place !== b.place)return false;
      const claim = knownClaims(s, speaker, subject, topic).filter(k => k.value === value).sort((a, b) => b.confidence - a.confidence)[0];
      if (!claim)return false;
      return recordKnowledge(s, { observer: listener, subject, topic, value, source: speaker, confidence: Math.floor(claim.confidence * 0.75) });
    }
    function observePerson(s, i, j) {
      const a = s.people[i], b = s.people[j];
      if (!a || !b || i === j || a.place !== b.place)return false;
      return recordKnowledge(s, { observer: 'person:' + a.id, subject: 'person:' + b.id, topic: 'identity', value: b.name, source: 'person:' + b.id });
    }
    function validKnowledge(s) {
      if (s.knowledge === undefined)return true;
      if (!Array.isArray(s.knowledge))return false;
      return s.knowledge.every(k => k && resolveEntity(s, k.observer) && resolveEntity(s, k.subject) && resolveEntity(s, k.source) && ['identity', 'occupation', 'affiliation', 'reputation', 'intention'].includes(k.topic) && typeof k.value === 'string' && k.value.trim() && k.value.length <= 240 && Number.isInteger(k.confidence) && k.confidence >= 0 && k.confidence <= 100 && Number.isSafeInteger(k.day) && k.day >= 0 && k.day <= s.day);
    }
// Directional attitudes and audience-specific standing are independent of wealth.
const attitudeAxes = ['trust', 'respect', 'fear', 'affection', 'loyalty', 'rivalry'];
    function attitude(s, observer, subject) {
      const x = (s.attitudes ?? []).find(x => x.observer === observer && x.subject === subject);
      return Object.fromEntries(attitudeAxes.map(k => [k, x?.[k] ?? 0]));
    }
    function changeAttitude(s, observer, subject, delta) {
      if (observer === subject || !resolveEntity(s, observer) || !resolveEntity(s, subject) || !delta || Object.entries(delta).some(([k, v]) => !attitudeAxes.includes(k) || !Number.isSafeInteger(v) || Math.abs(v) > 100))return false;
      const list = s.attitudes??=[];
      let x = list.find(x => x.observer === observer && x.subject === subject);
      if (!x) {
        x = { observer, subject, ...attitude(s, observer, subject) };
        list.push(x);
      }
      for (const [k, v] of Object.entries(delta))x[k] = Math.max( - 100, Math.min(100, x[k] + v));
      return true;
    }
    const socialClasses = ['destitute', 'working', 'middle', 'upper', 'aristocratic'];
    function setSocialClass(s, ref, rank) {
      const p = resolveEntity(s, ref);
      if (!p || !ref.startsWith('person:') || !socialClasses.includes(rank))return false;
      p.socialClass = rank;
      return true;
    }
    function audienceStanding(s, subject, audience) {
      return (s.standing ?? []).find(x => x.subject === subject && x.audience === audience)?.score ?? 0;
    }
    function assessStanding(s, { subject, audience, observer, topic, value, delta }) {
      if (!resolveEntity(s, subject) || !resolveEntity(s, audience) || !Number.isSafeInteger(delta) || Math.abs(delta) > 100 || !knownClaims(s, observer, subject, topic).some(k => k.value === value && k.confidence >= 50) || observer !== audience)return false;
      const list = s.standing??=[];
      let x = list.find(x => x.subject === subject && x.audience === audience);
      if (!x) {
        x = { subject, audience, score: 0, assessments: [] };
        list.push(x);
      }
      if (x.assessments.some(k => k.topic === topic && k.value === value))return false;
      x.score = Math.max( - 100, Math.min(100, x.score + delta));
      x.assessments.push({ topic, value, day: s.day });
      return true;
    }
    function validSocialState(s) {
      const seen = new Set();
      for (const x of s.attitudes ?? []) {
        if (!x || !resolveEntity(s, x.observer) || !resolveEntity(s, x.subject) || x.observer === x.subject || seen.has(x.observer + '|' + x.subject) || !attitudeAxes.every(k => Number.isInteger(x[k]) && Math.abs(x[k]) <= 100))return false;
        seen.add(x.observer + '|' + x.subject);
      }
      return s.people.every(p => p.socialClass === undefined || socialClasses.includes(p.socialClass)) && (s.standing ?? []).every(x => x && resolveEntity(s, x.subject) && resolveEntity(s, x.audience) && Number.isInteger(x.score) && Math.abs(x.score) <= 100 && Array.isArray(x.assessments));
    }
    return {
      recordKnowledge,
      knownClaims,
      discloseClaim,
      observePerson,
      validKnowledge,
      attitudeAxes,
      attitude,
      changeAttitude,
      socialClasses,
      setSocialClass,
      audienceStanding,
      assessStanding,
      validSocialState
    };
  }
  const api = { createSocial };
  if (typeof module !== 'undefined' && module.exports)module.exports = api; else root.BlackLedgerSocial = api;
})(typeof globalThis !== 'undefined' ? globalThis: this);
