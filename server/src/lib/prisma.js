// One shared database connection for the whole server.
// Every file that needs the database imports this instead of making its own.
const { PrismaClient } = require("@prisma/client");

const prisma = new PrismaClient();

module.exports = prisma;
