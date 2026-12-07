ALTER TABLE "DiagnosticReferrer" ADD COLUMN     "portalToken" TEXT;

CREATE UNIQUE INDEX "DiagnosticReferrer_portalToken_key" ON "DiagnosticReferrer"("portalToken");
