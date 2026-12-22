-- Every game reports now, not just Dunder Quest, whose events are all the ones so far.
ALTER TABLE events ADD COLUMN game TEXT NOT NULL DEFAULT 'dunder-quest';

CREATE INDEX events_game_type_stage ON events (game, type, stage);
