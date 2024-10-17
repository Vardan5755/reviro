<h1 align="center"> Yerevan Public Transportation System</h1>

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

## Application Frontend

```
http://localhost:80
```

<br/>

#### To kill the project run the following command

``` bash
make down
```

<br/>

#### To undo sequelize migrations run the following command

``` bash
make undo-migrations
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

## Postman Collection

[Public Transportation System.postman_collection.json](postman%2FPublic%20Transportation%20System.postman_collection.json)

## Overview

This project is designed to automate Yerevan’s public transportation system, including transports and metro routes,
using
Node.js, TypeScript, PostgreSQL, RabbitMQ, and WebSockets. The system allows city administrators to manage transports,
routes, and stops, while providing real-time location updates for transports to passengers and administrators.

The application is built using a microservices architecture, enabling scalability and separation of concerns.

## Architectural Diagram

![Alt text](images/architectural_diagram.png)

### Main Features:

	•   Transport Registration and Management: API to add, update, and delete transports from the system.
	•   Route Management: API to define, modify, and remove routes and stops. Associate transports with specific routes.
	•   Real-Time Location Updates: Real-time updates of transport locations using RabbitMQ and WebSocket.
	•   Microservices Architecture: Individual services for managing transports, routes, and sending notifications to WebSocket clients.

### Architecture Overview

The system is designed with modularity in mind, using a microservices architecture to separate different concerns. Each
service is responsible for a specific domain (transport management, route management, real-time notifications) and
communicates with others using RabbitMQ for message passing.

### Core Components:

	1.  Transport Management Service: Handles transport registration, updates, and location tracking.
	2.  Route Management Service: Manages routes, stops, and associations with transports.
	3.  Notification Service: Listens to RabbitMQ for real-time transport location updates and broadcasts to WebSocket clients.
    4.  GPS Simulator Service: Simulates real-time location updates for transports along predefined routes.

## Microservices Breakdown

### 1. Transport Management Service

This service is responsible for managing transports, including adding new transports, updating their status, and
tracking real-time location.

	•   Key Endpoints:
	•   GET /api/v1/transports: Get all existing transports.
	•   POST /api/v1/transports/create: Register a new transport.
	•   PUT /api/v1/transports/:id: Update an existing transport.
	•   GET /api/v1/transports/:id: Get an existing transport.
	•   PUT /api/v1/transports/:id/location: Update transport location (used by the transport tracking system).
	•   DELETE /api/v1/transports/:id: Remove a transport.

#### Flow: Transport locations are updated via API calls. These updates are then published to RabbitMQ and consumed by the Notification Service.

### 2. Route Management Service

This service manages routes and stops. City administrators can define routes and associate transports and stops with
them.

	•   Key Endpoints:
	•   GET /api/v1/routes: Get all routes with associated stops and transports.
	•   POST /api/v1/routes/create: Create a new route.
	•   GET /api/v1/routes/:id: Get an existing route.
	•   PUT /api/v1/routes/:id: Modify an existing route.
	•   DELETE /api/v1/routes/:id: Remove a route.
	•   POST /api/v1/routes/assign/stop: Add stops to a route.
	•   POST /api/v1/routes/assign/transport: Add transport to a route.
	•   DELETE /api/v1/routes/stop/:id/ Remove a stop from a route.

#### Flow: Administrators manage routes and stops through this service, which stores data in PostgreSQL and links transports to routes.

### 3. Notification Service

This service listens for location updates published to RabbitMQ and sends real-time updates to clients via WebSocket.

    •  Functionality:
    •   Real-Time Updates: Broadcasts transport location updates to all connected WebSocket clients.
    •   Message Consumption: Listens for location updates published to RabbitMQ and processes them for broadcasting.
    •   WebSocket Connection: Clients can connect to the WebSocket endpoint to receive real-time updates on transport locations.
    
    •   Key Components:
    •   RabbitMQ Consumer: Listens for location updates published to RabbitMQ.
    •   WebSocket Endpoint: ws://localhost:5001

#### • Flow: When a transport location update is published to RabbitMQ, this service consumes the message, processes it,and broadcasts the update to all connected clients through WebSocket.

### 4. GPS Simulator Service (GPS Simulator)

The GPS Simulator Service is a temporary service created to simulate the behavior of a real GPS device. Since real GPS
devices are not currently available, this service generates and publishes location updates for transports by simulating
their movement along predefined routes.

	•   Functionality:
	•   The service takes several predefined routes and periodically publishes coordinates, mimicking the behavior of a transport changing its location in real-time.
	•   These updates are sent to the transport-management-service via the location update API, simulating how a GPS device would send data in a real-world scenario.
	
    •   Future Consideration:
	•   In the real-life implementation of the system, this service will be replaced by actual GPS devices installed on transports and metros. These devices will directly send location updates to the /transports/:id/location endpoint of the transport-management-service (or transport-management-service), providing real-time data on vehicle movement.
	
    •   Current Use:
	•   The service ensures that the system can be tested and validated for real-time location updates without requiring physical GPS hardware during the development phase.

## Authentication Flow

##### In a real-world production environment, I would implement a secure authentication mechanism between microservices and external devices to ensure the integrity and security of both inter-service communication and incoming data from GPS devices. This would be achieved by introducing JWT (JSON Web Token) authentication for all internal API requests between services and for API calls made by GPS devices.

	•   Microservice Communication: Each service would issue and validate JWT tokens to authenticate and authorize internal requests, ensuring that only
        trusted services can interact with one another. This helps protect sensitive data and prevents unauthorized access in a microservices architecture,
        while maintaining scalability and security.
	•   GPS Device API Calls: GPS devices sending location data would also be authenticated using a JWT-based flow. Each device would be assigned a token to
        include in API requests, ensuring that only verified devices can send location updates to the system. This secures the data pipeline and prevents spoofing
        or unauthorized access.

## Technology Stack

	•   Node.js: Core platform for microservices.
	•   Express.js: Web framework for building RESTful APIs.
	•   TypeScript: Provides type safety and scalability.
	•   PostgreSQL: Relational database for storing transports, routes, and stops.

### Benefits of the Chosen Technology Stack

The following technologies were chosen to ensure scalability, real-time performance, and maintainability for Yerevan’s
public transportation system:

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
