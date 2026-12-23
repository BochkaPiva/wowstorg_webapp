-- Only transient positions and matches live here. Profiles and rewards remain durable.
CREATE UNLOGGED TABLE "DinoRoom" (
    "id" INTEGER PRIMARY KEY CHECK ("id" = 1),
    "revision" BIGINT NOT NULL DEFAULT 0,
    "data" TEXT NOT NULL DEFAULT ''
);
INSERT INTO "DinoRoom" ("id") VALUES (1);
ALTER TABLE "DinoRoom" ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE "DinoRoom" FROM PUBLIC;
DO $$ DECLARE r TEXT;
BEGIN
    FOREACH r IN ARRAY ARRAY['anon','authenticated'] LOOP
        IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname=r) THEN
            EXECUTE format('REVOKE ALL ON TABLE "DinoRoom" FROM %I',r);
        END IF;
    END LOOP;
END $$;
