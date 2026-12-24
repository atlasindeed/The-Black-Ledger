# The Black Ledger — Canonical development roadmap

[Home](README.md) · [Engineering journal](DEVLOG.md) · [Agent handbook](AGENTS.md)

This is the sole active project roadmap. R00–R08 are parallel capability gates, not sequential releases. Historical task IDs remain valid for traceability. Design contracts: [simulation architecture](docs/simulation-reorientation.md), [economic architecture](docs/economic-architecture.md), [founding world](docs/founding-world.md). The [requirement hierarchy](docs/architecture-inventory.json) tracks feature evidence; no gate is verified yet.

## Product scope

Crime-first, menu-driven Victorian life sandbox in persistent Blackwater (river through city, ocean east, national identity ambiguous). Begin with sixpence; pursue legitimate or criminal careers, build organizations and dynasties, reshape the city or suffer genuine ruin. Approximately 200 years with a hard cutoff and persistent Victorian technological envelope. 30–50 fully simulated people, approximately 300 background NPCs, aggregate remaining population and workforce. Offline, asset-independent, deterministic core; contextual map, society, enterprise, ledger and gazette interfaces.

## Capability gates

| Gate | Scope and deliverables | Current evidence / acceptance |
|---|---|---|
| R00 Foundation and delivery | Integration, deterministic regression, save migration/recovery, browser QA, accessibility, packaging, release engineering, security and governance | Prototype and architecture tracker merged; final native integration 154/154. Browser QA remains pending; hosted CI has not started jobs. |
| R01 Entities and assets | Stable identities, accounts, integer-penny ledger, ownership, custody, property, equipment, liabilities, inventory, clock and events | Core primitives integrated; validate conservation, atomicity, migration and reference integrity. |
| R02 Human agency | Observer knowledge, directional relationships, class, audience reputation, goals, skills, needs, health, education, leisure, households, marriage, adoption, family and autonomous decisions | Foundations integrated; personal life and complete demographic lifecycle pending. Validate independent decisions and information boundaries. |
| R03 Agreements and finance | Offers, negotiation, employment, access, credit, lending, insurance, shares, partnerships, obligations, disputes and settlement | Primitives integrated; expand financial and contractual breadth, enforce actual balances and obligations. |
| R04 Activities and economy | Shared player/NPC resolver; commodity and service markets, funded regional trade, class demand, recipes, procurement, workforce, production, transport, infrastructure and construction | 198 goods/services, seeded workforce and trade integrated; live funded settlement, household demand and production breadth pending. |
| R05 Organizations and enterprise | Formation, authority, staffing, delegation, autonomous agendas, competition, legitimate firms, criminal organizations, municipal services and ownership | Founding world and facility foundations exist; delegation, authority and autonomous enterprise breadth pending. |
| R06 Institutions, crime and consequences | Jurisdictional law, licenses, customs, police, evidence, courts, representation, incarceration, politics, public contracts, corruption, criminal services, gambling settlement, default, liquidation, bankruptcy and terminal failure | Dated laws and criminal operations integrated; enforcement, justice, institutional power and failure paths pending. |
| R07 World and playable breadth | Canonical city, streets/parcels, evolving land use, contextual menus, careers across all domains, founding families, news, gambling minigames, content and presentation | Seeded city and contextual UI integrated; content breadth, complete gameplay loops and visual polish pending. |
| R08 Historical continuity | Bounded cast, population turnover, succession, estates, regional autonomy, foreign influence, urban evolution, archives, performance and 200-year balance | Overnight reliability, transport, regional planning and archive candidates merged; live archive retention and economic stability unresolved. |

## Current integration queue

Use the [generated current queue](docs/development-status.md#current-queue) for engineering priorities and [open issues](../../issues) for active claims. Requirement IDs and exact acceptance criteria live in the [work index](docs/development-work-index.md); the roadmap specifies long-term product scope only.

## Full content and release targets

Targets are provisional minimums, not completion claims or deadlines. Counts never substitute for playable quality.

| Domain | Scope / target |
|---|---|
| Personal life and work | Housing, health, education, family, retirement; 5 backgrounds, 25 jobs, apprenticeships, trades and professional work; at least 3 viable early-game strategies. |
| City and geography | 8 districts, 60 streets, 1,000 parcels, 500 occupied, 20 landmarks, 5 overlays; stress-test 5,000 parcels; canonical geography never regenerated. |
| Economy | 198 registered goods/services as baseline; 120–160 recipes, 150–250 legitimate enterprise archetypes, 40–70 illicit operations; retail, wholesale, industry, finance, transport, utilities, research and patents. |
| Society and information | Clubs, churches, charities, unions, mutual aid, newspapers, publishing, entertainment, investigation, rumor; 25 social actions, audience-specific reputation. |
| Underworld | At least 8 criminal career families, 50 criminal actions; illicit commerce, theft, fraud, criminal employment, coercion, corruption, rivalries and non-commodity services. |
| Gambling | Faro, hazard, roulette, brag, poker, vingt-et-un, baccarat, three-card monte, racing, prizefighting, billiards and lotteries; fictional money only. |
| Justice and power | 15 offense types, 6 evidence categories, 6 case states; 8 institution types, 6 offices, 20 policies, 15 strategic projects; elections, public contracts, regulation and diplomacy. |
| Organizations | 10 organization types, 20 delegatable actions, 30 autonomous organizations; aggregate staff and shared authority. |
| Urban change and capital | 10 transformations, 12 land uses; private/public infrastructure, concessions, maintenance, philanthropy, monuments and construction; distinct prosperous/static/declining 20-year runs. |
| International and legacy | Migration, foreign capital, technology diffusion, trade disruptions, political influence, adoption parity, inheritance, independent successors, 30 historical events, hard campaign cutoff and legacy summary. |
| Presentation and release | Contextual map and menus, society/enterprise/ledger/gazette, accessible controls, offline desktop packaging, 12 career families, 200 actions, 300 events, asset-independent portrait presentation, zero critical/high defects. |

## Acceptance and engineering

- Player and NPC use shared activities; test retail, transport, professional work, entertainment, criminal employment, illicit enterprise, public service and family life without bespoke progression flags.
- Verify independent competition, hidden affiliations, failed deals, insolvency, succession, permanent loss of agency and consequences across domains.
- Test 1/10/50/200-year campaigns for conservation, real purchasing power, demographic stability, genealogy, archive integrity, deterministic replay and bounded computation.
- Provisional performance on documented reference hardware: 60fps map interaction where feasible, p95 action response under 100ms, 365-day headless run under 10s, save/load under 2s; 5,000 parcels with normal active ceiling 50 and approximately 300 background actors.
- Each task: isolated branch, evidence, tests, migration implications, DEVLOG entry and PR. No merge without Atlas approval. Only integration owner certifies gates.
- Update affected requirement IDs in the canonical hierarchy and regenerate all views when evidence changes. Public release requires separate legal, security and owner approval; no release date promised.

## Architecture decomposition prerequisite
[Work decomposition and architecture traceability](docs/work-decomposition.md) (R00-WBS-01, issue #26) defines the initial audit and migration sequence. [Source inventory](docs/architecture-inventory.json) is provisional and does not supersede capability evidence. All 62 capabilities and 441 leaves have been decomposed and reconciled. Narrow acceptance, full browser QA, live funded economy and release verification remain separate gates.
