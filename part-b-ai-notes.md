# Part B – AI notes

- CI backend: the e2e job now builds and runs `UdL-EPS-SoftArch/vibecheck-api` (JDK 21, Maven) on port 8080 instead of the `spring-template` Docker image. Local e2e against it still fails on the records feature because the API exposes no `records` resource (no Record entity), so the web app's `/records` calls return 404.
- Records demo removed (PR #6): deleted the records pages, RecordService, the Record type, the navbar link and the record e2e features/steps; the profile page no longer shows the record form or list.
