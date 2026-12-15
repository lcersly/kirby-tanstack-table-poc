# Password-protected Firebase Hosting

The read-only demo at <https://kirby-tanstack-table-poc.web.app> requires HTTP
Basic Auth. The username is `demo`; the shared password is the `DEMO_PASSWORD`
Secret Manager secret. Use HTTPS only. Browsers show their native login prompt
and may remember the credentials until the browser session closes.

`firebase.json` publishes the empty `hosting/` directory. Its catch-all rewrite
routes requests, including SPA routes and assets, to `protectedApp`, a second
generation Node.js 22 function in `us-central1`. The function checks credentials
with SHA-256 and a constant-time digest comparison before serving files or the
SPA fallback. Missing password configuration fails closed with HTTP 503.
Every response uses `Cache-Control: private, no-store`; successful requests
must not populate a public CDN or browser cache. Direct function and Cloud Run
URLs use the same authentication handler.

The function packages the checked browser artifact inside `functions/public/`.
No application files are uploaded to Hosting's static CDN, where a matching
static file would take precedence over a rewrite. Do not change Hosting's
public directory back to the Angular output or place app files in `hosting/`.
Firebase's reserved `/__/` platform endpoints are not application content and
are outside this rewrite.

## Manual setup before merging

These are administrator actions, not actions performed by this change. Do not
merge until setup is complete, because a passing `main` workflow deploys
automatically. Do not run deployment commands without separate approval.

1. In project `kirby-tanstack-table-poc`, enable the Blaze plan and link the
   intended billing account. Enable Cloud Functions, Cloud Run, Cloud Build,
   Artifact Registry and Secret Manager APIs. Enable the APIs as an administrator
   rather than giving CI permission to enable services.
2. Create a billing budget and email alerts for the project, for example at
   EUR 1 per month with actual and forecast alerts. A budget sends alerts; it
   does not cap or stop spending.
3. Generate a long random shared password in a password manager. As an
   administrator, run the following interactive command and paste it at the
   hidden prompt. Do not put the value in command arguments, a committed
   `.env` file, the browser artifact or a PR.

   ```sh
   npx firebase-tools@15.34.1 functions:secrets:set DEMO_PASSWORD --project kirby-tanstack-table-poc
   ```

4. In GitHub repository `lcersly/kirby-tanstack-table-poc`, environment
   `firebase-demo`, add secret `DEMO_PASSWORD` with the exact same value.
   The workflow uses this copy only to verify authenticated requests after
   deployment. Keep the existing `FIREBASE_SERVICE_ACCOUNT` credential and its
   main-branch environment restriction. No password is passed as a build
   parameter or committed to source.
5. Grant the existing
   `github-hosting-deployer@kirby-tanstack-table-poc.iam.gserviceaccount.com`
   the roles below. Keep its credentials limited to the protected GitHub
   environment. No project Owner or Editor role is needed.

| Principal and scope                                                         | Required roles                                                                                                                                                                                                |
| --------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| GitHub deployer, project                                                    | Firebase Hosting Admin `roles/firebasehosting.admin`, Cloud Functions Admin `roles/cloudfunctions.admin`, Cloud Run Admin `roles/run.admin`, Service Usage Consumer `roles/serviceusage.serviceUsageConsumer` |
| GitHub deployer, runtime and build service accounts used by Cloud Functions | Service Account User `roles/iam.serviceAccountUser`. Also grant it on the default App Engine account if present, since Firebase CLI checks that identity.                                                     |
| GitHub deployer, `DEMO_PASSWORD` secret only                                | Secret Manager Admin `roles/secretmanager.admin`, so Firebase CLI can inspect versions and ensure the runtime access binding                                                                                  |
| Function runtime service account, `DEMO_PASSWORD` secret only               | Secret Manager Secret Accessor `roles/secretmanager.secretAccessor`                                                                                                                                           |
| Cloud Functions build service account, project                              | Cloud Build Service Account `roles/cloudbuild.builds.builder` for builds, artifact upload and build logs                                                                                                      |

Use the actual build identity selected by the project's Cloud Build settings,
which can differ by project age. The default second generation runtime identity
is `PROJECT_NUMBER-compute@developer.gserviceaccount.com`. Confirm it in the
function configuration. Cloud Functions Admin includes the `setIamPolicy`
permission that the pinned Firebase CLI checks when creating HTTP functions.
Retain the Google-managed Cloud Functions, Cloud Run,
and Cloud Build service-agent roles. Cloud Run Admin lets Firebase set the
public invoker policy and update revision tags. "Public invoker" permits HTTP
requests to reach the Basic Auth handler; it does not bypass the password.
An organization policy that forbids public invocation needs administrator
resolution before this Hosting rewrite can work.

6. Configure an Artifact Registry cleanup policy for function images in
   `us-central1`, for example with the Firebase CLI command below after the
   function's artifact repository exists. This deletes old build images, not
   deployed revisions. Review its effects before running it.

   ```sh
   npx firebase-tools@15.34.1 functions:artifacts:setpolicy --location us-central1 --days 1 --project kirby-tanstack-table-poc
   ```

7. Review existing Hosting preview channels and legacy public deployments.
   Expire or delete public preview channels separately. Previously downloaded
   content cannot be recalled. Do not roll back to an old static, unprotected
   Hosting release.

## Cost limits

The function uses 128 MiB memory, a fractional first generation-equivalent CPU,
one-request concurrency, zero minimum instances and one maximum instance.
It scales to zero when idle; cold starts and HTTP 429 responses during bursts
are acceptable for this demo. The single US region also keeps the function's
source storage in a region eligible for Cloud Storage's free allowance.

Under ten visits per day is expected to fit the compute and request allowances,
but each asset request invokes the function. Builds, stored container images,
network transfer, logs, abuse and other usage on the billing account can still
incur charges. Maximum instances is not a spending cap.

[Secret Manager's monthly free allowance](https://cloud.google.com/secret-manager/pricing)
currently covers six active versions and 10,000 accesses per billing account.
Enabled **and disabled** versions count. Keep only the versions needed by the
current and retained protected releases, and destroy obsolete versions after
checking rollback requirements. One password does not require paying for a
secret version if the billing account has unused allowance. A plain environment
parameter would expose the password in deployment configuration, so this app
uses Secret Manager instead. There is no guaranteed zero-cost deployment on
Blaze; review current pricing and alerts before proceeding.

## Automatic deployment and checks

Pull requests run lint, Angular unit tests, Node authentication and verifier
tests, and the production build. Main-branch runs upload the checked browser
artifact. The dependent deploy job downloads it, installs the locked function
dependencies and uses `scripts/prepare-functions.mjs` as a predeploy hook to
package it. Source maps and dotfiles are excluded.

The pinned Firebase CLI deploys `functions:protectedApp,hosting`. The Hosting
rewrite uses `pinTag: true` to bind a Hosting release to its matching function
revision. Pull request jobs never receive deployment credentials. The deploy
job uses the `firebase-demo` environment, rejects an obsolete `main` revision,
and serializes publishes without cancelling an in-progress deployment.
The current-head check is a snapshot, not a lock; a new main commit can arrive
while a selected release is publishing.

After deployment, the verifier expects HTTP 401 with a Basic Auth challenge
without credentials and with an incorrect password. Correct credentials must
return an uncached HTTP 200 for the root, payment deep link, build marker and
JavaScript bundles, including lazy chunks. It repeats unauthenticated requests
after authenticated ones to check for cache leaks. The marker and visible
commit/Kirby labels must match the checked artifact. Verification follows no
redirects, so credentials cannot be forwarded to another origin. Failure
inspection also authenticates and refuses to treat a public site as healthy.

For manual checks, these commands expect HTTP 401, then HTTP 200. `curl`
prompts for the password rather than placing it in shell history.

```sh
curl -I https://kirby-tanstack-table-poc.web.app/
curl -I --user demo https://kirby-tanstack-table-poc.web.app/
curl -I https://kirby-tanstack-table-poc.firebaseapp.com/demo-version.json
curl -I --user demo https://kirby-tanstack-table-poc.firebaseapp.com/demo-version.json
curl -I https://us-central1-kirby-tanstack-table-poc.cloudfunctions.net/protectedApp/
curl -I --user demo https://us-central1-kirby-tanstack-table-poc.cloudfunctions.net/protectedApp/
```

Also check a real bundle, stylesheet, icon and font path from the built page,
and the direct Cloud Run URL reported in the function's Console details.
Local `npm run prototype` does not use this function or require a password.

## Rotation and rollback

To rotate the password, set a new `DEMO_PASSWORD` version interactively and
update the GitHub environment secret to match. A separately approved deployment
is required for the function to bind the new version. Old pinned function
revisions may still use the old secret until retired. Close browser sessions
after testing to clear remembered Basic Auth credentials.

In Firebase Console, open **Hosting**, then **Release history**. With separate
approval, restore only a known-good **protected** release. Its pinned function
revision restores the matching browser artifact. Retain the secret version it
needs; destroying that version can break rollback. Confirm unauthenticated
401s, authenticated 200s and the displayed commit afterward. A passing later
main update can replace the rollback. Never restore an old public static
release, since that removes the password protection.

The maintainer is responsible for rotating the long-lived
`FIREBASE_SERVICE_ACCOUNT` key and revoking the old key after checking its
replacement. Never commit or log it. Credential, IAM, API, billing and deployment
changes require separate approval.
