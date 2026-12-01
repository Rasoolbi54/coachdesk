// Routes under /api/students (Admin only)
const router = require("express").Router();
const { z } = require("zod");
const validate = require("../middleware/validate");
const allow = require("../middleware/role");
const idParam = require("../middleware/idParam");
const { optionalText, id, optionalId, isoDate } = require("../utils/schemas");
const c = require("../controllers/studentsController");

const studentSchema = z.object({
  name: z.string().trim().min(2, "Student name is required"),
  className: optionalText,
  phone: optionalText,
  batchId: id,
  parentId: optionalId,
  joinDate: isoDate.optional(),
  active: z.boolean().optional(),
});

// Filters come from the URL as text, e.g. ?batchId=3&active=true
const listQuery = z.object({
  search: z.string().trim().optional(),
  batchId: optionalId,
  active: z.enum(["true", "false"]).transform((v) => v === "true").optional(),
});

router.param("id", idParam);
router.use(allow("ADMIN"));

router.get("/", validate(listQuery, "query"), c.listStudents);
router.post("/", validate(studentSchema), c.createStudent);
router.get("/:id", c.getStudent);
router.put("/:id", validate(studentSchema), c.updateStudent);
router.delete("/:id", c.deleteStudent);

module.exports = router;
