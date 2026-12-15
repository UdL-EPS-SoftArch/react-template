# Part B – AI notes

- CI backend: the e2e job now builds and runs `UdL-EPS-SoftArch/vibecheck-api` (JDK 21, Maven) on port 8080 instead of the `spring-template` Docker image. Local e2e against it still fails on the records feature because the API exposes no `records` resource (no Record entity), so the web app's `/records` calls return 404.
