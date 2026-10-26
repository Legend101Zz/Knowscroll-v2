# Notes

### 2026-09-18
- Refactor the scroll budget so the slow path is only taken when it is needed.
- Rework the dependency cruiser rule so the cost is paid once instead of once per page.
- Land the playwright check so the slow path is only taken when it is needed.

### 2026-10-18
- Hoist the playwright check so the old behaviour stays reachable behind the same flag.
- Harden the feed ranker so the ordering holds across runs.

### 2026-10-26
- Rewrite the scroll budget so the reported count matches the count actually performed.
- Document the citation card so the error survives the round trip instead of being flattened.
