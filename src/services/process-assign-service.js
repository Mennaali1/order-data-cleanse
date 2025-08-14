import { outputCleanOrders } from "../normalization/normalize-orders.js";
import { outputAssignments } from "../courier-assignment/assign-couriers.js";

export const processAndAssignWorkflow = () => {
  try {
    // Step 1: Process and clean orders
    const cleanOrders = outputCleanOrders();

    // Step 2: Assign couriers
    const assignments = outputAssignments();

    return {
      success: true,
      message: "Process and assign workflow completed successfully",
      stats: {
        totalOrdersProcessed: cleanOrders.orders.length,
        ordersAssigned: assignments.assignments.length,
        unassignedOrders: assignments.unassignedOrders
          ? assignments.unassignedOrders.length
          : 0,
        warnings: cleanOrders.warnings ? cleanOrders.warnings.length : 0,
      },
      files: {
        cleanOrders: "result/clean_orders.json",
        assignments: "result/plan.json",
      },
    };
  } catch (error) {
    return {
      success: false,
      error: "Process and assign workflow failed: " + error.message,
    };
  }
};
