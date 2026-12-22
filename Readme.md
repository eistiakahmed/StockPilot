# StockPilot Backend

AI-Powered Warehouse & Supply Chain Management System.

## Features
- **User Management**: Role-based access control (Admin, Manager, Procurement, Warehouse, Dispatch).
- **Inventory Tracking**: Real-time stock levels across multiple warehouses.
- **Supply Chain**: Purchase orders, goods receiving, and supplier management.
- **Logistics**: Stock transfers, dispatches, and shipment tracking.
- **AI Integration**: Inventory forecasting and supplier scoring (API Ready).
- **Reports**: Low stock alerts, movement history, and valuation.

## Tech Stack
- **Runtime**: Node.js
- **Framework**: Express.js with TypeScript
- **Database**: PostgreSQL with Prisma ORM
- **Validation**: Zod
- **Security**: JWT, Bcrypt, Helmet, CORS
- **Documentation**: OpenAPI 3.1 (Swagger)

## Getting Started

### Prerequisites
- Node.js (v18+)
- PostgreSQL database

### Installation
1. Clone the repository
2. Install dependencies:
   ```bash
   npm install
   ```
3. Set up environment variables:
   ```bash
   cp .env.example .env
   # Update .env with your DATABASE_URL and JWT_SECRET
   ```
4. Generate Prisma Client:
   ```bash
   npm run db:generate
   ```
5. Run database migrations:
   ```bash
   npm run db:migrate
   ```

### Running the App
- **Development**: `npm run dev`
- **Production Build**: `npm run build`
- **Start Production**: `npm run start`

## API Documentation
The API documentation is available via OpenAPI specification.
- Base URL: `http://localhost:3000/api`
- Health Check: `GET /api/health`

## License
MIT
