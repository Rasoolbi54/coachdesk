// Routes under /api/fees (Admin only)
const router = require("express").Router();
const { z } = require("zod");
const validate = require("../middleware/validate");
const allow = require("../middleware/role");
const idParam = require("../middleware/idParam");
const { month, isoDate } = require("../utils/schemas");
const { currentMonth } = require("../utils/dates");
const c = require("../controllers/feesController");

const listQuery = z.object({
  month: month.default(() => currentMonth()),
  status: z.enum(["PAID", "DUE", "OVERDUE"]).optional(),
});

const paySchema = z.object({
  mode: z.enum(["CASH", "UPI"], "Choose Cash or UPI"),
  paidOn: isoDate.optional(),
});

router.param("id", idParam);
router.use(allow("ADMIN"));

router.get("/", validate(listQuery, "query"), c.listFees);
router.post("/generate", validate(z.object({ month })), c.generateFees);
router.patch("/:id/pay", validate(paySchema), c.payFee);
router.patch("/:id/unpay", c.unpayFee);

module.exports = router;
