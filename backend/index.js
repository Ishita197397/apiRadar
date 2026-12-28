import express from "express";
import cors from "cors";
import "dotenv/config";
import endpointRouter from "./src/routes/endpointRoute.js";
const app = express();
const PORT = process.env.PORT || 3000;
app.use(cors());
app.use(express.json());
//health check
app.get("/", (req, res) => {
  res.json({ message: "API Radar backend is running" });
});
// Mount all endpoint routes under the base URL '/api/endpoints'
app.use('/api/endpoints', endpointRouter);
app.listen(PORT, () => {
  console.log(`Server listening on port ${PORT}`);
});
