# Separate NestJS API and Vite React PWA in one repo

The backend is a NestJS API with PostgreSQL and Drizzle; the frontend is a React app built with Vite. Next.js alone was quicker to start, but business rules need a proper backend with an API that offline syncing can use later, and an app behind a login does not need server-rendered pages.
