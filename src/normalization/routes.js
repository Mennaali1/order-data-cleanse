import express from "express";
import {
  processOrders,
  processAndMergeOrders,
  outputCleanOrders,
} from "./normalize-orders.js";
import {
  assignCouriers,
  outputAssignments,
} from "../courier-assignment/assign-couriers.js";
import {
  reconcileDeliveries,
  outputReconciliation,
} from "../reconciliation/reconcile-deliveries.js";
import { processAndAssignWorkflow } from "../services/process-assign-service.js";

const router = express.Router();

// Route to get normalized orders
router.get("/orders/normalized", (req, res) => {
  try {
    const normalizedOrders = processOrders();
    res.json(normalizedOrders);
  } catch (error) {
    res.status(500).json({ error: "Failed to load orders" });
  }
});

// Route to get merged orders (removes duplicates)
router.get("/orders/merged", (req, res) => {
  try {
    const result = processAndMergeOrders();

    res.json(result);
  } catch (error) {
    res.status(500).json({ error: "Failed to load merged orders" });
  }
});

// Route to output clean orders with warnings to file
router.post("/orders/output", (req, res) => {
  try {
    const result = outputCleanOrders();
    res.json({
      message: "Clean orders successfully output to clean_orders.json",
      stats: {
        orders: result.orders.length,
        warnings: result.warnings ? result.warnings.length : 0,
      },
    });
  } catch (error) {
    res
      .status(500)
      .json({ error: "Failed to output clean orders: " + error.message });
  }
});

// Route to get courier assignments
router.get("/couriers/assignments", (req, res) => {
  try {
    const result = assignCouriers();
    res.json(result);
  } catch (error) {
    res
      .status(500)
      .json({ error: "Failed to get courier assignments: " + error.message });
  }
});

// Route to output courier assignments to file
router.post("/couriers/assign", (req, res) => {
  try {
    const result = outputAssignments();
    res.json({
      message: "Courier assignments successfully output to plan.json",
      stats: {
        assigned: result.assignments.length,
        unassigned: result.unassigned ? result.unassigned.length : 0,
      },
    });
  } catch (error) {
    res.status(500).json({
      error: "Failed to output courier assignments: " + error.message,
    });
  }
});

// Route to get reconciliation results
router.get("/reconciliation", (req, res) => {
  try {
    const result = reconcileDeliveries();
    res.json(result);
  } catch (error) {
    res
      .status(500)
      .json({ error: "Failed to get reconciliation: " + error.message });
  }
});

// Route to output reconciliation to file
router.post("/reconciliation/output", (req, res) => {
  try {
    const result = outputReconciliation();
    res.json({
      message:
        "Reconciliation results successfully output to reconciliation.json",
      stats: {
        missing: result.missing.length,
        unexpected: result.unexpected.length,
        duplicate: result.duplicate.length,
        late: result.late.length,
        misassigned: result.misassigned.length,
        overloadedCouriers: result.overloadedCouriers.length,
      },
    });
  } catch (error) {
    res
      .status(500)
      .json({ error: "Failed to output reconciliation: " + error.message });
  }
});

// Route to process and assign orders (complete workflow)
router.post("/process-and-assign", (req, res) => {
  const result = processAndAssignWorkflow();

  if (result.success) {
    res.json({
      message: result.message,
      stats: result.stats,
      files: result.files,
    });
  } else {
    res.status(500).json({ error: result.error });
  }
});

export default router;
