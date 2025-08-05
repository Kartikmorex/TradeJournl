# Overview

TradeJournal Pro is a comprehensive web application for retail traders to manually log, track, and analyze their trading activities. The application provides a complete trade management system with features for recording trades with full control over leverage settings, calculating key trading metrics automatically, logging psychological notes and trade analysis, and visualizing performance analytics including equity curves and risk-return distributions.

# User Preferences

Preferred communication style: Simple, everyday language.

# System Architecture

## Frontend Architecture

The client-side is built as a React single-page application using modern web technologies:

**Core Framework**: React 18 with TypeScript for type safety and developer experience. The application uses functional components with hooks for state management.

**Routing**: Wouter for lightweight client-side routing, providing navigation between dashboard, trade entry, history, and analytics pages.

**UI Framework**: Shadcn/ui component library built on Radix UI primitives, providing accessible and customizable components. TailwindCSS handles styling with a custom design system including trading-specific color variables for profit/loss visualization.

**State Management**: TanStack Query (React Query) for server state management, caching, and synchronization. Local component state handled through React hooks.

**Form Management**: React Hook Form with Zod validation for type-safe form handling and validation.

**Build System**: Vite for fast development and optimized production builds with hot module replacement.

## Backend Architecture

**Server Framework**: Express.js with TypeScript running on Node.js, providing RESTful API endpoints for trade operations.

**Data Layer**: Modular storage interface pattern allowing for different storage implementations. Currently uses in-memory storage for demo purposes with the ability to swap to database-backed storage.

**API Design**: RESTful endpoints following standard HTTP methods (GET, POST, PATCH, DELETE) for trade operations. JSON-based request/response format with comprehensive error handling.

**Middleware**: Custom logging middleware for API request monitoring and debugging. Error handling middleware for centralized error processing.

## Data Storage Solutions

**Database**: PostgreSQL with Neon serverless integration configured through Drizzle ORM. The database schema supports comprehensive trade tracking including leverage, position sizing, risk management, and psychological analysis.

**ORM**: Drizzle ORM provides type-safe database operations with schema-first approach. Migration support through drizzle-kit for database versioning.

**Schema Design**: Normalized schema with separate tables for users and trades. Trades table includes all trading parameters (symbol, direction, prices, leverage, position size), risk management data (stop loss, take profit, risk percentage), and analysis fields (strategy, confidence, emotions, notes).

## Authentication and Authorization

Currently implements a demo user system for development purposes. The architecture supports future authentication implementation through the user schema and middleware structure.

## External Dependencies

**UI Components**: Extensive use of Radix UI primitives for accessibility and Shadcn/ui for consistent design system.

**Database**: Neon serverless PostgreSQL for scalable cloud database hosting.

**Validation**: Zod for runtime type validation and schema generation.

**Development Tools**: TailwindCSS for utility-first styling, PostCSS for CSS processing, and ESBuild for production bundling.

**Analytics**: Custom analytics engine for calculating trading metrics including win rates, profit factors, risk-return ratios, and performance breakdowns by strategy, direction, and session.

**Charts and Visualization**: Recharts library for data visualization (configured but implementation pending).

The architecture emphasizes type safety throughout the stack, modularity for future enhancements, and a clean separation between presentation and business logic layers.