FROM node:26.14.0-bookworm-slim@sha256:c54438ba7af5c051f986abcbd084d07111a0c442343f3c27941806a4dddcb57c AS build
WORKDIR /app
COPY final-frontend/package.json final-frontend/package-lock.json ./
RUN npm ci --no-audit --no-fund
COPY final-frontend/index.html final-frontend/vite.config.js ./
COPY final-frontend/public/favicon.ico public/favicon.ico
COPY final-frontend/src/ src/
# The optional private demo uses a list of public image basenames, never credentials.
# BuildKit excludes the secret content from its cache key, so check its digest.
ARG VITE_DEMO_ORIGIN=""
ARG CAMPAIGN_SHA256=""
RUN --mount=type=secret,id=campaign \
    set -eu; \
    if [ -n "$VITE_DEMO_ORIGIN" ]; then \
      printf '%s  /run/secrets/campaign\n' "$CAMPAIGN_SHA256" | sha256sum -c -; \
      export VITE_DEMO_EDITORIAL="$(cat /run/secrets/campaign)"; \
    fi; \
    npm run build

FROM nginx:1.30.9-alpine@sha256:83cc137be6094da4a311e2882a048eb15d463ff06250f4c05dd611d27468bdce
RUN sed -i -e '/^user /d' -e 's@/run/nginx.pid@/tmp/nginx.pid@' \
    -e 's/worker_processes  auto/worker_processes  2/' /etc/nginx/nginx.conf \
    && rm /etc/nginx/conf.d/default.conf \
    && chown nginx:nginx /etc/nginx/conf.d /var/cache/nginx
COPY deploy/demo/default.conf.template /etc/nginx/templates/default.conf.template
COPY --from=build /app/dist/ /srv/shop/
USER nginx
EXPOSE 8080
