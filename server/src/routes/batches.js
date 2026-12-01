// Routes under /api/batches
const router = require("express").Router();
const { z } = require("zod");
const validate = require("../middleware/validate");
const allow = require("../middleware/role");
const idParam = require("../middleware/idParam");
const { optionalText, optionalId } = require("../utils/schemas");
const c = require("../controllers/batchesController");

const batchSchema = z.object({
  name: z.string().trim().min(2, "Batch name is required"),
  subject: optionalText,
  timing: optionalText,
  room: optionalText,
  // Max students. Empty = no limit.
  capacity: z
    .union([z.literal(""), z.coerce.number().int("Capacity must be a whole number").positive("Capacity must be more than 0")])
    .nullish()
    .transform((v) => (v === "" || v == null ? null : v)),
  monthlyFee: z.coerce.number().int("Fee must be a whole number").min(0, "Fee can't be negative"),
  teacherId: optionalId,
});

router.param("id", idParam);

router.get("/", allow("ADMIN", "TEACHER"), c.listBatches);
router.get("/:id", allow("ADMIN", "TEACHER"), c.getBatch);
router.post("/", allow("ADMIN"), validate(batchSchema), c.createBatch);
router.put("/:id", allow("ADMIN"), validate(batchSchema), c.updateBatch);
router.delete("/:id", allow("ADMIN"), c.deleteBatch);

module.exports = router;
