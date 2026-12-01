// Test analytics for one student: score trend, weak topics and rank in batch.
const prisma = require("../lib/prisma");
const { toISODate } = require("./dates");

// Below this average percentage, a topic is called "weak".
const WEAK_TOPIC_PERCENT = 60;

const percent = (score, max) => (max > 0 ? Math.round((score / max) * 1000) / 10 : 0);

async function studentAnalytics(studentId, batchId) {
  // 1. Every mark of this student, oldest test first.
  const marks = await prisma.mark.findMany({
    where: { studentId },
    include: { test: true },
    orderBy: { test: { date: "asc" } },
  });

  const trend = marks.map((m) => ({
    testId: m.testId,
    name: m.test.name,
    topic: m.test.topic || "General",
    date: toISODate(m.test.date),
    score: m.score,
    maxMarks: m.test.maxMarks,
    percent: percent(m.score, m.test.maxMarks),
  }));

  // 2. Average percentage per topic; weak topics are below the limit.
  const byTopic = {};
  for (const t of trend) {
    byTopic[t.topic] ??= { topic: t.topic, total: 0, tests: 0 };
    byTopic[t.topic].total += t.percent;
    byTopic[t.topic].tests += 1;
  }
  const topics = Object.values(byTopic)
    .map((t) => ({ topic: t.topic, tests: t.tests, average: Math.round((t.total / t.tests) * 10) / 10 }))
    .sort((a, b) => a.average - b.average);
  const weakTopics = topics.filter((t) => t.average < WEAK_TOPIC_PERCENT);

  const average = trend.length
    ? Math.round((trend.reduce((sum, t) => sum + t.percent, 0) / trend.length) * 10) / 10
    : null;

  // 3. Rank in the batch: compare average percentage across the batch's tests.
  const batchMarks = await prisma.mark.findMany({
    where: { test: { batchId } },
    select: { studentId: true, score: true, test: { select: { maxMarks: true } } },
  });
  const perStudent = {};
  for (const m of batchMarks) {
    perStudent[m.studentId] ??= { total: 0, count: 0 };
    perStudent[m.studentId].total += percent(m.score, m.test.maxMarks);
    perStudent[m.studentId].count += 1;
  }
  const averages = Object.entries(perStudent)
    .map(([id, s]) => ({ id: Number(id), avg: s.total / s.count }))
    .sort((a, b) => b.avg - a.avg);
  const position = averages.findIndex((a) => a.id === studentId);

  return {
    average,
    trend,
    topics,
    weakTopics,
    rank: position === -1 ? null : { rank: position + 1, outOf: averages.length },
  };
}

module.exports = { studentAnalytics, percent };
