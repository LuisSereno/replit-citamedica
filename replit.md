# MediCitas - Medical Appointment Management System

## Overview

MediCitas is a comprehensive medical appointment management system that enables healthcare facilities to efficiently manage patient appointments, doctor schedules, and real-time queue management. The system supports three distinct user roles: patients, doctors, and administrators, each with tailored dashboards and functionality.

The application provides real-time appointment tracking, queue position monitoring, and automated notifications to enhance the patient experience and optimize clinic workflows. Built as a full-stack web application with modern React frontend and Express.js backend, it integrates seamlessly with PostgreSQL for reliable data persistence.

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture
- **Framework**: React 18 with TypeScript for type safety and modern development practices
- **Routing**: Wouter for lightweight client-side routing with role-based navigation
- **State Management**: TanStack Query (React Query) for server state management and caching
- **UI Framework**: Radix UI components with shadcn/ui design system for consistent, accessible interface
- **Styling**: Tailwind CSS with CSS variables for theming and responsive design
- **Form Handling**: React Hook Form with Zod validation for robust form management

### Backend Architecture
- **Framework**: Express.js with TypeScript running on Node.js
- **Database Layer**: Drizzle ORM with PostgreSQL for type-safe database operations
- **Session Management**: Express sessions with PostgreSQL session store for persistent authentication
- **API Design**: RESTful endpoints with role-based access control and error handling middleware
- **Development Tools**: Vite for fast development builds and hot module replacement

### Authentication & Authorization
- **Provider**: Replit's OpenID Connect (OIDC) authentication system
- **Session Storage**: PostgreSQL-backed sessions using connect-pg-simple
- **Role Management**: Three-tier system (patient, doctor, admin) with route-level protection
- **Profile Setup**: CIP (medical ID) registration system for healthcare provider verification

### Data Architecture
- **Primary Database**: PostgreSQL with connection pooling via Neon serverless
- **ORM**: Drizzle with TypeScript schema definitions for compile-time safety
- **Migration System**: Drizzle Kit for database schema versioning and deployment
- **Data Validation**: Zod schemas shared between frontend and backend for consistent validation

### Key Features Architecture
- **Real-time Updates**: Polling-based updates for appointment status and queue positions
- **Queue Management**: Dynamic position calculation and estimated wait times
- **Multi-role Dashboards**: Role-specific interfaces with appropriate functionality access
- **Responsive Design**: Mobile-first approach with adaptive layouts for all screen sizes

## External Dependencies

### Database Services
- **Neon PostgreSQL**: Serverless PostgreSQL database with connection pooling
- **Drizzle ORM**: TypeScript-first database toolkit for schema management and queries

### Authentication Services
- **Replit Auth**: OpenID Connect authentication provider integrated with Replit platform
- **Passport.js**: Authentication middleware for Node.js with OpenID strategy

### UI & Design System
- **Radix UI**: Headless component primitives for accessibility and customization
- **shadcn/ui**: Pre-built component library built on Radix UI with consistent styling
- **Tailwind CSS**: Utility-first CSS framework with custom design tokens

### Development & Build Tools
- **Vite**: Fast build tool and development server with React plugin
- **TypeScript**: Type checking and compilation for both frontend and backend
- **ESBuild**: JavaScript bundler for production builds
- **PostCSS**: CSS processing with Tailwind CSS integration

### Runtime Dependencies
- **TanStack Query**: Server state management and caching for React applications
- **Wouter**: Lightweight routing library for single-page applications
- **Date-fns**: Date manipulation and formatting utilities
- **Zod**: Runtime type validation and schema definition library