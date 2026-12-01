// Routes under /api/parent (Parents only)
const router = require("express").Router();
const allow = require("../middleware/role");
const { getChildren } = require("../controllers/parentController");

router.get("/children", allow("PARENT"), getChildren);

module.exports = router;
