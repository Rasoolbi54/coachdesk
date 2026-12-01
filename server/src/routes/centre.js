// Routes under /api/centre
const router = require("express").Router();
const { z } = require("zod");
const validate = require("../middleware/validate");
const allow = require("../middleware/role");
const { optionalText } = require("../utils/schemas");
const c = require("../controllers/centreController");

const centreSchema = z.object({
  name: z.string().trim().min(2, "Centre name is required"),
  city: optionalText,
  phone: optionalText,
});

router.get("/", c.getCentre); // anyone in the centre
router.put("/", allow("ADMIN"), validate(centreSchema), c.updateCentre);

module.exports = router;
