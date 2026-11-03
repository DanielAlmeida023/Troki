-- Additive correction: preserve the checksum and data of the initial schema.
ALTER TABLE sessions ADD COLUMN oidc_token_hash text UNIQUE;
ALTER TABLE sessions ADD COLUMN oidc_expires_at timestamptz;
ALTER TABLE sessions ADD CONSTRAINT sessions_oidc_pair CHECK((oidc_token_hash IS NULL)=(oidc_expires_at IS NULL));

-- Every commitment must reference an offer belonging to the same need.
ALTER TABLE need_offers ADD CONSTRAINT need_offers_id_need_unique UNIQUE(id,need_id);
ALTER TABLE need_commitments ADD CONSTRAINT commitment_offer_need_fk
  FOREIGN KEY(offer_id,need_id) REFERENCES need_offers(id,need_id);

-- Repository checks alone did not enforce photo ownership for other SQL callers.
CREATE FUNCTION troki_photo_owner_check() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF NOT EXISTS(SELECT 1 FROM item_images m JOIN items i ON i.id=NEW.item_id
    WHERE m.id=NEW.image_id AND m.owner_id=i.owner_id) THEN
    RAISE EXCEPTION 'Image and item must have the same owner' USING ERRCODE='23514';
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER item_photo_owner BEFORE INSERT OR UPDATE ON item_photo_links
  FOR EACH ROW EXECUTE FUNCTION troki_photo_owner_check();
