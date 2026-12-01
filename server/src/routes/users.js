// Routes under /api/users (Admin only)
const router = require("express").Router();
const { z } = require("zod");
const validate = require("../middleware/validate");
const allow = require("../middleware/role");
const idParam = require("../middleware/idParam");
const { email, optionalText, password } = require("../utils/schemas");
const c = require("../controllers/usersController");

const role = z.enum(["TEACHER", "PARENT"], "Role must be TEACHER or PARENT");

const createSchema = z.object({
  name: z.string().trim().min(2, "Name is required"),
  email,
  phone: optionalText,
  password,
  role,
});

// When editing, every field is optional; an empty password means "keep it".
const updateSchema = z.object({
  name: z.string().trim().min(2, "Name is required").optional(),
  email: email.optional(),
  phone: optionalText,
  password: z.union([z.literal(""), password]).optional(),
});

router.param("id", idParam);
router.use(allow("ADMIN"));

router.get("/", validate(z.object({ role: role.optional() }), "query"), c.listUsers);
router.post("/", validate(createSchema), c.createUser);
router.put("/:id", validate(updateSchema), c.updateUser);
router.delete("/:id", c.deleteUser);

module.exports = router;
