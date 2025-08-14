import fs from "fs";
import { PATHS } from "../config/paths.js";
import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

import {
  normalizeOrderId,
  coercePaymentType,
  coerceProductType,
  coerceWeight,
  coerceDeadline,
} from "../utils/normalization.js";
import { areAddressesSimilar, preferNonEmpty } from "../utils/similarity.js";

// Load zones mapping from CSV
export const loadZonesMapping = () => {
  try {
    const zonesData = fs.readFileSync(PATHS.ZONES, "utf8");
    const lines = zonesData.split("\n").slice(1); // Skip header

    const mapping = new Map();
    lines.forEach((line) => {
      if (line.trim()) {
        const [raw, canonical] = line
          .split(",")
          .map((s) => s.replace(/"/g, "").trim());
        if (raw && canonical) {
          mapping.set(raw.toLowerCase(), canonical);
        }
      }
    });

    return mapping;
  } catch (error) {
    console.warn("Warning: Could not load zones.csv, using original values");
    return new Map();
  }
};

// Function to normalize city/zone using zones mapping
export const normalizeLocation = (value, zonesMapping) => {
  if (!value || !zonesMapping) return value;

  const normalized = zonesMapping.get(value.toLowerCase());
  return normalized || value;
};

// Function to merge identical order IDs with enhanced logic
export const mergeIdenticalOrders = (orders) => {
  const orderMap = new Map();
  const zonesMapping = loadZonesMapping();
  const warnings = [];

  orders.forEach((order, index) => {
    const normalizedId = normalizeOrderId(order.orderId);

    // Check for parse issues
    const originalOrderId = order.orderId;
    if (originalOrderId !== normalizedId) {
      warnings.push({
        orderId: normalizedId,
        message: `Order ID normalized from "${originalOrderId}" to "${normalizedId}"`,
      });
    }

    // Check for weight parse issues
    const originalWeight = order.weight;
    const coercedWeight = coerceWeight(order.weight);
    if (originalWeight !== coercedWeight && coercedWeight !== null) {
      warnings.push({
        orderId: normalizedId,
        message: `Weight coerced from "${originalWeight}" to ${coercedWeight}`,
      });
    }

    // Check for deadline parse issues
    const originalDeadline = order.deadline;
    const coercedDeadline = coerceDeadline(order.deadline);
    if (originalDeadline !== coercedDeadline && coercedDeadline !== null) {
      warnings.push({
        orderId: normalizedId,
        message: `Deadline coerced from "${originalDeadline}" to "${coercedDeadline}"`,
      });
    }

    // Check for payment type issues
    const originalPaymentType = order.paymentType;
    const coercedPaymentType = coercePaymentType(order.paymentType);
    if (
      originalPaymentType !== coercedPaymentType &&
      coercedPaymentType !== null
    ) {
      warnings.push({
        orderId: normalizedId,
        message: `Payment type coerced from "${originalPaymentType}" to "${coercedPaymentType}"`,
      });
    }

    // Check for product type issues
    const originalProductType = order.productType;
    const coercedProductType = coerceProductType(order.productType);
    if (
      originalProductType !== coercedProductType &&
      coercedProductType !== null
    ) {
      warnings.push({
        orderId: normalizedId,
        message: `Product type coerced from "${originalProductType}" to "${coercedProductType}"`,
      });
    }

    if (orderMap.has(normalizedId)) {
      // Merge with existing order
      const existingOrder = orderMap.get(normalizedId);

      // Check for address conflicts
      const addressConflict = !areAddressesSimilar(
        existingOrder.address,
        order.address
      );
      if (addressConflict) {
        warnings.push({
          orderId: normalizedId,
          message: `Address conflict for order ${normalizedId}: "${existingOrder.address}" vs "${order.address}"`,
        });
      }

      // Merge order with enhanced logic
      const mergedOrder = {
        ...existingOrder,
        orderId: normalizedId,
        // Prefer non-empty fields
        city: preferNonEmpty(existingOrder.city, order.city),
        zoneHint: preferNonEmpty(existingOrder.zoneHint, order.zoneHint),
        address: preferNonEmpty(existingOrder.address, order.address),
        paymentType: preferNonEmpty(
          existingOrder.paymentType,
          order.paymentType
        ),
        productType: preferNonEmpty(
          existingOrder.productType,
          order.productType
        ),
        // Take maximum weight (not sum)
        weight: Math.max(
          parseFloat(existingOrder.weight) || 0,
          parseFloat(order.weight) || 0
        ),
        // Keep the earliest deadline
        deadline:
          new Date(existingOrder.deadline) < new Date(order.deadline)
            ? existingOrder.deadline
            : order.deadline,
      };

      orderMap.set(normalizedId, mergedOrder);
    } else {
      // First occurrence of this order ID
      orderMap.set(normalizedId, {
        ...order,
        orderId: normalizedId,
        city: normalizeLocation(order.city, zonesMapping),
        zoneHint: normalizeLocation(order.zoneHint, zonesMapping),
        paymentType: coercePaymentType(order.paymentType),
        productType: coerceProductType(order.productType),
        weight: coerceWeight(order.weight),
        deadline: coerceDeadline(order.deadline),
      });
    }
  });

  return {
    orders: Array.from(orderMap.values()),
    warnings: warnings,
  };
};

// Function to process orders
export const processOrders = () => {
  try {
    // Read the orders.json file
    const ordersData = fs.readFileSync(PATHS.ORDERS, "utf8");
    const orders = JSON.parse(ordersData);
    const zonesMapping = loadZonesMapping();

    // Process each order and normalize the orderId, city, and zoneHint
    const normalizedOrders = orders.map((order) => {
      return {
        ...order,
        orderId: normalizeOrderId(order.orderId),
        city: normalizeLocation(order.city, zonesMapping),
        zoneHint: normalizeLocation(order.zoneHint, zonesMapping),
        paymentType: coercePaymentType(order.paymentType),
        productType: coerceProductType(order.productType),
        weight: coerceWeight(order.weight),
        deadline: coerceDeadline(order.deadline),
      };
    });

    return normalizedOrders;
  } catch (error) {
    throw new Error("Failed to process orders: " + error.message);
  }
};

// Function to process and merge orders
export const processAndMergeOrders = () => {
  try {
    // Read the orders.json file
    const ordersData = fs.readFileSync(PATHS.ORDERS, "utf8");
    const orders = JSON.parse(ordersData);

    // Merge identical order IDs
    const result = mergeIdenticalOrders(orders);
    return result;
  } catch (error) {
    throw new Error("Failed to process and merge orders: " + error.message);
  }
};

// Function to output clean orders with warnings to file
export const outputCleanOrders = () => {
  try {
    const result = processAndMergeOrders();

    // Create the output object with orders and optional warnings
    const output = {
      orders: result.orders,
      ...(result.warnings.length > 0 && { warnings: result.warnings }),
    };

    // Save to clean_orders.json in the result directory
    const outputPath = path.join(__dirname, "../../result/clean_orders.json");
    fs.writeFileSync(outputPath, JSON.stringify(output, null, 2));

    return output;
  } catch (error) {
    throw new Error("Failed to output clean orders: " + error.message);
  }
};
