// Access checks shared by many controllers.
// The golden rule of CoachDesk: a user can only ever touch rows from their
// own centre. These helpers load a row AND check that rule in one go.
const prisma = require("../lib/prisma");
const HttpError = require("./httpError");

// Loads a batch. Admins can use any batch in their centre;
// teachers can only use batches they teach.
async function getBatchForUser(user, batchId) {
  const batch = await prisma.batch.findFirst({
    where: { id: batchId, centreId: user.centreId },
  });
  if (!batch) throw new HttpError(404, "Batch not found");
  if (user.role === "TEACHER" && batch.teacherId !== user.id) {
    throw new HttpError(403, "You can only use your own batches");
  }
  return batch;
}

// Loads a test through its batch, with the same rules as above.
async function getTestForUser(user, testId) {
  const test = await prisma.test.findFirst({
    where: { id: testId, batch: { centreId: user.centreId } },
    include: { batch: true },
  });
  if (!test) throw new HttpError(404, "Test not found");
  if (user.role === "TEACHER" && test.batch.teacherId !== user.id) {
    throw new HttpError(403, "You can only use tests of your own batches");
  }
  return test;
}

// Checks that a user with the given role exists in this centre
// (used when assigning a teacher to a batch or a parent to a student).
async function assertUserInCentre(centreId, userId, role) {
  if (userId == null) return;
  const found = await prisma.user.findFirst({ where: { id: userId, centreId, role } });
  if (!found) throw new HttpError(400, `${role === "TEACHER" ? "Teacher" : "Parent"} not found in your centre`);
}

module.exports = { getBatchForUser, getTestForUser, assertUserInCentre };
