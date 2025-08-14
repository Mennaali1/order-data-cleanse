import fs from "fs";
import { PATHS } from "../config/paths.js";

// Load couriers data
const loadCouriers = () => {
  try {
    const couriersData = fs.readFileSync(PATHS.COURIERS, "utf8");
    return JSON.parse(couriersData);
  } catch (error) {
    throw new Error("Failed to load couriers: " + error.message);
  }
};

// Load clean orders
const loadCleanOrders = () => {
  try {
    const ordersData = fs.readFileSync("result/clean_orders.json", "utf8");
    return JSON.parse(ordersData);
  } catch (error) {
    throw new Error("Failed to load clean orders: " + error.message);
  }
};

// Check if courier can handle the order based on constraints
const canHandleOrder = (courier, order) => {
  // Check if courier covers the city or zone
  const coversLocation = courier.zonesCovered.some(
    (zone) =>
      zone.toLowerCase() === order.city.toLowerCase() ||
      zone.toLowerCase() === order.zoneHint.toLowerCase()
  );

  if (!coversLocation) return false;

  // Check if courier accepts COD (if order is COD)
  if (order.paymentType === "COD" && !courier.acceptsCOD) return false;

  // Check if product type is not in exclusions
  if (courier.exclusions.includes(order.productType)) return false;

  return true;
};

// Get specific reason why courier cannot handle order
const getCourierRejectionReason = (courier, order) => {
  // Check if courier covers the city or zone
  const coversLocation = courier.zonesCovered.some(
    (zone) =>
      zone.toLowerCase() === order.city.toLowerCase() ||
      zone.toLowerCase() === order.zoneHint.toLowerCase()
  );

  if (!coversLocation) {
    return `courier_${courier.courierId}_does_not_cover_location_${order.city}_${order.zoneHint}`;
  }

  // Check if courier accepts COD (if order is COD)
  if (order.paymentType === "COD" && !courier.acceptsCOD) {
    return `courier_${courier.courierId}_does_not_accept_COD_payments`;
  }

  // Check if product type is not in exclusions
  if (courier.exclusions.includes(order.productType)) {
    return `courier_${courier.courierId}_excludes_product_type_${order.productType}`;
  }

  return null; // No rejection reason found
};

// Assign couriers to orders
export const assignCouriers = () => {
  const couriers = loadCouriers();
  const { orders } = loadCleanOrders();

  // Initialize courier capacity tracking
  const courierCapacity = {};
  const courierAssignedWeight = {}; // Track total assigned weight per courier
  couriers.forEach((courier) => {
    courierCapacity[courier.courierId] = courier.dailyCapacity;
    courierAssignedWeight[courier.courierId] = 0;
  });

  const assignments = [];
  const unassignedOrders = [];

  // Sort orders by deadline (earliest first) for fair assignment
  const sortedOrders = [...orders].sort(
    (a, b) => new Date(a.deadline) - new Date(b.deadline)
  );

  for (const order of sortedOrders) {
    let assigned = false;
    const rejectionReasons = [];

    // Check all couriers and collect rejection reasons
    couriers.forEach((courier) => {
      if (!canHandleOrder(courier, order)) {
        const rejectionReason = getCourierRejectionReason(courier, order);
        if (rejectionReason) {
          rejectionReasons.push(rejectionReason);
        }
      } else {
        // Check capacity constraints
        const remainingCapacity = courierCapacity[courier.courierId];
        if (remainingCapacity < order.weight) {
          rejectionReasons.push(
            `courier_${courier.courierId}_insufficient_capacity_${remainingCapacity}_needed_${order.weight}`
          );
        }
      }
    });

    // Find eligible couriers that can handle this order
    const eligibleCouriers = couriers.filter((courier) => {
      if (!canHandleOrder(courier, order)) return false;

      // Check if courier has enough capacity
      const remainingCapacity = courierCapacity[courier.courierId];
      return remainingCapacity >= order.weight;
    });

    if (eligibleCouriers.length > 0) {
      // Sort eligible couriers by the specified criteria
      const sortedEligibleCouriers = eligibleCouriers.sort((a, b) => {
        // 1. Lower priority value (1 beats 2)
        if (a.priority !== b.priority) {
          return a.priority - b.priority;
        }

        // 2. Tightest deadline (earlier deadline first)
        const orderDeadline = new Date(order.deadline);
        const aDeadline = new Date(order.deadline); // Same as order deadline
        const bDeadline = new Date(order.deadline); // Same as order deadline

        if (aDeadline.getTime() !== bDeadline.getTime()) {
          return aDeadline.getTime() - bDeadline.getTime();
        }

        // 3. Lowest current assigned load (by total weight)
        const aAssignedWeight = courierAssignedWeight[a.courierId];
        const bAssignedWeight = courierAssignedWeight[b.courierId];

        if (aAssignedWeight !== bAssignedWeight) {
          return aAssignedWeight - bAssignedWeight;
        }

        // 4. Lexicographical courierId
        return a.courierId.localeCompare(b.courierId);
      });

      // Assign to the best courier according to criteria
      const selectedCourier = sortedEligibleCouriers[0];

      // Update capacity and assigned weight
      courierCapacity[selectedCourier.courierId] -= order.weight;
      courierAssignedWeight[selectedCourier.courierId] += order.weight;

      assignments.push({
        orderId: order.orderId,
        courierId: selectedCourier.courierId,
        weight: order.weight,
        remainingCapacity: courierCapacity[selectedCourier.courierId],
        assignedWeight: courierAssignedWeight[selectedCourier.courierId],
      });

      assigned = true;
    }

    if (!assigned) {
      unassignedOrders.push({
        orderId: order.orderId,
        reason:
          rejectionReasons.length > 0
            ? rejectionReasons.join("; ")
            : "no_eligible_couriers_available",
      });
    }
  }

  return {
    assignments,
    unassignedOrders,
    courierCapacity,
    courierAssignedWeight,
  };
};

// Output assignments to file
export const outputAssignments = () => {
  try {
    const result = assignCouriers();

    // Transform assignments to simplified format
    const simplifiedAssignments = result.assignments.map((assignment) => ({
      orderId: assignment.orderId,
      courierId: assignment.courierId,
    }));

    // Transform unassigned orders to simplified format
    const unassigned = result.unassignedOrders.map((order) => ({
      orderId: order.orderId,
      reason: order.reason,
    }));

    // Transform capacity usage to array format
    const capacityUsage = Object.entries(result.courierAssignedWeight).map(
      ([courierId, totalWeight]) => ({
        courierId: courierId,
        totalWeight: totalWeight,
      })
    );

    const output = {
      assignments: simplifiedAssignments,
      unassigned: unassigned,
      capacityUsage: capacityUsage,
    };

    fs.writeFileSync("result/plan.json", JSON.stringify(output, null, 2));

    return output;
  } catch (error) {
    throw new Error("Failed to output assignments: " + error.message);
  }
};
