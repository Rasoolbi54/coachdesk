// Routes under /api/attendance (Admin, and Teachers for their own batches)
const router = require("express").Router();
const { z } = require("zod");
const validate = require("../middleware/validate");
const allow = require("../middleware/role");
const { id, isoDate } = require("../utils/schemas");
const c = require("../controllers/attendanceController");

const querySchema = z.object({ batchId: id, date: isoDate });

const saveSchema = z.object({
  batchId: id,
  date: isoDate,
  records: z
    .array(z.object({ studentId: id, status: z.enum(["PRESENT", "ABSENT"]) }))
    .min(1, "Mark at least one student"),
});

router.use(allow("ADMIN", "TEACHER"));
router.get("/", validate(querySchema, "query"), c.getAttendance);
router.post("/", validate(saveSchema), c.saveAttendance);

module.exports = router;
