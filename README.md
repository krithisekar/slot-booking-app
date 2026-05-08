# Slot Booking App Architecture

This document provides an overview of the architecture, tech stack, and deployment strategy for the Slot Booking application.

## 1. Frontend Framework
The frontend is a Single Page Application (SPA) built using **React (v19)** and **Vite**. Vite is used as the build tool to provide a fast development experience and optimized production builds.

## 2. Backend Environment & Language
The backend is built using **Cloudflare Pages Functions** which are serverless functions running on Cloudflare's edge network. The backend code is written in **JavaScript**. The functions are located in the `functions/api` directory and act as the API endpoints.

## 3. Client-Server Communication
The frontend and backend communicate via a **REST API** using standard HTTP requests (e.g., `fetch`). 
- The frontend sends requests to `/api/slots` (GET) to retrieve availability and `/api/book` (POST) to create a new booking.
- Data is exchanged in **JSON** format.

## 4. Authentication
Currently, there is **no authentication or authorization** implemented in this application. The API endpoints are public and can be accessed by anyone.

## 5. Database & Hosting
The application uses **Cloudflare D1**, which is a serverless SQLite database native to Cloudflare's edge network. The database is hosted entirely by Cloudflare and doesn't require provisioning a separate database server. 
- The schema for the database can be found in `schema.sql`.
- The database is named `studio_bookings`.

## 6. Backend-Database Connection
The backend does not connect to the database using traditional connection strings or TCP/IP ports. Instead, it connects via **Cloudflare Bindings**. 
In `wrangler.toml`, a binding named `DB` is defined, which points to the specific D1 database ID. Inside the serverless functions, the database is directly accessed through the environment variable object (e.g., `env.DB.prepare(...)`).

## 7. Deployment Plan
The application is designed to be deployed as a full-stack app on **Cloudflare Pages**. 
- Cloudflare Pages will build and serve the static assets (the React frontend).
- It will automatically deploy the scripts in the `functions/` directory as serverless API routes.
- The `wrangler.toml` file contains the configuration necessary to tie the deployment together with the D1 database binding, ensuring a seamless single-platform deployment.

## 8. Deployment Steps

You can deploy this application to Cloudflare Pages using the Wrangler CLI.

### Prerequisites
1. Ensure you have a Cloudflare account.
2. Install dependencies: `npm install`
3. Authenticate with Cloudflare: `npx wrangler login`

### Step-by-Step Deployment

1. **Build the Frontend**
   Compile the React frontend into the `dist` directory:
   ```bash
   npm run build
   ```

2. **Initialize the Database (If not already done)**
   Apply the database schema to your production D1 instance:
   ```bash
   npx wrangler d1 execute studio_bookings --file=schema.sql --remote
   ```
   *(Note: Ensure your `wrangler.toml` has the correct `database_id` for your production D1 instance).*

3. **Deploy to Cloudflare Pages**
   Deploy the built frontend and the serverless functions to Cloudflare Pages:
   ```bash
   npx wrangler pages deploy dist
   ```
   During the first deployment, you will be prompted to create a new project. You can name it `slot-booking-app` or any preferred name.

4. **Bind the Database to Pages (One-time setup)**
   In the Cloudflare Dashboard, go to your newly created Pages project > **Settings** > **Functions** > **D1 database bindings**.
   Add a binding with the variable name `DB` and select your `studio_bookings` database. This tells Cloudflare Pages which D1 database to provide to your `env.DB` variable.

Once deployed, your full-stack app, complete with its frontend, serverless API, and database, will be live on Cloudflare's global edge network!