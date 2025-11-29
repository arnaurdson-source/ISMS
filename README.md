# Paint Shop Management System

A centralized paint shop management system built with Node.js, Express, and MongoDB. This system allows administrators in Kigali to manage shops across different countries and provinces.

## Features

- **Centralized Management**: Manage shops across multiple countries and provinces
- **Role-Based Access Control**:
  - **GrandAdmin**: Can create other grandadmins and masteradmins, manage all shops, view all transactions, generate reports
  - **MasterAdmin**: Can create shop users, manage shops, view transactions, generate reports
  - **Shop Manager**: Can make transactions and view their shop's transactions
  - **Shop User**: Can make transactions for their shop
- **Transaction Management**: Record purchases with multiple products, invoices, and client information
- **Client Management**: Manage clients per shop with Excel import support
- **Excel Reports**: Generate Excel reports with filtering options
- **Multi-Location Support**: Shops can be in different countries and provinces

## Prerequisites

- Node.js (v14 or higher)
- MongoDB (v4.4 or higher) - can be local or cloud (MongoDB Atlas)

## Installation

1. **Install dependencies:**
   ```bash
   npm install
   ```

2. **Set up MongoDB:**
   - Install MongoDB locally, or
   - Use MongoDB Atlas (cloud) and get your connection string
   - Create a `.env` file in the root directory:
     ```
     MONGODB_URI=mongodb://localhost:27017/paintshop-management
     ```
     Or for MongoDB Atlas:
     ```
     MONGODB_URI=mongodb+srv://username:password@cluster.mongodb.net/paintshop-management
     ```

3. **Start the server:**
   ```bash
   npm start
   ```

4. **Access the application:**
   - Open `http://localhost:3000` in your browser
   - Default login credentials:
     - GrandAdmin: `grandadmin` / `admin123`
     - MasterAdmin: `masteradmin` / `master123`

## Default Users

The system automatically creates two default users on first run:

- **GrandAdmin**: `grandadmin` / `admin123`
- **MasterAdmin**: `masteradmin` / `master123`

## Project Structure

```
├── models/          # MongoDB models (User, Shop, Client, Purchase, LoginLog)
├── config/          # Database configuration
├── uploads/          # File uploads directory
├── server.js        # Main server file
├── data.js          # Frontend API client
├── *.html           # Frontend pages
├── *.js             # Frontend scripts
└── package.json     # Dependencies
```

## API Endpoints

### Authentication
- `POST /api/login` - User login

### Users
- `GET /api/users` - Get all users (GrandAdmin, MasterAdmin only)
- `POST /api/users` - Create user (GrandAdmin, MasterAdmin only)
- `PUT /api/users/:username` - Update user
- `DELETE /api/users/:username` - Delete user (GrandAdmin only)

### Shops
- `GET /api/branches` - Get all shops
- `PUT /api/branches/:branchId` - Create/update shop (GrandAdmin, MasterAdmin only)
- `DELETE /api/branches/:branchId` - Delete shop (GrandAdmin, MasterAdmin only)

### Clients
- `GET /api/clients` - Get all clients (grouped by shop)
- `POST /api/clients` - Create client(s) (GrandAdmin, MasterAdmin, ShopManager only)
- `DELETE /api/clients/:branchId/:index` - Delete client

### Purchases
- `GET /api/purchases` - Get all purchases
- `POST /api/purchases` - Create purchase
- `DELETE /api/purchases/:purchaseId` - Delete purchase

## Role Permissions

### GrandAdmin
- Create/delete other grandadmins and masteradmins
- Create/delete shops in any country/province
- View all transactions across all shops
- Generate Excel reports
- Manage all users

### MasterAdmin
- Create shop users and shop managers
- Create/delete shops
- View all transactions
- Generate Excel reports
- Manage shop users

### Shop Manager
- View transactions for their shop
- Make transactions for their shop
- Manage clients for their shop

### Shop User
- Make transactions for their shop

## Database Schema

### User
- username (unique)
- password
- role (grandadmin, masteradmin, shopmanager, shopuser)
- shopId (reference to Shop)
- createdBy
- isActive

### Shop
- name
- location
- country
- province
- shopId (unique identifier)
- isActive

### Client
- name
- phoneNumber
- shopId (reference to Shop)
- Unique constraint on (shopId, phoneNumber)

### Purchase
- shopId (reference to Shop)
- clientName
- phoneNumber
- dateTime
- purchases (array of products)
- invoiceFileName
- purchasedInvoiceFileName
- invoiceFileData (base64)
- purchasedInvoiceFileData (base64)

## Notes

- The system maintains backward compatibility with old role names (superadmin, master-admin, admin, branch) in the frontend
- File uploads are stored in the `uploads/purchases` directory
- Base64 invoice data is stored in the database for backward compatibility
- All timestamps are stored in ISO format

## Troubleshooting

1. **MongoDB connection error**: Ensure MongoDB is running and the connection string in `.env` is correct
2. **Port already in use**: Change the PORT in `server.js` if port 3000 is already in use
3. **File upload errors**: Ensure the `uploads/purchases` directory exists and has write permissions

## License

This project is proprietary software.

