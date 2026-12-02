The procurement exporter in `/app/procurement` produces inconsistent plans: a plan exported after another can lose items or inherit that plan's substitutions. Previously returned plans can also change after a later export.

Repair the exporter so every plan is derived from the original selection and only the supplier overrides selected for that plan. Exporting plans individually, in different orders, or repeatedly through the same `PlanBuilder` instance must produce equivalent results. Preserve item identities, requested quantities, exact currency totals, and the source records.

Keep the existing CLI and `PlanBuilder` API described in `/app/procurement/DESIGN.md`. Run `python3 export.py --input fixtures --plans proposal,approval,supplier --output out` to produce the bundled plans. The implementation will also be checked with other valid inputs following the same schema.
