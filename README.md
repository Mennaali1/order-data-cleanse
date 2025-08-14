# Order Normalization and Courier Assignment API

A Node.js Express API for processing, normalizing, and assigning delivery orders to couriers with reconciliation capabilities.

## Features

- **Order Normalization**: Cleans and standardizes order data, removes duplicates
- **Courier Assignment**: Intelligently assigns orders to available couriers based on zones, capacity, and constraints
- **Delivery Reconciliation**: Compares planned assignments with actual delivery logs
- **RESTful API**: Complete HTTP endpoints for all operations
- **File Output**: Generates JSON files for processed data

## Prerequisites

- **Node.js** (version 14 or higher)
- **npm** (comes with Node.js)

## Installation

1. **Clone or download the project**

   ```bash
   # If using git
   git clone <repository-url>
   cd Assesment

   # Or navigate to your project directory
   cd /path/to/Assesment
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

## Running the Application

### Start the Server

```bash
npm start
```

The server will start on `http://localhost:3000`

### Alternative Start Command

```bash
node index.js
```

## API Endpoints

### Order Processing

- `GET /api/orders/normalized` - Get normalized orders
- `GET /api/orders/merged` - Get merged orders (duplicates removed)
- `POST /api/orders/output` - Output clean orders to file

### Courier Assignment

- `GET /api/couriers/assignments` - Get courier assignments
- `POST /api/couriers/assign` - Output assignments to file

### Reconciliation

- `GET /api/reconciliation` - Get reconciliation results
- `POST /api/reconciliation/output` - Output reconciliation to file

### Complete Workflow

- `POST /api/process-and-assign` - Run complete order processing and assignment workflow

## Data Files

The application expects the following data files in the `data/` directory:

- `orders.json` - Raw order data
- `couriers.json` - Courier information and constraints
- `zones.csv` - Zone name mappings for normalization
- `log.csv` - Delivery log for reconciliation

## Output Files

The application generates output files in the `result/` directory:

- `clean_orders.json` - Normalized and cleaned orders
- `plan.json` - Courier assignment plan
- `reconciliation.json` - Delivery reconciliation results

## Dependencies

- **express**: ^4.18.2 - Web framework for Node.js

## Key Assumptions

### Order Data

- Orders have unique `orderId` values (after normalization)
- `deadline` field contains delivery time constraints
- `weight` represents package weight in kg
- `paymentType` can be "COD" (Cash on Delivery) or "Prepaid"
- `productType` can be "fragile" or "standard"

### Courier Constraints

- Couriers have specific `zonesCovered` where they can deliver
- Some couriers don't accept COD payments (`acceptsCOD: false`)
- Couriers may have `exclusions` for certain product types
- Each courier has a `dailyCapacity` limit
- Couriers have `priority` levels for assignment

### Zone Normalization

- Zone names are normalized using mappings in `zones.csv`
- Similar zone names (e.g., "6 October", "6th of Oct.") are mapped to canonical names
- Address parsing uses zone hints for better matching

### Assignment Logic

- Orders are assigned based on:
  - Zone compatibility
  - Payment type acceptance
  - Product type exclusions
  - Daily capacity limits
  - Courier priority
- Unassigned orders are tracked separately

### Reconciliation

- Compares planned assignments with actual delivery logs
- Identifies missing, unexpected, duplicate, and late deliveries
- Tracks misassigned orders and overloaded couriers

## Example Usage

### Using cURL

1. **Get normalized orders:**

   ```bash
   curl http://localhost:3000/api/orders/normalized
   ```

2. **Process and assign orders:**

   ```bash
   curl -X POST http://localhost:3000/api/process-and-assign
   ```

3. **Get reconciliation results:**
   ```bash
   curl http://localhost:3000/api/reconciliation
   ```

### Using a Web Browser

Navigate to `http://localhost:3000/api/orders/normalized` to see normalized orders in your browser.

## Project Structure

```
Assesment/
├── data/                   # Input data files
│   ├── orders.json        # Raw order data
│   ├── couriers.json      # Courier information
│   ├── zones.csv          # Zone mappings
│   └── log.csv            # Delivery logs
├── src/                   # Source code
│   ├── normalization/     # Order normalization logic
│   ├── courier-assignment/ # Courier assignment logic
│   ├── reconciliation/    # Delivery reconciliation
│   ├── services/          # Business logic services
│   └── utils/             # Utility functions
├── result/                # Output files
├── test/                  # Test data
├── testResult/            # Test output files
├── index.js               # Main application entry point
└── package.json           # Project dependencies
```

## Troubleshooting

- **Port already in use**: Change the PORT variable in `index.js` or kill the process using port 3000
- **Missing data files**: Ensure all required files exist in the `data/` directory
- **Permission errors**: Make sure the application has write permissions for the `result/` directory

## Development

The application uses ES modules (import/export syntax) and requires Node.js 14+ for proper functionality.
