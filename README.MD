<h1 align="center"> Reviro Backend</h1>

## Get Started

### To clone the project

#### SSH

``` bash
    git clone git@gitlab.com:khazaryan/reviro-backend.git  
```

#### HTTPS

``` bash
    git clone https://gitlab.com/khazaryan/reviro-backend.git  
```

## Prerequisites

### The whole Application is dockerized, make sure you have docker installed on your machine

## Project Initialization

##### To run project you only need to run the following command, and you are good to go

``` bash
    make start  
```

<br/>

#### To kill the project run the following command

``` bash
    make down
```

<br/>

#### To run the database services run the following command

``` bash
    make db
```

<br/>

#### To undo sequelize migrations run the following command

``` bash
    make undo-migrations /
```

<br/>

#### To run sequelize migrations run the following command

``` bash
    make run-migrations
```

<br/>

#### To undo sequelize seeders run the following command

``` bash
    make run-seeders
```

<br/>

#### To undo sequelize seeders run the following command

``` bash
    make undo-seeders
```

<br/>

#### To restart the project run the following command

``` bash
    make restart  
```

<br/>

#### To view the logs of the project run the following command

``` bash
    make logs
```

## Application Frontend

```
http://localhost:80
```

<br/>

## Postman Collection

[Public Transportation System.postman_collection.json](postman%2FPublic%20Transportation%20System.postman_collection.json)

## Overview

This project is designed to automate Yerevan’s public transportation system, including transports and metro routes,
using
Node.js, TypeScript, PostgreSQL, RabbitMQ, and WebSockets. The system allows city administrators to manage transports,
routes, and stops, while providing real-time location updates for transports to passengers and administrators.

The application is built using a microservices architecture, enabling scalability and separation of concerns.

## Architectural Diagram

![Alt text](assets/images/architectural_diagram.png)

### Architecture Overview

#### Modular Monolithic Architecture

This application is structured as a modular monolith, where each module represents a distinct domain of functionality (
such as user management, payment processing, etc.), yet all modules operate within a single codebase and deployment.
This approach combines the organization and separation of a microservices architecture with the simplicity of a
monolithic application. The benefits include:

	•   Clear Separation of Concerns: Each module (e.g., Company Management, User Management) encapsulates its own logic, promoting maintainability and clarity in code structure.
	•   Ease of Development and Deployment: Since all modules are part of a single application, they can be deployed together without the complexity of managing multiple services and deployments.
	•   Improved Organization and Scalability within the Monolith: By organizing the application into logical modules, the system remains manageable as it grows, and individual modules can be optimized independently.

#### Inter-Module Communication

Within the monolithic structure, modules communicate directly through function calls rather than over a network. Each
module may expose its own interfaces or APIs to other parts of the application, but they remain part of the same
process. This approach simplifies data sharing and avoids the overhead associated with inter-service network
communication seen in microservices.

#### Scalability Potential

While the application is monolithic, this modular design allows for relatively easy future refactoring. If the
application grows significantly, individual modules could potentially be separated into microservices as needed. For
example, if the User Management module becomes a bottleneck, it could be extracted into its own service with minimal
reworking.

#### Centralized Data Handling

Since the modules are within a single application, they can share the same database connections and other resources,
simplifying data management and reducing latency. Common services like authentication, validation, and data access are
shared across modules, ensuring consistency without duplicating functionality.

#### Modularity for Maintainability

Each module has its own dedicated directories for controllers, routes, services, validators, and input/output
interfaces, aligning with domain-driven design principles. This structure:

	•   Promotes a consistent design pattern across the application, making it easy for developers to understand and contribute to different areas.
	•   Encourages code reuse and simplifies testing, as each module can be tested independently and follows a clear and repeatable structure.

### Summary

This modular monolithic approach combines the simplicity of a monolith with some of the organization benefits of
microservices. By keeping distinct modules within the same codebase, the architecture provides a foundation for
maintainability, scalability within the monolith, and potential future adaptability into a microservices-based
architecture if the need arises.

## Module Details

### 1. User Management Service

This service is responsible for managing users, including Admins, Sales Agents, Fulfillment Agents, Marketing material
Agents. It provides CRUD operations for user management.

    •   Key Endpoints:
    •   GET /api/v1/user/: Get all users.
    •   POST /api/v1/user/create: Create a new user.
    •   GET /api/v1/user/:id: Get an existing user.
    •   PUT /api/v1/user/:id: Modify an existing user.
    •   DELETE /api/v1/user/:id: Remove a user.

#### Flow: Administrators can manage users through this service, which stores user data in PostgreSQL.

### 2. Customer Management Service

This service is responsible for managing customers, including individual customers and corporate customers. It provides

CRUD operations for customer management.

    •   Key Endpoints:
    •   GET /api/v1/customer/: Get all customers.
    •   POST /api/v1/customer/onboard: Onboard a new customer.
    •   POST /api/v1/customer/create: Create a new customer.
    •   GET /api/v1/customer/:id: Get an existing customer.
    •   PUT /api/v1/customer/:id: Modify an existing customer.
    •   DELETE /api/v1/customer/:id: Remove a customer.

#### Flow: Sales agents can onboard new customers and manage existing customers through this service, which stores customer data in PostgreSQL.

### 3. Company Management Service

This service is responsible for managing companies, including company details, contacts, and billing information. It
provides CRUD operations for company management.

    •   Key Endpoints:
    •   GET /api/v1/company/: Get all companies.
    •   POST /api/v1/company/create: Create a new company.
    •   GET /api/v1/company/:id: Get an existing company.
    •   PUT /api/v1/company/:id: Modify an existing company.
    •   DELETE /api/v1/company/:id: Remove a company.

#### • Flow: Fulfillment agents can manage companies through this service, which stores company data in PostgreSQL.

### 4. Location Management Service

This service is responsible for managing locations, including addresses, geolocation data, and contact details. It
provides CRUD operations for location management.

    •   Key Endpoints:
    •   GET /api/v1/location/: Get all locations.
    •   POST /api/v1/location/create: Create a new location.
    •   GET /api/v1/location/:id: Get an existing location.
    •   PUT /api/v1/location/:id: Modify an existing location.
    •   DELETE /api/v1/location/:id: Remove a location.

#### Flow: Marketing material agents can manage locations through this service, which stores location data in PostgreSQL.

### 5. Review Management Service

This service is responsible for managing reviews, including customer feedback, ratings, and comments. It provides CRUD
operations for review management.

    •   Key Endpoints:
    •   GET /api/v1/review/: Get all reviews.
    •   POST /api/v1/review/create: Create a new review.
    •   GET /api/v1/review/:id: Get an existing review.
    •   PUT /api/v1/review/:id: Modify an existing review.
    •   DELETE /api/v1/review/:id: Remove a review.

#### Flow: Customers can provide feedback and ratings through this service and through good reviews. The reviews provided through this service are stored in PostgreSQL immediately. The reviews provided through good reviews are being fetched by google places API.

### 6. NGO Management Service

This service is responsible for managing NGOs, including NGO details, contacts, and donation information. It provides
CRUD operations for NGO management.

    •   Key Endpoints:
    •   GET /api/v1/ngo/: Get all NGOs.
    •   POST /api/v1/ngo/create: Create a new NGO.
    •   GET /api/v1/ngo/:id: Get an existing NGO.
    •   PUT /api/v1/ngo/:id: Modify an existing NGO.
    •   DELETE /api/v1/ngo/:id: Remove an NGO.

### 7. Payment Management Service

This service is responsible for managing payment-related functionalities including subscription, billing, and
integrations with external payment systems like Stripe.

	•   Key Endpoints:
	    •   Subscription:
	            •   POST /api/v1/subscribtion: Create a new subscription.
	            •   GET /api/v1/subscribtion/:id: Retrieve subscription details.
	            •   PUT /api/v1/subscribtion/:id: Update subscription details.
	            •   DLETE /api/v1/subscribtion/:id: Delete a subscription.
	    •	Billing:
	            • POST /api/v1/billing: Create a new billing record.
	            • GET /api/v1/billing/:id: Retrieve billing details.
	            • PUT /api/v1/billing/:id: Update billing details.
                • DELETE /api/v1/billing/:id: Delete a billing record.
	    •	Stripe Integration:
	            •   POST /api/v1/stripe/onboard: Onboard a new customer in stripe.
	            •   POST /api/v1/stripe/:id: Retrieve customer details from stripe.
	            •   POST /api/v1/stripe/subscribe: Initiate a new subscription in stripe.
	            •   POST /api/v1/stripe/unsubscribe: Cancel an existing subscription in stripe.
	            •   PUT /api/v1/stripe/subscription/:id: Update subscription details.
	            •   POST /api/v1/stripe/charge: Process a Stripe payment.
	            •   POST /api/v1/stripe/payment-method: Add a new payment method in stripe.
	            •   POST /api/v1/stripe/webhook: Handles stripe webhook for payment events.

#### Flow: This service handles payment-related operations, including subscription management, billing, and integration with Stripe for payment processing.

## 8. Authentication management service

This service is responsible for managing authentication, authorization, user/customer roles, and permissions, etc.

    •   Key Endpoints:
    •   POST /api/v1/auth/login: Login a user.
    •   POST /api/v1/auth/logout: Logout a user.
    •   POST /api/v1/auth/register: Register a new user.
    •   POST /api/v1/auth/oauth: Login with google.
    •   POST /api/v1/auth/refresh-token: Refresh the JWT token.
    •   POST /api/v1/auth/forgot-password: Send a password reset email.
    •   POST /api/v1/auth/reset-password: Reset the user password.

#### Flow: This service handles user authentication, authorization, and role-based access control, ensuring secure access to the system.

## Technology Stack

	•   Node.js: Core platform for microservices.
	•   Express.js: Web framework for building RESTful APIs.
	•   TypeScript: Provides type safety and scalability.
	•   PostgreSQL: Relational database for storing structured data.

### Benefits of the Chosen Technology Stack

The following technologies were chosen to ensure scalability, real-time performance, and maintainability.

Node.js

	• High Performance: Built on Chrome’s V8 engine, Node.js handles asynchronous, non-blocking I/O, making it highly efficient for real-time applications.
	• Scalability: Node.js can handle a large number of simultaneous connections with low overhead, perfect for handling real-time updates for transports and metros.
	• Rich Ecosystem: The large ecosystem of libraries (npm) enables rapid development of microservices and integration with other systems like RabbitMQ and PostgreSQL.

TypeScript

	•   Type Safety: TypeScript adds static typing to JavaScript, reducing runtime errors and improving code quality.
	•   Maintainability: With strong typing, refactoring and extending code becomes easier, making the system more maintainable and less prone to bugs.
	•   Better Tooling: TypeScript offers great editor support with features like autocompletion, code navigation, and error checking.

Express.js

	•   Minimal and Flexible: Express is lightweight yet flexible enough to build robust RESTful APIs. It provides enough structure without imposing too many restrictions, which suits microservices architectures.
	•   Middleware Support: With its extensive middleware support, you can easily add functionality such as logging, authentication, and input validation.

PostgreSQL

	•   Relational Data Handling: PostgreSQL is a powerful relational database that handles complex queries and supports ACID transactions, making it ideal for structured data like transports, routes, and stops.
	•   JSONB Support: It allows flexible data storage with JSONB, which is useful for storing real-time location data.
	•   Scalability: PostgreSQL scales vertically for large datasets, with support for indexing, partitioning, and replication.

These technologies collectively ensure that the system is efficient, scalable, and easy to maintain, meeting the demands
of real-time transportation automation.
