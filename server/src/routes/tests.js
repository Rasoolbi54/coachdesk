// Routes under /api/tests (Admin, and Teachers for their own batches)
const router = require("express").Router();
const { z } = require("zod");
const validate = require("../middleware/validate");
const allow = require("../middleware/role");
const idParam = require("../middleware/idParam");
const { optionalText, id, optionalId, isoDate } = require("../utils/schemas");
const c = require("../controllers/testsController");

const testFields = {
  name: z.string().trim().min(2, "Test name is required"),
  topic: optionalText, // e.g. "Algebra", used for weak-topic analytics
  date: isoDate,
  maxMarks: z.coerce.number().int().positive("Max marks must be more than 0"),
};

const createSchema = z.object({ ...testFields, batchId: id });
const updateSchema = z.object(testFields);

const marksSchema = z.object({
  marks: z
    .array(
      z.object({
        studentId: id,
        score: z.number().min(0, "Marks can't be negative").nullable(),
      })
    )
    .min(1, "Enter at least one mark"),
});

router.param("id", idParam);
router.use(allow("ADMIN", "TEACHER"));

router.get("/", validate(z.object({ batchId: optionalId }), "query"), c.listTests);
router.post("/", validate(createSchema), c.createTest);
router.get("/:id", c.getTest);
router.put("/:id", validate(updateSchema), c.updateTest);
router.delete("/:id", c.deleteTest);
router.post("/:id/marks", validate(marksSchema), c.saveMarks);

module.exports = router;
