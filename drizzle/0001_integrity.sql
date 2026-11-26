-- Afhankelijkheden tussen werkitems mogen geen cirkel vormen.
CREATE OR REPLACE FUNCTION prevent_work_item_cycle() RETURNS trigger AS $$
BEGIN
  IF EXISTS (
    WITH RECURSIVE chain(id) AS (
      SELECT NEW.depends_on_id
      UNION
      SELECT d.depends_on_id FROM work_item_dependencies d JOIN chain c ON d.work_item_id = c.id
    )
    SELECT 1 FROM chain WHERE id = NEW.work_item_id
  ) THEN
    RAISE EXCEPTION 'Circulaire afhankelijkheid' USING ERRCODE = 'check_violation';
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;
--> statement-breakpoint
CREATE TRIGGER work_item_dependencies_no_cycle
  BEFORE INSERT OR UPDATE ON work_item_dependencies
  FOR EACH ROW EXECUTE FUNCTION prevent_work_item_cycle();
--> statement-breakpoint
-- Auditlog is append-only: wijzigen en verwijderen is onmogelijk, ook voor de eigenaar.
CREATE OR REPLACE FUNCTION audit_log_immutable() RETURNS trigger AS $$
BEGIN
  RAISE EXCEPTION 'audit_log is append-only' USING ERRCODE = 'insufficient_privilege';
END;
$$ LANGUAGE plpgsql;
--> statement-breakpoint
CREATE TRIGGER audit_log_no_update BEFORE UPDATE OR DELETE OR TRUNCATE ON audit_log
  FOR EACH STATEMENT EXECUTE FUNCTION audit_log_immutable();
--> statement-breakpoint
ALTER TABLE work_items ADD CONSTRAINT work_items_parent_fk FOREIGN KEY (parent_id) REFERENCES work_items(id);
--> statement-breakpoint
ALTER TABLE employees ADD CONSTRAINT employees_backup_fk FOREIGN KEY (backup_employee_id) REFERENCES employees(id);
