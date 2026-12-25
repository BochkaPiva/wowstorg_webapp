ALTER TYPE "GreenwichRatingEventType" ADD VALUE 'BONUS_RECOVERY';
CREATE TYPE "GreenwichBonusKind" AS ENUM ('MONTHLY', 'RATING_BOOST', 'RECOVERY', 'LEGEND');
ALTER TABLE "GreenwichMonthlyBonus"
  ALTER COLUMN "earnedMonth" DROP NOT NULL,
  ADD COLUMN "kind" "GreenwichBonusKind" NOT NULL DEFAULT 'MONTHLY',
  ADD COLUMN "sourceKey" TEXT,
  ADD COLUMN "appliedPercent" DECIMAL(5,2) CHECK ("appliedPercent" BETWEEN 0 AND 100),
  DROP CONSTRAINT "GreenwichMonthlyBonus_discountPercent_check",
  ADD CONSTRAINT "GreenwichMonthlyBonus_terms_check" CHECK (
    ("kind" = 'MONTHLY' AND "earnedMonth" IS NOT NULL AND "discountPercent" BETWEEN 5 AND 12)
    OR ("kind" <> 'MONTHLY' AND "earnedMonth" IS NULL AND "sourceKey" IS NOT NULL AND "discountPercent" = 0)
  );
CREATE UNIQUE INDEX "GreenwichMonthlyBonus_sourceKey_key" ON "GreenwichMonthlyBonus"("sourceKey");
