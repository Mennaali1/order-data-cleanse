import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Base paths - go up from src/config to project root
const ROOT_DIR = path.join(__dirname, "../../");
const DATA_DIR = path.join(ROOT_DIR, "data");
const TEST_DIR = path.join(ROOT_DIR, "test");

// Data file paths
export const PATHS = {
  ORDERS: path.join(TEST_DIR, "orders_3.json"),
  ZONES: path.join(DATA_DIR, "zones.csv"),
  COURIERS: path.join(DATA_DIR, "couriers.json"),
  LOG: path.join(DATA_DIR, "log.csv"),
};
