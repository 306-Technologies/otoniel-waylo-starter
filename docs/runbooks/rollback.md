# Roll back

Returns every app of a tenant to the previous release's images.

## Can it roll back?
Migrations only go forward. Rolling back is safe when every migration between the two releases works with the old code (the rule in [database.md](database.md)). If one doesn't, fix forward instead, or restore ([restore.md](restore.md)) as a last resort, which loses data written since the restore point.

## Steps
1. Find the previous release's SHA (the tag before the current `deploy` in GHCR, or the last successful deploy run).
2. Point every image's `deploy` tag back at it:
   ```sh
   for image in server worker storefront cms docs; do
     docker buildx imagetools create --tag ghcr.io/<owner>/waylo-commerce-$image:deploy ghcr.io/<owner>/waylo-commerce-$image:<sha>
   done
   ```
3. Redeploy the server in the hosting platform and wait for healthy, then the worker, storefront, CMS and docs.
4. Move the `deploy` branch back too (`git push --force-with-lease origin <sha>:deploy`, release managers only), or the next push redeploys the bad commit.

## After
1. `/health` is 200 and the error rate is back to its usual level.
2. Open an issue with the bad commit, what failed and the rollback time. Link it in the incident notes.
