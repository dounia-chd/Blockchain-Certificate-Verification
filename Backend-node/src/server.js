const path = require("path");
require("dotenv").config({ path: path.join(__dirname, "..", ".env") });
const { createApp } = require("./app");

const port = Number(process.env.BCV_API_PORT || process.env.PORT || 5000);
const host = process.env.BCV_API_HOST || "0.0.0.0";

const app = createApp();
app.listen(port, host, () => {
  console.log(`BCV API (Node.js) http://${host}:${port}/api/v1`);
});
