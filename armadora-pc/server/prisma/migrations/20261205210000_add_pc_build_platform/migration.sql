ALTER TABLE "PcBuild"
ADD COLUMN "platform" TEXT;

UPDATE "PcBuild" AS build
SET "platform" = CASE
    WHEN EXISTS (
        SELECT 1
        FROM "BuildItem" AS item
        JOIN "Product" AS product ON product."id" = item."productId"
        JOIN "Category" AS category ON category."id" = product."categoryId"
        WHERE item."buildId" = build."id"
          AND LOWER(category."name") LIKE '%procesador%'
          AND LOWER(product."name") LIKE 'intel %'
    ) THEN 'intel'
    WHEN EXISTS (
        SELECT 1
        FROM "BuildItem" AS item
        JOIN "Product" AS product ON product."id" = item."productId"
        JOIN "Category" AS category ON category."id" = product."categoryId"
        WHERE item."buildId" = build."id"
          AND LOWER(category."name") LIKE '%procesador%'
          AND LOWER(product."name") LIKE 'amd %'
    ) THEN 'amd'
    WHEN EXISTS (
        SELECT 1
        FROM "BuildItem" AS item
        JOIN "Product" AS product ON product."id" = item."productId"
        JOIN "Category" AS category ON category."id" = product."categoryId"
        WHERE item."buildId" = build."id"
          AND (
              LOWER(category."name") LIKE '%placa madre%'
              OR LOWER(category."name") LIKE '%motherboard%'
          )
          AND LOWER(COALESCE(product."socket", '')) LIKE 'lga%'
    ) THEN 'intel'
    WHEN EXISTS (
        SELECT 1
        FROM "BuildItem" AS item
        JOIN "Product" AS product ON product."id" = item."productId"
        JOIN "Category" AS category ON category."id" = product."categoryId"
        WHERE item."buildId" = build."id"
          AND (
              LOWER(category."name") LIKE '%placa madre%'
              OR LOWER(category."name") LIKE '%motherboard%'
          )
          AND LOWER(COALESCE(product."socket", '')) LIKE 'am%'
    ) THEN 'amd'
    ELSE NULL
END;
