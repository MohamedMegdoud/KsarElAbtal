# Overview

This is a comprehensive web application for managing the "Association of Algerian Muslim Scholars - Ksar El Abtal" Quran schools. The application provides a complete management system for schools, students, teachers, attendance tracking, Quran progress monitoring, payment management, and advanced reporting analytics. It features a modern, responsive UI with full Arabic RTL (Right-to-Left) support and role-based access control for different user types (President, Director, Teacher, Student).

## 🆕 Major New Systems (2024 Update)

### ✅ Quran Progress Tracking System
Complete system for tracking student progress through Quran memorization and study, including all 114 Surahs with verse-level tracking, multiple activity types (studied, memorized, reviewed, completed), and comprehensive progress analytics.

### ✅ Advanced Payment Management System  
Full-featured financial management with multiple payment methods (cash, bank transfer, check), subscription types (monthly, quarterly), automated receipt generation, overdue tracking, and revenue analytics.

### ✅ Comprehensive Reports System
Advanced analytics platform with 4 specialized report types (School Performance, Student Progress, Financial Analysis, Attendance Statistics), role-based data access, advanced filtering, and CSV export functionality with Arabic localization.

# User Preferences

Preferred communication style: Simple, everyday language.

# System Architecture

## Frontend Architecture
- **Framework**: React with TypeScript using Vite as the build tool
- **UI Library**: Tailwind CSS with shadcn/ui components for a modern, accessible interface  
- **State Management**: TanStack Query (React Query) for server state management with React Context for authentication
- **Routing**: Wouter for lightweight client-side routing with 12 pages including new systems
- **Internationalization**: Built-in Arabic RTL support with proper font loading (Noto Sans Arabic, Amiri)
- **Form Handling**: React Hook Form with Zod validation for type-safe form management
- **File Uploads**: Uppy integration for file upload functionality
- **Data Visualization**: Custom progress charts, financial analytics, and attendance statistics
- **Export Functionality**: CSV export with UTF-8 BOM encoding for Arabic content compatibility

## Backend Architecture
- **Runtime**: Node.js with Express.js framework
- **Database**: MongoDB with Mongoose ODM for data modeling and operations
- **Authentication**: JWT-based authentication with bcrypt for password hashing
- **Authorization**: Role-based access control (RBAC) middleware system enforced across all endpoints
- **API Design**: RESTful API structure with proper error handling and request validation
- **File Storage**: Google Cloud Storage integration with custom ACL (Access Control List) policies
- **PDF Generation**: PDFKit for generating receipts and reports
- **Data Aggregation**: Advanced MongoDB aggregation pipelines for complex analytics and reporting
- **Performance Optimization**: Efficient queries with proper indexing for large-scale operations

## Data Storage Solutions
- **Primary Database**: MongoDB for all application data
- **Database Models**: Comprehensive schema including Users, Schools, Students, Teachers, Groups, Attendance, Payments, Progress Logs, and Quran Surahs (114 complete Surahs)
- **File Storage**: Google Cloud Storage for document and media files with custom access control
- **Data Seeding**: Automatic seeding of complete Quran Surahs data (114 Surahs) on application startup
- **Analytics Storage**: Optimized collections for cross-system reporting and statistical analysis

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
- **Progress Monitoring**: Detailed Quran memorization and study progress tracking with verse-level granularity
- **Financial Management**: Advanced payment tracking with receipt generation, subscription management, and overdue handling
- **Attendance System**: Daily attendance recording with status tracking, notes, and statistical analysis
- **Reporting Schema**: Cross-collection aggregation models for comprehensive analytics across all systems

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
- **Database**: Mongoose for MongoDB object modeling and data operations

## Development Tools
- **Build System**: Vite with TypeScript support and React plugin
- **Database Management**: Mongoose ODM for MongoDB schema management and operations
- **Code Quality**: TypeScript for type safety across the entire application
- **Styling**: PostCSS with Tailwind CSS and Autoprefixer for cross-browser compatibility

## Deployment Infrastructure
- **Frontend Deployment**: Configured for Vercel or Netlify deployment
- **Backend Deployment**: Prepared for containerized deployment on platforms like Render or Railway
- **Environment Configuration**: Comprehensive environment variable setup for different deployment stages

# 🆕 Comprehensive Feature Set (2024 Implementation)

## Core Management Systems (Established)
1. **Authentication & User Management**: Multi-role JWT-based authentication system
2. **School Management**: Complete organizational structure management
3. **Student Management**: Comprehensive student lifecycle tracking
4. **Teacher Management**: Staff organization and assignment management
5. **Group Management**: Class organization and student-teacher assignments
6. **Attendance System**: Daily attendance tracking with real-time statistics

## 🌟 Advanced New Systems (Recently Implemented)

### Quran Progress Tracking System
**Comprehensive Quranic Education Management**
- **Complete Quran Integration**: All 114 Surahs with accurate verse counts and Arabic names
- **Multi-Activity Tracking**: studied, memorized, reviewed, completed status for each Surah
- **Verse-Level Granularity**: Track progress down to individual verses with notes
- **Progress Analytics**: Visual charts showing completion rates, memorization statistics
- **Role-Based Access**: Students see own progress; teachers see assigned students; directors see school data
- **Historical Tracking**: Complete audit trail of all learning activities with timestamps

### Advanced Payment Management System
**Complete Financial Operations Platform**
- **Multi-Payment Methods**: Cash, bank transfer, and check processing
- **Subscription Management**: Monthly and quarterly payment plans
- **Automated Receipt Generation**: Unique receipt numbering with PDF download capability
- **Payment Status Tracking**: pending, paid, overdue, cancelled with automated status updates
- **Overdue Management**: Automated tracking of late payments with calculated days past due
- **Revenue Analytics**: Real-time financial reporting with trend analysis
- **Receipt System**: Professional Arabic receipts with organizational branding

### Comprehensive Reports System
**Advanced Analytics and Business Intelligence Platform**
- **School Performance Reports**: Multi-metric analysis including student count, teacher performance, revenue, attendance rates
- **Student Progress Reports**: Individual academic tracking with Quran progress and attendance correlation
- **Financial Reports**: Revenue analysis, payment method distribution, outstanding payments tracking
- **Attendance Reports**: Daily, weekly, monthly attendance trends with student-specific analytics
- **Advanced Filtering**: Date range, school, student, group, and custom parameter filtering
- **CSV Export**: Professional exports with Arabic headers and UTF-8 BOM encoding for Excel compatibility
- **Role-Based Analytics**: Customized data visibility based on user permissions

## Technical Excellence Features

### Arabic Localization & RTL Support
- **Complete Arabic Interface**: All UI elements, forms, and data display in Arabic
- **RTL Layout**: Proper right-to-left text direction and component alignment
- **Arabic Date Formatting**: Proper date localization with Arabic formatting
- **Currency Localization**: Algerian Dinar (دج) formatting throughout financial systems
- **Font Integration**: Proper Arabic fonts (Noto Sans Arabic, Amiri) for readability

### Security & Access Control
- **Role-Based Access Control (RBAC)**: Enforced across all endpoints and UI components
- **Data Isolation**: School-based data segregation for directors and teachers
- **JWT Authentication**: Secure token-based authentication with automatic expiration
- **Input Validation**: Comprehensive Zod schema validation on client and server
- **API Security**: Protected endpoints with proper error handling and JWT authentication

### Performance & Scalability
- **Optimized Database Queries**: MongoDB aggregation pipelines for complex analytics
- **Efficient Caching**: React Query with intelligent cache invalidation strategies
- **Responsive Design**: Mobile-first design with tablet and desktop optimization
- **Loading Optimization**: Skeleton loading states and progressive data loading
- **Bundle Optimization**: Code splitting and tree shaking for optimal load times

# Production Readiness Status

## ✅ Completed Systems
- **User Authentication & Authorization**: Production-ready with full RBAC
- **School & Student Management**: Complete CRUD operations with validation
- **Teacher & Group Management**: Full organizational structure support
- **Attendance System**: Daily tracking with statistical reporting
- **Quran Progress Tracking**: Complete Islamic education progress monitoring
- **Payment Management**: Full financial processing with receipt generation
- **Reports System**: Advanced analytics with export capabilities
- **Navigation & UI**: Complete 12-page application with seamless navigation

## 🚀 Deployment Readiness Indicators
- **Zero Critical Errors**: Application runs without runtime errors
- **Complete Feature Coverage**: All major school management functions implemented
- **Security Compliance**: RBAC enforced throughout application
- **Performance Optimized**: Fast loading times and responsive UI
- **Arabic Localization**: Complete RTL support for Middle Eastern markets
- **Documentation**: Comprehensive technical documentation and user guides

## 📊 Technical Specifications
- **Target Performance**: Optimized for fast loading and responsive interactions
- **API Architecture**: RESTful endpoints with efficient MongoDB queries
- **Mobile Compatibility**: Fully responsive design across all devices
- **Browser Support**: Modern browsers including Chrome, Firefox, Safari, Edge
- **Code Quality**: TypeScript throughout with comprehensive validation