// Routes under /api/auth
const router = require("express").Router();
const { z } = require("zod");
const validate = require("../middleware/validate");
const auth = require("../middleware/auth");
const { email, optionalText, password } = require("../utils/schemas");
const { registerCentre, login, me } = require("../controllers/authController");

const registerSchema = z
  .object({
    centreName: z.string().trim().min(2, "Centre name is required"),
    city: optionalText,
    ownerName: z.string().trim().min(2, "Your name is required"),
    email,
    // Indian mobile: 10 digits, optionally with +91 / spaces / dashes.
    phone: z
      .string()
      .trim()
      .refine((v) => /^(\+?91)?\d{10}$/.test(v.replace(/[\s-]/g, "")), "Enter a valid 10-digit phone number"),
    password,
    confirmPassword: z.string(),
  })
  .refine((d) => d.password === d.confirmPassword, {
    message: "Passwords don't match",
    path: ["confirmPassword"],
  });

const loginSchema = z.object({
  email,
  password: z.string().min(1, "Password is required"),
});

router.post("/register-centre", validate(registerSchema), registerCentre); // public
router.post("/login", validate(loginSchema), login); // public
router.get("/me", auth, me); // any logged-in user

module.exports = router;
