---
"@waylo-commerce/preset": minor
---

Register the Redis event bus, workflow engine, locking and caching modules when `REDIS_URL` is set, with tenant-prefixed queue names, lock namespace and cache prefix, and set worker mode from `MEDUSA_WORKER_MODE` (admin off on workers). `withWayloCommerce` takes an options object as its second argument.
