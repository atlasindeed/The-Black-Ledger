# Opening family roles in an industry definition

A local ordinary industry can optionally resolve its opening proprietors and part of its opening workforce using the actual seeded genealogy. Existing catalogs and definitions without this option retain their previous opening assignment procedure.

Add this object to a valid industry definition:

```json
"openingFamilies": {
  "ownerGroups": [
    {"key": "upstream", "nodes": ["source", "transport"]},
    {"key": "downstream", "nodes": ["warehouse", "processor"]}
  ],
  "workforceSlots": {
    "source": 1,
    "transport": 1,
    "warehouse": 1,
    "processor": 1
  }
}
```

- Each named node must appear in exactly one owner group. Group keys are author-facing role labels, not family names or actor IDs. At least two groups are required; each resolves to a different existing family and one eligible unique proprietor per node.
- Workforce slots are preferred opening appointments per node, bounded by that node's capacity. Their total must be positive and leave independent positions. This option cannot be combined with explicit numeric preferred worker lists.
- Families are connected components of recorded legal/adoptive and biological parent links plus reciprocal current marriages. Surnames are not used to establish kinship. Selection resolves from actual available seeded actors, deterministically. If the proprietor groups cannot be met, the definition cannot be built; no relative is invented.
- The separate workforce family is selected from actual available eligible worker families without opening proprietors. Requested slots are preferential, not guaranteed. Other seats go to eligible workers outside the three selected groups and not themselves opening proprietors. Unmet preference and unfilled seats are recorded individually. No filled appointments are taken away to satisfy a preference. Existing ordinary appointment, pay, and travel rules remain in effect.
- A group assignment is an opening record, not a perpetual family hiring constraint. Families can subsequently change ownership, leave jobs, marry or move by existing simulation rules.

Example:

```sh
node reboot/author-world.mjs reboot/industry-paper-family-example.json NEW-SAVE.json 1851
```

The new save uses the ordinary campaign runtime. The authoring audit's openingFamilyAssignments records resolved group members, each titled stage, workforce-family members, preferred and independent appointments, unmet preferred slots and unfilled seats. The facilities list separately provides current actual staffing and asset binding after the opening settlement. No new family-specific money account or separate production model is used; existing opening industrial capital transfers, paid employment, supply and demand operate normally.
