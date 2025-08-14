import fs from "fs";
import { PATHS } from "../config/paths.js";

// Load plan data
const loadPlan = () => {
  try {
    const planData = fs.readFileSync("result/plan.json", "utf8");
    return JSON.parse(planData);
  } catch (error) {
    throw new Error("Failed to load plan: " + error.message);
  }
};

// Load clean orders for deadline comparison
const loadCleanOrders = () => {
  try {
    const ordersData = fs.readFileSync("result/clean_orders.json", "utf8");
    return JSON.parse(ordersData);
  } catch (error) {
    throw new Error("Failed to load clean orders: " + error.message);
  }
};

// Load couriers for capacity comparison
const loadCouriers = () => {
  try {
    const couriersData = fs.readFileSync(PATHS.COURIERS, "utf8");
    return JSON.parse(couriersData);
  } catch (error) {
    throw new Error("Failed to load couriers: " + error.message);
  }
};

// Load and parse log.csv
const loadLog = () => {
  try {
    const logData = fs.readFileSync(PATHS.LOG, "utf8");
    const lines = logData.split("\n").slice(1); // Skip header

    return lines
      .filter((line) => line.trim())
      .map((line) => {
        const [orderId, courierId, deliveredAt] = line
          .split(",")
          .map((s) => s.trim());
        return {
          orderId: orderId,
          courierId: courierId,
          deliveredAt: deliveredAt,
        };
      });
  } catch (error) {
    throw new Error("Failed to load log: " + error.message);
  }
};

// Normalize order ID for comparison
const normalizeOrderId = (orderId) => {
  return orderId
    .trim()
    .toUpperCase()
    .replace(/^[^A-Z0-9]+/, "")
    .replace(/[^A-Z0-9]+$/, "");
};

// Check if delivery is late
const isLateDelivery = (deliveredAt, deadline) => {
  const deliveryTime = new Date(deliveredAt);
  const deadlineTime = new Date(deadline);
  return deliveryTime > deadlineTime;
};

// Reconcile plan vs log
export const reconcileDeliveries = () => {
  const plan = loadPlan();
  const cleanOrders = loadCleanOrders();
  const couriers = loadCouriers();
  const log = loadLog();

  // Create lookup maps
  const planMap = new Map();
  plan.assignments.forEach((assignment) => {
    planMap.set(normalizeOrderId(assignment.orderId), assignment);
  });

  const orderMap = new Map();
  cleanOrders.orders.forEach((order) => {
    orderMap.set(normalizeOrderId(order.orderId), order);
  });

  const courierMap = new Map();
  couriers.forEach((courier) => {
    courierMap.set(courier.courierId.toUpperCase(), courier);
  });

  // Track metrics
  const metrics = {
    missing: [],
    unexpected: [],
    duplicate: [],
    late: [],
    misassigned: [],
    overloadedCouriers: [],
  };

  // Track delivered orders and courier weights
  const deliveredOrders = new Set();
  const courierDeliveredWeight = {};
  const orderDeliveryCount = {};

  // Initialize courier weight tracking
  couriers.forEach((courier) => {
    courierDeliveredWeight[courier.courierId] = 0;
  });

  // Process log entries
  log.forEach((entry) => {
    const normalizedOrderId = normalizeOrderId(entry.orderId);
    const normalizedCourierId = entry.courierId.toUpperCase();

    // Check for duplicates
    if (deliveredOrders.has(normalizedOrderId)) {
      metrics.duplicate.push(normalizedOrderId);
      return; // Skip further processing for duplicates
    }

    deliveredOrders.add(normalizedOrderId);

    // Check for unexpected orders
    if (!planMap.has(normalizedOrderId)) {
      metrics.unexpected.push(normalizedOrderId);
    } else {
      // Check for misassignment
      const plannedAssignment = planMap.get(normalizedOrderId);
      if (plannedAssignment.courierId.toUpperCase() !== normalizedCourierId) {
        metrics.misassigned.push(normalizedOrderId);
      }

      // Check for late delivery
      const order = orderMap.get(normalizedOrderId);
      if (order && isLateDelivery(entry.deliveredAt, order.deadline)) {
        metrics.late.push(normalizedOrderId);
      }

      // Track courier delivered weight
      if (order) {
        const courierId = entry.courierId;
        courierDeliveredWeight[courierId] =
          (courierDeliveredWeight[courierId] || 0) + order.weight;
      }
    }
  });

  // Check for missing orders
  plan.assignments.forEach((assignment) => {
    const normalizedOrderId = normalizeOrderId(assignment.orderId);
    if (!deliveredOrders.has(normalizedOrderId)) {
      metrics.missing.push(normalizedOrderId);
    }
  });

  // Check for overloaded couriers
  Object.entries(courierDeliveredWeight).forEach(
    ([courierId, deliveredWeight]) => {
      const courier = courierMap.get(courierId.toUpperCase());
      if (courier && deliveredWeight > courier.dailyCapacity) {
        metrics.overloadedCouriers.push(courierId);
      }
    }
  );

  return metrics;
};

// Output reconciliation results to file
export const outputReconciliation = () => {
  try {
    const metrics = reconcileDeliveries();

    const output = {
      missing: metrics.missing,
      unexpected: metrics.unexpected,
      duplicate: metrics.duplicate,
      late: metrics.late,
      misassigned: metrics.misassigned,
      overloadedCouriers: metrics.overloadedCouriers,
    };

    fs.writeFileSync(
      "result/reconciliation.json",
      JSON.stringify(output, null, 2)
    );

    return output;
  } catch (error) {
    throw new Error("Failed to output reconciliation: " + error.message);
  }
};
