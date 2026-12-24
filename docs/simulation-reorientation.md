# Simulation architecture reorientation

## Product direction
The Black Ledger is a crime-first menu-driven Victorian life sandbox (approximately 200 years, fixed cutoff, persistent Victorian technological envelope), with unusually deep criminal, commercial and social simulation. Crime is central but optional. Careers emerge from decisions, resources and relationships, not classes or scripted ladders. Preserve Blackwater's deliberately ambiguous national identity, river and eastern ocean. Existing city, accounting, trade and regional simulation are useful foundations, not evidence that the intended sandbox is complete.

## Universal simulation contracts
- Actors: persistent identity, skills, needs, health, ambitions, dispositions, schedules, resources and authority.
- Knowledge: observer-specific claims, provenance, confidence, discovery, secrecy and misinformation. Never expose hidden affiliations automatically.
- Relationships: directional trust, loyalty, fear, affection, rivalry, obligation, affiliation and authority.
- Assets: ownership, custody, access, condition, capacity, location, equipment, inventory and capital.
- Agreements: parties, offers, counteroffers, consideration, obligations, deadlines, fulfillment, breach and dispute.
- Activities: declarative prerequisites, time, resources, outputs, participants, risks, observable consequences and legal classification. Same resolver for player and NPC.
- Organizations: membership, roles, authority, objectives, assets, accounts, operating policies and delegated assignments; no hardcoded career ladder.
- Institutions: jurisdiction, rules, evidence, procedures, discretion and capacity.
- Markets: actual offers, buyers, sellers, substitutes, availability, prices, transport and settlement.
- Events: causal records with actor, target, location, time, outcomes and visibility; public news derived from observable events.
- World: domestic regions and foreign powers with aggregate state, evolving interests and trade connections.

## Breadth matrix (design targets, not implemented)
| Domain | Activities and emergent careers |
|---|---|
| Personal life | Housing, household budgets, health, education, leisure, marriage, family, inheritance, retirement |
| Work | Apprenticeships, casual labor, skilled trades, professional services, domestic service, employment contracts |
| Commerce | Retail, wholesale, brokerage, hospitality, auctions, import/export, warehousing, distribution |
| Industry | Workshops, factories, construction, utilities, mining, machinery, research, patents |
| Transport | Railways, shipping, carriage services, freight, passenger travel, infrastructure concessions |
| Finance | Savings, lending, insurance, shares, partnerships, insolvency, investment |
| Society | Clubs, churches, charities, salons, unions, mutual aid, reputation, class mobility |
| Information | Newspapers, publishing, entertainment, correspondence, investigation, rumor |
| Public life | Municipal administration, elections, public contracts, regulation, diplomacy |
| Justice | Police, witnesses, evidence, courts, lawyers, incarceration, rehabilitation |
| Underworld | Illicit commerce, gambling, theft, fraud, coercion, corruption, criminal employment, clandestine associations, rivalries |
| International | Migration, foreign capital, technology diffusion, diplomacy, trade disruptions, political influence |
| Legacy | Succession, estates, institutional continuity, historical change |

## Implementation order
The [canonical roadmap](../ROADMAP.md) owns gate definitions and task sequencing. This document specifies design contracts.

## Acceptance scenarios
A player can discover an opportunity through a person without knowing all their affiliations; negotiate an agreement; acquire premises and equipment; employ people; delegate work; face independent competition; change direction or retire. Validate across legitimate retail, transport, professional work, entertainment, criminal employment, illicit enterprise, public service and family life. No scenario-specific progression flags. NPCs use the same mechanics and can pursue conflicting objectives. Test cross-domain effects, save/reload, deterministic replay, monetary conservation and information boundaries. A railway owner can face a real autonomous criminal organization and respond through legitimate institutions or other available choices.

## Engineering guardrails
Keep current working branch and existing systems until replacements pass regressions. Do not expand hardcoded crew loops or fixed business recipes as the primary architecture. Treat current prototype as scaffolding. Keep authored content data-driven, avoid runtime LLM dependencies, and preserve approachable UI. Do not claim a subsystem complete from a single scripted demonstration. Maintain a capability matrix distinguishing implemented, tested, integrated and planned. No merge without Atlas approval.

## Power, class and failure (mandatory cross-cutting contracts)
Wealth, class, institutional authority, public standing and private influence are distinct. Reputation is audience-specific and knowledge-dependent. Justice resolves evidence, jurisdiction, representation, institutional discretion and actual resources; no automatic immunity or automatic conviction by class. Scandal can affect family, employment, credit, inheritance and public standing. Families and institutions act independently.
Financial state includes assets, liabilities, maturity, cash flow, guarantees and ownership separation. Default, insolvency, liquidation and bankruptcy are distinct; assets transfer to real buyers or creditors, losses propagate, organizations may dissolve. No guaranteed rescue, replenishment or recovery. Death or permanent loss of agency may end a career; succession only where supported by actual circumstances.
## Delivery gates
See the [canonical roadmap](../ROADMAP.md) for current delivery gates and acceptance targets. Existing fixed jobs, recipes and crews are prototype adapters to migrate, not permanent architecture.

## Generational continuity — binding expansion

The campaign uses a bounded, approximately two-century alternate Victorian chronology with a hard end date. Exact dates remain configurable pending design approval. The Victorian industrial aesthetic and technological envelope persist throughout; demographic, economic, institutional and urban change continue without requiring modern-era simulation. Family and demographic simulation are core human-agency systems, not optional flavor. Implement stable person identities independent of player control; explicit biological, adoptive, marital and guardianship edges; households distinct from genealogy; marriage, separation, birth, adoption, aging, adulthood and death. Preserve deceased persons and historical edges. Family obligations, dependents, affection, estrangement, grief, education, security and legacy influence autonomous goals without overriding individual dispositions. Kinship can create opportunities for alliances and rivalries but never guarantees loyalty. Marriage and adoption require consent/authority and configurable institutional rules. Model inheritance through actual estates, title, liabilities, wills and applicable succession rules; do not copy character statistics or automatically transfer organizations. On permanent loss of player agency, offer eligible adult biological or adopted descendants as successors, retaining their own identity, skills, knowledge, relationships and resources; no eligible successor may mean terminal campaign failure. Children develop autonomously before adulthood; avoid automatic adult replacement or time skips that erase intervening world events. Support family trees and household views with observer-specific information. Separate player-controlled entity reference from person array index and literal player ID before enabling succession. Expand demographic save validation, deterministic population lifecycle and long-run tests. Move foundational kinship and household contracts into R02/R03; estate settlement and institutional succession into R06; multi-generation playability and demographic balancing into R08. Test adoption parity, kinship cycles, marriage consent, household separation, independent motivations, estate conservation, succession identity, persistent genealogy and multi-generation replay. No implementation claimed by this design amendment.

### Bounded campaign chronology

Supersedes the earlier indefinite-duration proposal. Use a CK3-like fixed campaign window of approximately 200 years, with a hard cutoff and legacy summary. Exact calendar labels and starting dates are provisional. Technology and institutions may develop within a bounded Victorian envelope; do not require transitions into modern technological eras. Preserve generational succession, adoption parity, autonomous families and persistent historical records throughout the campaign. Test end-date handling, succession near the cutoff, bounded historical storage and multi-generation demographic stability. No runtime implementation is implied.


### Mandatory demographic and computation budgets

Population must self-regulate through fertility, mortality, housing, employment, subsistence and migration. Never rely on arbitrary deaths to meet CPU budgets. Separate aggregate population from named agents and active simulation. Provisional configurable targets: 30–50 daily active agents relevant to the player, approximately 300 monthly/event-driven background agents available for promotion; aggregate the remaining population. Promote/demote deterministically according to relevance, authority, obligations, family and events, with hysteresis and bounded per-tick work. Preserve stable IDs, genealogy, outstanding claims and material assets across tier changes. Deceased agents leave decision loops and retain compact archival records; no recursive simulation of every descendant. Protect player, eligible successors and unresolved material obligations from destructive pruning. Bound event retention and archive storage independently; use indexes for kinship and relationships rather than all-pairs scans. Stress-test full 200-year campaigns for peak active counts, population stability, memory/save growth, deterministic replay, financial conservation and genealogy integrity. Budget values are provisional until measured; this amendment is a design requirement, not implemented runtime behavior.


Population budget clarification: target 30–50 fully simulated individuals (hard normal active ceiling 50), approximately 300 background NPCs, and aggregate all other inhabitants into economic/demographic cohorts. Player relevance is the primary activation criterion, not citywide importance alone. Background actors retain compact persistent identity and material commitments; aggregate cohorts sustain labor, consumption, production and demographic turnover without individual decision loops. Promotion must displace or demote an eligible active actor rather than silently expand the budget. These targets supersede all earlier 300/3000 proposals.


## Infrastructure, concessions and monumental capital projects
Gilded Age-inspired private, municipal and mixed ownership of bridges, railways, tramways, canals, locks, docks, wharves, gasworks, waterworks, telegraph networks, ferries and wholesale markets. Infrastructure is productive property with title, concessions, access, tariffs, capacity, maintenance, operating accounts, debt, competing routes and aggregate economic effects. Major construction uses shared project contracts: sponsor, site, permissions, financing, contractors, labor/material requirements, staged milestones, expenditures, delays, completion and ongoing maintenance. Include railway terminals, bridges, sewers, opera houses, libraries, universities, hospitals, cathedrals, monuments, parks, exhibition halls, mausoleums, boulevards and workers' housing. Projects may be privately financed, municipally procured, philanthropic or jointly funded. Capital expenditure transfers money to suppliers and labor rather than deleting currency; noncommercial monuments absorb private wealth and create durable assets, prestige and recurring upkeep. Infrastructure alters transport costs, access, land demand and enterprise capacity through aggregate models, not individual traffic agents. Crime remains integral through competing interests, corruption, disputes, theft, coercion and institutional consequences, using existing general contracts. No additional NPC budget for workforce scale. Preserve ownership and obligations across succession. Implementation pending.


## Unified product vision
The interface is a map and contextual menus over persistent records, ledgers and aggregate processes, not a walkable world. Authored founding world (docs/founding-world.md) supplies recognizable criminal and legitimate dynasties, organizations and conditional strategic agendas. Activate individual agency when interests collide; larger organizations use delegated managers and aggregate staff rather than more NPCs. Canonical municipal facilities must share ownership, capacity, staffing, service, authority and accounting contracts. Private infrastructure and monumental capital projects are core wealth deployment and historical legacy mechanisms. All earlier conflicting dates or population targets are superseded by this section. No implementation claim.

## Binding economic extension
[Consolidated economic architecture](economic-architecture.md) defines expanded commodity chains, mutable jurisdictional laws, non-commodity criminal services and shared gambling settlement. Its updated economic priorities supersede conflicting earlier sequencing.
