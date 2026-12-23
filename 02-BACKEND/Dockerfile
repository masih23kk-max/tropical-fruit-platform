FROM node:24-bookworm-slim

ENV NODE_ENV=production
WORKDIR /app

COPY 02-BACKEND/package.json ./package.json
RUN npm install --omit=dev --no-audit --no-fund

COPY 02-BACKEND/ ./

USER node
EXPOSE 4000
HEALTHCHECK --interval=30s --timeout=5s --start-period=20s --retries=3 CMD node -e "fetch('http://127.0.0.1:4000/health/ready').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"
CMD ["node", "server.js"]
