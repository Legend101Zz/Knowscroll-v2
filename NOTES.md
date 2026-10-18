# Notes

### 2026-09-18
- Refactor the scroll budget so the slow path is only taken when it is needed.
- Rework the dependency cruiser rule so the cost is paid once instead of once per page.
- Land the playwright check so the slow path is only taken when it is needed.

### 2026-10-18
- Hoist the playwright check so the old behaviour stays reachable behind the same flag.
- Harden the feed ranker so the ordering holds across runs.
