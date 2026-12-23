CREATE TABLE "DinoPostcard" (
    "userId" TEXT NOT NULL REFERENCES "DinoProfile"("userId") ON UPDATE CASCADE ON DELETE CASCADE,
    "place" INTEGER NOT NULL,
    "night" BOOLEAN NOT NULL,
    "image" BYTEA NOT NULL,
    PRIMARY KEY ("userId", "place")
);
ALTER TABLE "DinoPostcard" ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE "DinoPostcard" FROM PUBLIC;
DO $$ DECLARE r TEXT;
BEGIN
    FOREACH r IN ARRAY ARRAY['anon','authenticated'] LOOP
        IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname=r) THEN
            EXECUTE format('REVOKE ALL ON TABLE "DinoPostcard" FROM %I',r);
        END IF;
    END LOOP;
END $$;
