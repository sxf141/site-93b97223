-- Match the project feed schema, including on previously deployed tables.
-- Aggregate measurement never assigns a session identifier.
ALTER TABLE shipsite_events ADD COLUMN sid TEXT;
