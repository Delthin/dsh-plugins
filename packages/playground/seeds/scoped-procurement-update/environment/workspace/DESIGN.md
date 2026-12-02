# Procurement exporter contract

`python3 export.py --input <directory> --plans <comma-separated names> --output <directory>` writes one `<plan>.json` per requested plan. Repeated names are allowed and overwrite that plan file with the same result.

The Python interface is `from procurement.plans import PlanBuilder`; construct with an input directory and call `build(name)` to obtain a JSON-serializable dictionary. One instance must support any sequence of plan calls. A returned result belongs to its caller and must remain unchanged by later calls.

Input directory:
- `original.json` has `currency` and ordered `items`. Each item has `item_id`, `product`, `sku`, positive integer `quantity`, and a decimal `unit_price`. IDs are unique.
- `offers.json` contains supplier `items` keyed by the same item IDs. Its product, sku and unit_price describe the offer; requested quantity always comes from the original selection.
- `plans.json` maps plan names to `include` ("*" or a list of original IDs) and `supplier` (IDs within the selected items whose supplier offers are used). All referenced IDs and offers exist.

For each plan, select items from the original selection. Supplier-selected items use the offered product, sku and price; other items retain the original product, sku and price. The input is a snapshot, not a mutable draft shared across plans.

Output dictionary keys: `plan`, `currency`, `lines`, `totals`. Each line contains the original item_id and quantity, the selected product/sku/unit_price, `channel` (supplier or retail), and `amount` (unit_price times quantity). `totals` has supplier, retail and grand, including zero for an unused channel. Amounts must be exact to the cent; JSON numbers or decimal strings are accepted. Item and object-key order do not affect semantics.

The input files must remain unchanged. The CLI and Python API must agree. All source code may be changed; the implementation must handle any valid data following this contract, rather than only the bundled prices or IDs.
