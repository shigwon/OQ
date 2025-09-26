-- Add set_id and set_name columns to user_closet table
-- Run this script only if the columns don't exist yet

ALTER TABLE user_closet
ADD COLUMN set_id VARCHAR(255) DEFAULT NULL,
ADD COLUMN set_name VARCHAR(255) DEFAULT NULL;

-- Add indexes for better performance when querying by set_id
CREATE INDEX idx_user_closet_set_id ON user_closet(set_id);