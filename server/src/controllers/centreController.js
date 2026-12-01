// The centre's own details (Settings screen).
const prisma = require("../lib/prisma");

// GET /api/centre
async function getCentre(req, res) {
  const centre = await prisma.centre.findUnique({ where: { id: req.user.centreId } });
  res.json({ centre });
}

// PUT /api/centre   (Admin only)
async function updateCentre(req, res) {
  const centre = await prisma.centre.update({ where: { id: req.user.centreId }, data: req.data });
  res.json({ centre });
}

module.exports = { getCentre, updateCentre };
