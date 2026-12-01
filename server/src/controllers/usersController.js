// Admin manages teachers and parents of their centre.
const bcrypt = require("bcryptjs");
const prisma = require("../lib/prisma");
const HttpError = require("../utils/httpError");

const userFields = { id: true, name: true, email: true, phone: true, role: true, createdAt: true };

// GET /api/users?role=TEACHER   (or PARENT)
async function listUsers(req, res) {
  const { role } = req.data;
  const users = await prisma.user.findMany({
    where: { centreId: req.user.centreId, role: role ?? { in: ["TEACHER", "PARENT"] } },
    select: {
      ...userFields,
      batches: { select: { id: true, name: true } }, // batches a teacher teaches
      children: { select: { id: true, name: true } }, // students of a parent
    },
    orderBy: { name: "asc" },
  });
  res.json({ users });
}

// POST /api/users
async function createUser(req, res) {
  const { name, email, phone, password, role } = req.data;
  const user = await prisma.user.create({
    data: { name, email, phone, role, password: await bcrypt.hash(password, 10), centreId: req.user.centreId },
    select: userFields,
  });
  res.status(201).json({ user });
}

// Finds a teacher/parent of this centre, or throws 404.
async function findManagedUser(req) {
  const user = await prisma.user.findFirst({
    where: { id: req.id, centreId: req.user.centreId, role: { in: ["TEACHER", "PARENT"] } },
  });
  if (!user) throw new HttpError(404, "User not found");
  return user;
}

// PUT /api/users/:id   (password is optional: only sent to reset it)
async function updateUser(req, res) {
  await findManagedUser(req);
  const { password, ...rest } = req.data;
  const data = { ...rest };
  if (password) data.password = await bcrypt.hash(password, 10);

  const user = await prisma.user.update({ where: { id: req.id }, data, select: userFields });
  res.json({ user });
}

// DELETE /api/users/:id
// Their batches become "no teacher" and their children "no parent";
// nothing else is deleted.
async function deleteUser(req, res) {
  const user = await findManagedUser(req);
  await prisma.$transaction([
    prisma.batch.updateMany({ where: { teacherId: user.id }, data: { teacherId: null } }),
    prisma.student.updateMany({ where: { parentId: user.id }, data: { parentId: null } }),
    prisma.user.delete({ where: { id: user.id } }),
  ]);
  res.json({ message: "User removed" });
}

module.exports = { listUsers, createUser, updateUser, deleteUser };
