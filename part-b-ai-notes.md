# Part B – AI notes

- CI backend: the e2e job builds and runs `UdL-EPS-SoftArch/vibecheck-api` (JDK 21, Maven) on port 8080 instead of the `spring-template` Docker image. The Records demo was removed (PR #6), so the e2e suite no longer depends on a `/records` endpoint.
- Registration (B2): `fullName` is required (max 40), password min 8. The form shows API errors next to the field: 409 (username or email taken) under Username, 400 validation errors on the matching field. Success redirects to `/login`. The API returns 409 without saying which value is taken, so the message names both.
- Login and logout (B3): 401 shows "Wrong username or password.", 403 shows "This account is suspended." The `MYAPP_AUTH` cookie is `Secure`; e2e checks it is set as Secure on `http://localhost`. Logout clears it (same `path: "/"`). The 403 path is not covered by e2e: no admin account exists in the local API to suspend a user.
