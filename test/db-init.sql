-- In production the schema already exists: the legacy application created it
-- and the new one takes it over. The server's search_path selects it, so its
-- migrations create their tables in it.
CREATE SCHEMA learn_language;
