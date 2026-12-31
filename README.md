# CollectValue

> A collectibles inventory and market-valuation platform for fine wine and whisky collections, with automated pricing jobs and confidence scoring.

[![CI](https://github.com/mufaddal-sethwala/collectvalue/actions/workflows/ci.yml/badge.svg)](https://github.com/mufaddal-sethwala/collectvalue/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)

## Features

- **Collection Management** - Import and manage your wine and whisky inventory with CSV/Excel support
- **Automated Valuations** - Market-driven pricing from comparable sales with condition and rarity adjustments
- **Confidence Scoring** - Know how reliable each valuation is based on data quality and market depth
- **Price History** - Track value changes over time with interactive charts
- **Fuzzy Product Matching** - Intelligent matching to market data with admin review queue
- **Watchlists & Alerts** - Monitor items and get notified of significant price changes
- **Real-time Updates** - WebSocket notifications for valuation updates
- **Admin Dashboard** - Review matches, manage users, monitor background jobs

## Architecture

```mermaid
flowchart TB
    subgraph Client
        WEB[Next.js Web App]
    end

    subgraph API Layer
        API[NestJS API]
        WS[WebSocket Gateway]
    end

    subgraph Worker Layer
        CELERY[Celery Workers]
        BEAT[Celery Beat Scheduler]
    end

    subgraph Data Layer
        PG[(PostgreSQL)]
        REDIS[(Redis)]
    end

    subgraph External
        FEEDS[Market Data Feeds]
        LLM[LLM Provider]
    end

    WEB --> API
    WEB -.-> WS
    API --> PG
    API --> REDIS
    API --> WS

    CELERY --> PG
    CELERY --> REDIS
    CELERY --> FEEDS
    CELERY -.-> LLM
    BEAT --> REDIS
    BEAT --> CELERY
```

### Component Overview

| Component | Technology | Description |
|-----------|------------|-------------|
| `api/` | NestJS, TypeScript, TypeORM | REST API with JWT auth, Swagger docs, rate limiting |
| `worker/` | Python, Celery, Redis | Background jobs for data ingestion, matching, valuation |
| `web/` | Next.js 14, TypeScript, Tailwind | Customer portal with admin dashboard |

## Tech Stack

**Backend (API)**
- NestJS 10 with TypeScript
- PostgreSQL 15 with TypeORM
- JWT authentication with role-based access
- Swagger/OpenAPI documentation
- WebSocket notifications (Socket.io)
- Rate limiting with @nestjs/throttler

**Worker Service**
- Python 3.11 with Celery
- Redis for task queue and results
- RapidFuzz for fuzzy string matching
- Pluggable LLM provider interface

**Frontend**
- Next.js 14 with App Router
- TypeScript with strict mode
- Tailwind CSS for styling
- Recharts for data visualization
- Socket.io client for real-time updates

**Infrastructure**
- Docker & Docker Compose
- GitHub Actions CI/CD

## Getting Started

### Prerequisites

- Docker and Docker Compose
- Node.js 20+ (for local development)
- Python 3.11+ (for local development)

### Quick Start with Docker

1. **Clone the repository**
   ```bash
   git clone https://github.com/mufaddal-sethwala/collectvalue.git
   cd collectvalue
   ```

2. **Create environment file**
   ```bash
   cp .env.example .env
   ```

3. **Start all services**
   ```bash
   docker compose up -d
   ```

4. **Run database seed**
   ```bash
   docker compose --profile seed up seed
   ```

5. **Access the application**
   - Web App: http://localhost:3000
   - API Docs: http://localhost:3001/api/docs

### Demo Credentials

| Role | Email | Password |
|------|-------|----------|
| Admin | admin@collectvalue.local | Password123! |
| User | demo@collectvalue.local | Password123! |

### Local Development

**API (NestJS)**
```bash
cd api
npm install
npm run start:dev
```

**Worker (Python)**
```bash
cd worker
python -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
celery -A app.celery_app worker --loglevel=info --beat
```

**Web (Next.js)**
```bash
cd web
npm install
npm run dev
```

## API Documentation

The API is documented with Swagger/OpenAPI. After starting the API, visit:
http://localhost:3001/api/docs

### Key Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/auth/register` | Register new user |
| POST | `/auth/login` | Login and get JWT token |
| GET | `/items` | List collection items |
| POST | `/items` | Create new item |
| POST | `/items/import` | Bulk import items |
| GET | `/items/stats` | Collection statistics |
| GET | `/valuations/item/:id` | Get item valuations |
| GET | `/valuations/item/:id/history` | Price history |
| GET | `/matches/pending` | Pending matches (admin) |
| POST | `/matches/:id/approve` | Approve match (admin) |

## Design Decisions

### Why Celery for Background Jobs?

Celery was chosen for the worker service because:
- **Battle-tested** - Widely used in production for task queues
- **Flexible scheduling** - Celery Beat provides cron-like scheduling
- **Task chaining** - Complex workflows with task dependencies
- **Monitoring** - Integrates with Flower for real-time monitoring
- **Retry handling** - Built-in support for retries and error handling

### How Product Matching Works

The matching service uses a multi-factor approach:

1. **Fuzzy String Matching** - RapidFuzz's token set ratio and partial matching
2. **Metadata Bonuses** - Extra weight for matching vintage, producer, category
3. **Threshold Filtering** - Configurable minimum similarity score (default 75%)
4. **Admin Review** - Matches require approval before affecting valuations

```python
# Similarity calculation
base_score = token_set_ratio * 0.4 + token_sort_ratio * 0.3 + partial_ratio * 0.3
bonus = vintage_match_bonus + producer_match_bonus + category_bonus
final_score = min(100, base_score + bonus)
```

### How Valuation Works

The valuation engine calculates estimates using:

1. **Weighted Comparables** - Prices weighted by match similarity
2. **Condition Adjustments** - Mint (+15%) to Poor (-45%)
3. **Rarity Factor** - Based on comparable count (fewer = rarer = higher)
4. **Vintage Premium** - Older items get value premium
5. **Confidence Score** - Based on comparable count, similarity, and price consistency
6. **LLM Fallback** - Optional AI estimate when comparables are sparse

```
Estimated Value = Base Value × Condition × Rarity × Vintage
Confidence = f(comparable_count, avg_similarity, price_consistency)
```

### Data Architecture

- **PostgreSQL** for persistent data with JSONB for flexible metadata
- **Redis** for Celery task queue, results backend, and caching
- **TypeORM** (API) and SQLAlchemy (Worker) for database access
- Synthetic market data feeds (JSON/CSV) for demonstration

## Project Structure

```
collectvalue/
├── api/                    # NestJS API service
│   ├── src/
│   │   ├── auth/          # Authentication module
│   │   ├── users/         # User management
│   │   ├── items/         # Collection items
│   │   ├── valuations/    # Item valuations
│   │   ├── matches/       # Market matches
│   │   └── notifications/ # WebSocket gateway
│   └── test/              # API tests
├── worker/                 # Python Celery worker
│   ├── app/
│   │   ├── tasks/         # Celery tasks
│   │   ├── services/      # Matching & valuation
│   │   ├── models/        # SQLAlchemy models
│   │   └── data/          # Synthetic market feeds
│   └── tests/             # Worker tests
├── web/                    # Next.js frontend
│   └── src/
│       ├── app/           # App Router pages
│       ├── components/    # React components
│       ├── lib/           # API client
│       └── hooks/         # Custom hooks
├── docker-compose.yml      # Container orchestration
└── .github/workflows/      # CI/CD pipeline
```

## Testing

**API Tests**
```bash
cd api
npm test
```

**Worker Tests**
```bash
cd worker
pytest tests/ -v
```

**CI Pipeline**

The GitHub Actions workflow runs:
- API linting and tests with Postgres/Redis services
- Worker tests with pytest
- Web build verification
- Docker image builds

## Roadmap

- [ ] Real market data integrations (live API feeds)
- [ ] Mobile app (React Native)
- [ ] Advanced analytics and reporting
- [ ] Multi-currency support
- [ ] Insurance value certificates
- [ ] Collection sharing and social features
- [ ] Cellar management (storage locations)
- [ ] Drinking window recommendations for wine

## Contributing

Contributions are welcome! Please feel free to submit a Pull Request.

## License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

---

Built by [Mufaddal Seth](https://github.com/mufaddal-sethwala)
