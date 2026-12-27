import {campaignExperiments,selectCampaignExperiments} from './campaign-experiments.mjs';
const flags = Object.freeze({
  '--association-world': 'assoc',
  '--premise-world': 'pw',
  '--full-world': 'fullWorld',
  '--physical-provisions': 'monthlyProvisionPolicy',
  '--voluntary-work': 'appointmentExitAutonomy',
  '--teacher-development': 'teacherDevelopment',
  '--proprietor-choice': 'ordinaryProprietorChoice',
  '--durable-repair': 'ordinaryDurableRepair',
  '--workshop-pilot': 'competitiveWorkshops',
  '--ordinary-tools': 'ordinaryTools',
  '--prototype': 'prototype',
  '--integrated-experimental': 'integratedExperimental',
  '--help': 'help',
});

export function campaignSeed(value) {
  const seed = typeof value === 'number' ? value : /^\d+$/.test(value ?? '') ? Number(value) : NaN;
  if (!Number.isSafeInteger(seed) || seed < 0 || seed > 0xffffffff) {
    throw Error('Seed must be an unsigned 32-bit integer');
  }
  return seed;
}

export function parseCampaignArguments(args) {
  const options = Object.fromEntries(Object.values(flags).map(name => [name, false]));
  let seed = 1851, path, seenSeed = false, positionalOnly = false;
  const experiments=[];
  for (let i = 0; i < args.length; i++) {
    const arg = args[i];
    if (!positionalOnly && arg === '--') {
      positionalOnly = true;
    } else if (!positionalOnly && arg === '--seed') {
      if (seenSeed) throw Error('Duplicate option --seed');
      seed = campaignSeed(args[++i]);
      seenSeed = true;
    } else if (!positionalOnly && arg === '--experiment') {
      experiments.push(args[++i]);
    } else if (!positionalOnly && Object.hasOwn(flags, arg)) {
      const flag = flags[arg];
      if (options[flag]) throw Error('Duplicate option ' + arg);
      options[flag] = true;
    } else if (!positionalOnly && arg.startsWith('-')) {
      throw Error('Unknown option ' + arg);
    } else if (!arg || path !== undefined) {
      throw Error('Supply at most one non-empty save path');
    } else {
      path = arg;
    }
  }
  const selected=selectCampaignExperiments(experiments);
  if(selected.length&&!options.integratedExperimental)throw Error('--experiment requires a fresh --integrated-experimental profile');
  return { seed, path: path ?? 'blackwater.save.json', ...options, ...(selected.length?{experiments:selected}:{}) };
}

export const campaignUsage = 'Usage: node reboot/play.mjs [SAVE] [--seed INTEGER] [--full-world | --prototype | --integrated-experimental] [options]\nUse -- before a save path beginning with a dash. Options: ' + Object.keys(flags).join(', ') + '\nOptional experiments (fresh integrated profile only): repeat --experiment NAME; '+Object.keys(campaignExperiments).join(', ');
