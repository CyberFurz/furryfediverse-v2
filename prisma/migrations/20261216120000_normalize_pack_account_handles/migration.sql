-- Data only: handle-based pack accounts are stored as lowercase `user@domain`
-- without a leading "@". CSV imports used to store "@user@domain", so removing
-- or re-adding such an account created a second row. Safe to run again.

CREATE TEMP TABLE "_pack_handle_fix" AS
SELECT
    "id",
    "starterPackId",
    "handle",
    "canonical",
    ROW_NUMBER() OVER (
        PARTITION BY "starterPackId", "canonical"
        ORDER BY
            (COALESCE("displayName", '') <> '')::int
                + (COALESCE("avatarUrl", '') <> '')::int
                + (COALESCE("profileUrl", '') <> '')::int DESC,
            "createdAt" ASC,
            "id" ASC
    ) AS "rank"
FROM (
    SELECT *, LOWER(REGEXP_REPLACE("handle", '^[\s@]+|\s+$', '', 'g')) AS "canonical"
    FROM "starter_pack_account"
    WHERE "linkedProfileId" IS NULL AND "handle" IS NOT NULL
) AS "handle_rows"
WHERE "canonical" <> '';

-- Keep only the rows that need a change.
DELETE FROM "_pack_handle_fix" WHERE "rank" = 1 AND "handle" = "canonical";

DELETE FROM "starter_pack_account" AS a
USING "_pack_handle_fix" AS f
WHERE a."id" = f."id" AND f."rank" > 1;

UPDATE "starter_pack_account" AS a
SET "handle" = f."canonical"
FROM "_pack_handle_fix" AS f
WHERE a."id" = f."id";

UPDATE "starter_pack" AS p
SET "numAccounts" = (
    SELECT COUNT(*) FROM "starter_pack_account" AS a WHERE a."starterPackId" = p."id"
)
WHERE p."id" IN (SELECT "starterPackId" FROM "_pack_handle_fix");

DROP TABLE "_pack_handle_fix";
