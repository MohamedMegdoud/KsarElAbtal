# Overview

This is a comprehensive web application for managing the "Association of Algerian Muslim Scholars - Ksar El Abtal" Quran schools. The application provides a complete management system for schools, students, teachers, attendance tracking, Quran progress monitoring, and payment management. It features a modern, responsive UI with full Arabic RTL (Right-to-Left) support and role-based access control for different user types (President, Director, Teacher, Student).

# User Preferences

Preferred communication style: Simple, everyday language.

# System Architecture

## Frontend Architecture
- **Framework**: React with TypeScript using Vite as the build tool
- **UI Library**: Tailwind CSS with shadcn/ui components for a modern, accessible interface
- **State Management**: TanStack Query (React Query) for server state management with React Context for authentication
- **Routing**: Wouter for lightweight client-side routing
- **Internationalization**: Built-in Arabic RTL support with proper font loading (Noto Sans Arabic, Amiri)
- **Form Handling**: React Hook Form with Zod validation for type-safe form management
- **File Uploads**: Uppy integration for file upload functionality

## Backend Architecture
- **Runtime**: Node.js with Express.js framework
- **Database**: MongoDB with Mongoose ODM for data modeling and operations
- **Authentication**: JWT-based authentication with bcrypt for password hashing
- **Authorization**: Role-based access control (RBAC) middleware system
- **API Design**: RESTful API structure with proper error handling and request validation
- **File Storage**: Google Cloud Storage integration with custom ACL (Access Control List) policies
- **PDF Generation**: PDFKit for generating receipts and reports

## Data Storage Solutions
- **Primary Database**: MongoDB for all application data
- **Database Models**: Comprehensive schema including Users, Schools, Students, Teachers, Groups, Attendance, Payments, Progress Logs, and Quran Surahs
- **File Storage**: Google Cloud Storage for document and media files with custom access control
- **Data Seeding**: Automatic seeding of Quran Surahs data on application startup

## Authentication and Authorization
- **Authentication Method**: JWT tokens with secure token generation and validation
- **Role System**: Four-tier role system (President, Director, Teacher, Student) with hierarchical permissions
- **Access Control**: Resource-level permissions ensuring users can only access data within their scope
- **School-based Isolation**: Directors and Teachers are restricted to their assigned schools
- **Session Management**: Token-based sessions with automatic expiration handling

## Database Schema Design
- **User Management**: Users linked to roles with optional school associations
- **School Structure**: Schools with directors, teachers, and student groups
- **Student Tracking**: Comprehensive student profiles with academic and personal information
- **Progress Monitoring**: Detailed Quran memorization and study progress tracking
- **Financial Management**: Payment tracking with receipt generation and subscription management
- **Attendance System**: Daily attendance recording with status tracking and notes

# External Dependencies

## Cloud Services
- **Google Cloud Storage**: Object storage service for file uploads and document management
- **MongoDB Atlas**: Cloud-hosted MongoDB database (configurable via DATABASE_URL)
- **Replit Integration**: Development environment integration with Replit-specific plugins and services

## Third-party Libraries
- **UI Components**: Radix UI primitives for accessible, unstyled components
- **File Upload**: Uppy ecosystem (@uppy/core, @uppy/dashboard, @uppy/aws-s3) for advanced file handling
- **PDF Generation**: PDFKit for creating payment receipts and reports
- **Form Validation**: Zod schema validation library for type-safe data validation
- **Authentication**: jsonwebtoken for JWT handling and bcrypt for password security
- **Database**: Mongoose for MongoDB object modeling and Drizzle Kit for database migrations

## Development Tools
- **Build System**: Vite with TypeScript support and React plugin
- **Database Management**: Drizzle Kit for schema management and migrations
- **Code Quality**: TypeScript for type safety across the entire application
- **Styling**: PostCSS with Tailwind CSS and Autoprefixer for cross-browser compatibility

## Deployment Infrastructure
- **Frontend Deployment**: Configured for Vercel or Netlify deployment
- **Backend Deployment**: Prepared for containerized deployment on platforms like Render or Railway
- **Environment Configuration**: Comprehensive environment variable setup for different deployment stages