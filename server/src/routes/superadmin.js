// Routes under /api/superadmin (only emails in SUPER_ADMIN_EMAILS).
// Not affected by the read-only subscription check.
const router = require("express").Router();
const { z } = require("zod");
const validate = require("../middleware/validate");
const idParam = require("../middleware/idParam");
const { requireSuperAdmin } = require("../middleware/superAdmin");
const { email, optionalText } = require("../utils/schemas");
const c = require("../controllers/superadminController");

const plan = z.enum(["STARTER", "GROWTH"], "Plan must be STARTER or GROWTH");

const createSchema = z.object({
  centreName: z.string().trim().min(2, "Centre name is required"),
  city: optionalText,
  phone: optionalText,
  ownerName: z.string().trim().min(2, "Owner name is required"),
  email,
  plan: plan.default("STARTER"),
  // Optional: leave empty and a temporary password is made for you.
  password: z.union([z.literal(""), z.string().min(6, "Password must be at least 6 characters")]).optional(),
});

router.use(requireSuperAdmin);
router.param("id", idParam);

router.get("/centres", c.listCentres);
router.post("/centres", validate(createSchema), c.createCentre);
router.post("/centres/:id/extend-trial", c.extendTrial);
router.post("/centres/:id/mark-paid", c.markPaid);
router.patch("/centres/:id/plan", validate(z.object({ plan })), c.changePlan);
router.post("/centres/:id/cancel", c.cancel);

module.exports = router;
