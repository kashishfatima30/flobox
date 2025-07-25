import express from "express";
import { PORT } from "./config/constants";

//routers
import testRouter from "./routes/testRouter";

const app = express();

app.use(express.json());

app.use("/test", testRouter);

app.listen(PORT, () => {
  console.log(`Server is running on http://localhost:${PORT}`);
});
