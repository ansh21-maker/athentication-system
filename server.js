import app from "./src/app.js";
import config from "./src/config/config.js";
import Database from "./src/config/database.js";

const port = config.PORT || 9900;

app.listen(port, () => {
  console.log(`server is listing on port ${port}`);
});
Database();
