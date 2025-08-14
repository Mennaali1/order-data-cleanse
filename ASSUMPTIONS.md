# ASSUMPTIONS.md

This document outlines the normalization rules, deduplication heuristics, and tie-breakers used in the delivery system.

## 1. Order ID Normalization Rules

### Format Standardization

- **Uppercase conversion**: All order IDs are converted to uppercase
- **Whitespace trimming**: Leading and trailing whitespace is removed
- **Non-alphanumeric stripping**: Special characters at the beginning and end are removed
- **Dash insertion**: If the ID follows the pattern "LETTERS+NUMBERS" (e.g., "ORD001"), a dash is inserted (e.g., "ORD-001")

### Examples

- `" ord001 "` → `"ORD-001"`
- `"#ABC123!"` → `"ABC-123"`
- `"xyz-456"` → `"XYZ-456"`

## 2. Location Normalization

### Zone Mapping

- Uses `data/zones.csv` to map raw location names to canonical forms
- Case-insensitive matching
- Falls back to original value if no mapping exists

### Zone Mapping Examples

- `"6 October"` → `"6th of October"`
- `"6th of Oct."` → `"6th of October"`
- `"El-Montazah"` → `"El Montazah"`
- `"El Montazh"` → `"El Montazah"`

## 3. Payment Type Coercion

### Valid Values

- **COD**: Cash on Delivery
- **Prepaid**: Prepaid orders

### Normalization Rules

- Case-insensitive matching
- Trims whitespace
- Returns original value if not recognized

### Examples

- `"cod"` → `"COD"`
- `"PREPAID"` → `"Prepaid"`
- `" cash "` → `" cash "` (unchanged, not recognized)

## 4. Product Type Coercion

### Valid Values

- **fragile**: Fragile items
- **standard**: Standard items
- **heavy**: Heavy items
- **express**: Express items

### Normalization Rules

- Converts to lowercase
- Trims whitespace
- Returns lowercase version even if not in recognized list

### Examples

- `"Fragile"` → `"fragile"`
- `"STANDARD"` → `"standard"`
- `"custom"` → `"custom"` (lowercase, not in recognized list)

## 5. Weight Coercion

### Rules

- Converts string values to numbers using `parseFloat()`
- Returns original value if parsing fails
- Handles null, undefined, and empty string values

### Examples

- `"2.5"` → `2.5`
- `"3"` → `3`
- `"invalid"` → `"invalid"` (unchanged)
- `null` → `null`

## 6. Deadline Coercion

### Format Standardization

- Converts various date formats to `YYYY-MM-DD HH:MM` format
- Handles both `YYYY-MM-DD` and `YYYY/MM/DD` formats
- Converts UTC timestamps to local time format
- Returns original value if parsing fails

### Examples

- `"2025-08-15T09:30:00.000Z"` → `"2025-08-15 12:30"`
- `"2025/08/15 17:00"` → `"2025-08-15 17:00"`
- `"invalid-date"` → `"invalid-date"` (unchanged)

## 7. Deduplication Heuristics

### Order ID Matching

- Orders with identical normalized order IDs are considered duplicates
- All fields are merged using specific rules

### Address Similarity Detection

- Uses string similarity algorithm with 70% threshold
- Removes non-alphanumeric characters for comparison
- Case-insensitive matching
- Generates warnings for address conflicts

### Field Merging Rules

#### Text Fields (city, zoneHint, address, paymentType, productType)

- **Prefer non-empty**: If one field is empty and the other has a value, use the non-empty value
- **First preference**: If both fields have values, prefer the first occurrence

#### Weight

- **Maximum value**: Takes the maximum weight between duplicate orders (not sum)
- **Rationale**: Assumes the higher weight is more accurate

#### Deadline

- **Earliest deadline**: Keeps the earliest deadline between duplicate orders
- **Rationale**: Ensures delivery meets the most urgent requirement

### Warning Generation

- Order ID normalization changes
- Weight coercion changes
- Deadline coercion changes
- Payment type coercion changes
- Product type coercion changes
- Address conflicts between duplicates

## 8. Courier Assignment Tie-Breakers

### Primary Assignment Criteria (in order)

1. **Priority value**: Lower priority values are preferred (1 beats 2)
2. **Deadline urgency**: Orders are sorted by deadline (earliest first)
3. **Load balancing**: Couriers with lower current assigned weight are preferred
4. **Lexicographical order**: If all else is equal, sort by courier ID alphabetically

### Assignment Constraints

- **Location coverage**: Courier must cover the order's city or zone
- **COD acceptance**: If order is COD, courier must accept COD payments
- **Product exclusions**: Courier must not exclude the order's product type
- **Capacity limits**: Courier must have sufficient remaining capacity for order weight

### Capacity Tracking

- **Daily capacity**: Each courier has a daily weight capacity limit
- **Weight-based assignment**: Orders consume capacity based on their weight
- **Real-time tracking**: Capacity is updated after each assignment

## 9. Reconciliation Rules

### Plan vs Log Comparison

- **Missing deliveries**: Orders in plan but not in log
- **Unexpected deliveries**: Orders in log but not in plan
- **Duplicate deliveries**: Multiple log entries for same order
- **Late deliveries**: Deliveries after the order deadline

### Order ID Matching

- Uses same normalization rules as order processing
- Case-insensitive comparison
- Handles format variations

### Deadline Validation

- Compares delivery time against order deadline
- Considers timezone differences
- Flags deliveries as late if delivered after deadline

## 10. Data Quality Assumptions

### Required Fields

- **orderId**: Must be present and normalizable
- **weight**: Should be a positive number
- **deadline**: Should be a valid date/time

### Optional Fields

- **city**: Can be empty, will be normalized if present
- **zoneHint**: Can be empty, will be normalized if present
- **address**: Can be empty, used for similarity detection
- **paymentType**: Can be empty, will be coerced if present
- **productType**: Can be empty, will be coerced if present

### Error Handling

- **Graceful degradation**: System continues processing even with data quality issues
- **Warning generation**: Issues are logged as warnings rather than errors
- **Fallback values**: Original values are preserved when normalization fails

## 11. Performance Assumptions

### Scalability

- **Memory usage**: Assumes orders can fit in memory
- **Processing time**: Linear time complexity for most operations
- **File I/O**: Assumes files are reasonably sized

### Data Volume

- **Orders**: Hundreds to thousands of orders per day
- **Couriers**: Dozens to hundreds of couriers
- **Zones**: Limited set of predefined zones

## 12. Business Logic Assumptions

### Delivery Constraints

- **Same-day delivery**: Orders are processed within the same day
- **Weight-based capacity**: Couriers have daily weight limits
- **Geographic coverage**: Couriers serve specific zones/cities

### Priority Handling

- **Deadline-based**: Earlier deadlines get priority
- **Load balancing**: Distributes work evenly among couriers
- **Constraint satisfaction**: All business rules must be satisfied

### Data Consistency

- **Order uniqueness**: Each order ID should be unique after normalization
- **Courier availability**: Couriers are available for the entire day
- **Capacity reset**: Daily capacity resets each day
