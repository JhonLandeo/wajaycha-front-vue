# Development image for the Wajaycha SPA.
#
# Vite dev server only. It does not build the production bundle and it does not
# serve one — deployment is a separate concern with a separate target.

FROM node:22-bookworm-slim AS dev

ARG UID=1000
ARG GID=1000

RUN apt-get update && apt-get install -y --no-install-recommends \
      ca-certificates \
    && rm -rf /var/lib/apt/lists/*

COPY docker/entrypoint.sh /usr/local/bin/entrypoint
RUN chmod +x /usr/local/bin/entrypoint

# The node image already ships a uid/gid 1000 "node" user. Reuse it when the
# host matches, and remap only when it does not, so the bind-mounted tree stays
# writable by the host account either way.
RUN if [ "${UID}:${GID}" != "1000:1000" ]; then \
      groupmod --gid "${GID}" node && \
      usermod --uid "${UID}" --gid "${GID}" node && \
      chown -R "${UID}:${GID}" /home/node; \
    fi

# node_modules receives a named volume at run time. Docker seeds an empty volume
# from the image directory, ownership included — so the directory must exist
# here, owned by node. Without it the volume is created owned by root and
# `npm ci` fails with EACCES on the first package it tries to write.
RUN mkdir -p /app/node_modules \
    && chown -R "${UID}:${GID}" /app

WORKDIR /app
USER node

ENV npm_config_fund=false \
    npm_config_audit=false

EXPOSE 5173

ENTRYPOINT ["entrypoint"]
# The `dev` script in package.json is already `vite --host`, which binds
# 0.0.0.0. Only the port is added here — passing --host again would produce
# `vite --host --host 0.0.0.0`, which works but reads like a mistake.
CMD ["npm", "run", "dev", "--", "--port", "5173"]
