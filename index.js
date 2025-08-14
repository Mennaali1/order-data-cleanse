import express from "express";
import routes from "./src/normalization/routes.js";

const app = express();
const PORT = 3000;

// Middleware to parse JSON
app.use(express.json());

// Use routes
app.use("/api", routes);

// Start server
app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
