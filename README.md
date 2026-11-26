# LUNORA - Jewelry E-Commerce Website

LUNORA is a jewelry and accessories e-commerce website developed as a database and web development project.

## Technologies Used

- HTML
- CSS
- JavaScript
- Node.js
- Express.js
- Microsoft SQL Server

## Main Features

- Product display and management
- Product categories
- Customer order registration
- Stock management
- Admin dashboard
- Sales reports and charts
- Low-stock product alerts
- Order management

## Database

The project uses Microsoft SQL Server with a database named `LunoraDB`.

The database includes five main tables:

1. Categories
2. Products
3. Customers
4. Orders
5. OrderDetails

Additional SQL features:

- Primary Keys and Foreign Keys
- CHECK, DEFAULT and UNIQUE constraints
- Three Views
- Two Stored Procedures
- Nonclustered Index
- Transactions and Rollback

## Backend

Node.js and Express.js are used to connect the website to the SQL Server database and handle API requests.

## How to Run

1. Install Node.js.
2. Install the project dependencies:

   ```bash
   npm install
   ```

3. Make sure SQL Server is installed and the `LunoraDB` database is configured.
4. Start the server:

   ```bash
   node server.js
   ```

5. Open the website:

   `http://localhost:3000`

6. Open the admin panel:

   `http://localhost:3000/admin.html`

## Project Purpose

This project demonstrates frontend development, backend programming, SQL Server database design, database relationships, data management and sales reporting.

**Developed as an academic project.**
