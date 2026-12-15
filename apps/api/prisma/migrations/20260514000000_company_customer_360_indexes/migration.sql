-- DropIndex
DROP INDEX "companies_owner_id_idx";

-- DropIndex
DROP INDEX "contacts_company_id_idx";

-- CreateIndex
CREATE INDEX "activities_contact_id_occurred_at_idx" ON "activities"("contact_id", "occurred_at");

-- CreateIndex
CREATE INDEX "activities_company_id_occurred_at_idx" ON "activities"("company_id", "occurred_at");

-- CreateIndex
CREATE INDEX "companies_owner_id_archived_at_idx" ON "companies"("owner_id", "archived_at");

-- CreateIndex
CREATE INDEX "contacts_company_id_archived_at_created_at_idx" ON "contacts"("company_id", "archived_at", "created_at");

-- CreateIndex
CREATE INDEX "deals_company_id_archived_at_created_at_idx" ON "deals"("company_id", "archived_at", "created_at");

-- CreateIndex
CREATE INDEX "leads_company_id_archived_at_created_at_idx" ON "leads"("company_id", "archived_at", "created_at");

-- CreateIndex
CREATE INDEX "tasks_company_id_archived_at_created_at_idx" ON "tasks"("company_id", "archived_at", "created_at");

-- CreateIndex
CREATE INDEX "tasks_lead_id_idx" ON "tasks"("lead_id");

-- CreateIndex
CREATE INDEX "tasks_contact_id_idx" ON "tasks"("contact_id");

-- CreateIndex
CREATE INDEX "tasks_deal_id_idx" ON "tasks"("deal_id");
