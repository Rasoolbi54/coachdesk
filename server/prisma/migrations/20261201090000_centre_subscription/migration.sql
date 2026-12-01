-- Subscription fields for centres (free trial, plan, paid period).

-- CreateEnum
CREATE TYPE "SubscriptionStatus" AS ENUM ('TRIALING', 'ACTIVE', 'PAST_DUE', 'CANCELLED');

-- CreateEnum
CREATE TYPE "Plan" AS ENUM ('STARTER', 'GROWTH');

-- AlterTable
-- trialEndsAt is required. Centres that already exist get a fresh 14-day
-- trial (the temporary DEFAULT fills them in), then the default is removed
-- so the app must always set it for new centres.
ALTER TABLE "Centre" ADD COLUMN     "currentPeriodEnd" TIMESTAMP(3),
ADD COLUMN     "plan" "Plan" NOT NULL DEFAULT 'STARTER',
ADD COLUMN     "razorpaySubscriptionId" TEXT,
ADD COLUMN     "subscriptionStatus" "SubscriptionStatus" NOT NULL DEFAULT 'TRIALING',
ADD COLUMN     "trialEndsAt" TIMESTAMP(3) NOT NULL DEFAULT (CURRENT_TIMESTAMP + INTERVAL '14 days');

ALTER TABLE "Centre" ALTER COLUMN "trialEndsAt" DROP DEFAULT;
