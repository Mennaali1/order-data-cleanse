import fs from "fs";

try {
  console.log(
    "Running complete process with default paths.js configuration..."
  );

  // Step 1: Process and clean orders
  console.log("Step 1: Processing and cleaning orders...");
  const { processAndAssignWorkflow } = await import(
    "./src/services/process-assign-service.js"
  );
  const processResult = processAndAssignWorkflow();

  if (!processResult.success) {
    throw new Error("Process and assign failed: " + processResult.error);
  }

  console.log("✅ Process and assign completed!");
  console.log(
    `   - Orders processed: ${processResult.stats.totalOrdersProcessed}`
  );
  console.log(`   - Orders assigned: ${processResult.stats.ordersAssigned}`);
  console.log(
    `   - Unassigned orders: ${processResult.stats.unassignedOrders}`
  );
  console.log(`   - Warnings: ${processResult.stats.warnings}`);

  // Step 2: Run reconciliation
  console.log("Step 2: Running reconciliation...");
  const { outputReconciliation } = await import(
    "./src/reconciliation/reconcile-deliveries.js"
  );
  const reconciliationResult = outputReconciliation();

  console.log("✅ Reconciliation completed!");
  console.log(
    `   - Missing deliveries: ${reconciliationResult.missing.length}`
  );
  console.log(
    `   - Unexpected deliveries: ${reconciliationResult.unexpected.length}`
  );
  console.log(
    `   - Duplicate deliveries: ${reconciliationResult.duplicate.length}`
  );
  console.log(`   - Late deliveries: ${reconciliationResult.late.length}`);
  console.log(
    `   - Misassigned deliveries: ${reconciliationResult.misassigned.length}`
  );
  console.log(
    `   - Overloaded couriers: ${reconciliationResult.overloadedCouriers.length}`
  );

  console.log("\n📁 Files generated in result/ folder:");
  console.log("   - clean_orders.json");
  console.log("   - plan.json");
  console.log("   - reconciliation.json");
} catch (error) {
  console.log("❌ Error running complete process:", error.message);
}
