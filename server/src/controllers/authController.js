// Register a centre, log in, and "who am I".
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const prisma = require("../lib/prisma");
const HttpError = require("../utils/httpError");
const { trialEndDate } = require("../utils/plans");

// Makes a login token that is valid for 7 days.
function makeToken(user) {
  return jwt.sign({ id: user.id, role: user.role, centreId: user.centreId }, process.env.JWT_SECRET, {
    expiresIn: "7d",
  });
}

// The user details we send to the app (never the password).
function publicUser(user, centre) {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    phone: user.phone,
    role: user.role,
    centreId: user.centreId,
    centreName: centre?.name,
    centreCity: centre?.city,
  };
}

// POST /api/auth/register-centre
// Creates the centre AND its owner (an ADMIN user), and starts a 14-day
// free trial on the Starter plan.
async function registerCentre(req, res) {
  const { centreName, city, ownerName, email, phone, password } = req.data;

  const exists = await prisma.user.findUnique({ where: { email } });
  if (exists) throw new HttpError(409, "This email is already used");

  const hashed = await bcrypt.hash(password, 10); // never store plain passwords

  // One transaction: either both the centre and the owner are created, or
  // neither is (no half-made centre without an owner).
  const { centre, user } = await prisma.$transaction(async (tx) => {
    const centre = await tx.centre.create({
      data: {
        name: centreName,
        city,
        phone,
        plan: "STARTER",
        subscriptionStatus: "TRIALING",
        trialEndsAt: trialEndDate(),
      },
    });
    const user = await tx.user.create({
      data: { name: ownerName, email, phone, password: hashed, role: "ADMIN", centreId: centre.id },
    });
    return { centre, user };
  });

  res.status(201).json({ token: makeToken(user), user: publicUser(user, centre) });
}

// POST /api/auth/login
async function login(req, res) {
  const { email, password } = req.data;

  const user = await prisma.user.findUnique({ where: { email }, include: { centre: true } });
  // Same message for "no such email" and "wrong password", so nobody can
  // find out which emails have accounts.
  if (!user || !(await bcrypt.compare(password, user.password))) {
    throw new HttpError(401, "Wrong email or password");
  }

  res.json({ token: makeToken(user), user: publicUser(user, user.centre) });
}

// GET /api/auth/me
async function me(req, res) {
  const user = await prisma.user.findUnique({ where: { id: req.user.id }, include: { centre: true } });
  res.json({ user: publicUser(user, user.centre) });
}

module.exports = { registerCentre, login, me };
